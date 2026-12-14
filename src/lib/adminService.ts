import {
  AdminStatus,
  ExtractionConfidence,
  ExtractionField,
  Opportunity,
  OpportunityCategory,
  ReviewItemStatus,
  ReviewQueueItem,
  SourceHealthStatus,
  SourceReliability,
  SourceRegistryItem,
} from '../types';
import { INITIAL_SOURCE_REGISTRY } from '../data/adminWorkflowData';
import { normalizeMatchKey } from './dataService';
import { supabase } from './supabaseClient';

export interface AdminWriteResult<T = void> {
  ok: boolean;
  affectedRows: number;
  data?: T;
  error?: string;
}

export interface AdminOpportunityUpdateInput {
  title?: string;
  orgName?: string;
  category?: OpportunityCategory;
  adminStatus: AdminStatus;
  deadlineIsoRaw: string;
  clearDeadlineConfirmed?: boolean;
  hadExistingDeadline?: boolean;
  funding?: string;
  eligibility?: string;
  officialUrl?: string;
  sourceUrl?: string;
  markVerifiedNow?: boolean;
  changeNote?: string;
}

export interface AdminOpportunityCreateInput {
  title: string;
  orgName: string;
  category: OpportunityCategory;
  adminStatus: AdminStatus;
  deadlineIsoRaw: string;
  funding: string;
  eligibility: string;
  officialUrl: string;
  sourceUrl?: string;
  markVerifiedNow?: boolean;
  changeNote?: string;
}

export interface DbSourceRow {
  id: string;
  name: string;
  organisation: string;
  reliability: SourceReliability;
  official_url: string | null;
  frequency: string;
  last_checked_at: string | null;
  health: string;
}

export interface DbReviewQueueRow {
  id: string;
  source_id: string;
  extracted: Record<string, unknown> | null;
  confidence: string;
  status: 'ready_for_review' | 'approved' | 'rejected';
}

export type ReviewApproveOutcome =
  | 'approved-for-manual-entry'
  | 'approved-existing'
  | 'created-live'
  | 'rejected'
  | 'reset';

export interface ReviewDecisionResult {
  decision: 'approved' | 'rejected' | 'ready_for_review';
  outcome: ReviewApproveOutcome;
  createdOpportunityDbId?: string;
  message: string;
}

export function mapAdminStatusToDbStatus(
  status: AdminStatus
): 'open' | 'closed' | 'verification_pending' {
  if (status === 'Closed' || status === 'Expired' || status === 'Rejected') {
    return 'closed';
  }
  if (status === 'Verification pending' || status === 'Draft') {
    return 'verification_pending';
  }
  return 'open';
}

export function mapCategoryToDbType(
  category: OpportunityCategory | string
): 'internship' | 'scholarship' {
  const lower = category.trim().toLowerCase();
  return lower.startsWith('intern') || lower === 'jobs' || lower === 'training'
    ? 'internship'
    : 'scholarship';
}

export function isValidHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateAndNormaliseDeadlineIso(
  raw: string
): { ok: true; iso: string | null } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, iso: null };
  }

  // Strictly validate calendar dates YYYY-MM-DD (or YYYY-MM-DDTHH:mm...)
  const datePrefix = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(trimmed);
  if (!datePrefix) {
    return {
      ok: false,
      error:
        'Enter a valid ISO calendar date (for example 2026-12-28 or 2026-12-28T23:59:00Z), or leave blank to clear.',
    };
  }

  const year = Number(datePrefix[1]);
  const month = Number(datePrefix[2]);
  const day = Number(datePrefix[3]);

  if (year < 2020 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      ok: false,
      error: 'Deadline calendar date is out of valid range (YYYY-MM-DD).',
    };
  }

  // Check calendar roll-over (e.g. rejects 2026-02-30)
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return {
      ok: false,
      error: `Invalid calendar date (${datePrefix[1]}-${datePrefix[2]}-${datePrefix[3]}).`,
    };
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return { ok: true, iso: `${trimmed}T23:59:00.000Z` };
  }

  const parsedMs = Date.parse(trimmed);
  if (Number.isNaN(parsedMs)) {
    return {
      ok: false,
      error:
        'Deadline timestamp could not be parsed. Use YYYY-MM-DD or YYYY-MM-DDTHH:mm:ssZ.',
    };
  }

  return { ok: true, iso: new Date(parsedMs).toISOString() };
}

function formatDbError(
  err: { code?: string; message?: string } | null | undefined,
  affectedRows = 0
): string {
  if (err) {
    if (
      err.code === '42501' ||
      /row-level security|permission denied|not authorised|not authorized/i.test(err.message || '')
    ) {
      return "Permission denied by database security (requires profiles.role = 'admin'). No changes were saved.";
    }
    return err.message || 'Database write failed.';
  }
  if (affectedRows === 0) {
    return "No rows were affected in Supabase (0 rows updated). Confirm you are signed in with profiles.role = 'admin' and the record still exists.";
  }
  return 'Database write failed.';
}

async function resolveOrganisationDbId(orgName?: string): Promise<string | null> {
  if (!supabase || !orgName?.trim()) return null;
  const trimmed = orgName.trim();
  const { data } = await supabase
    .from('organisations')
    .select('id, name')
    .ilike('name', trimmed)
    .limit(1);
  if (data && data.length > 0) {
    return data[0].id;
  }
  return null;
}

export async function adminUpdateOpportunityInDb(
  oppDbId: string | undefined,
  input: AdminOpportunityUpdateInput
): Promise<AdminWriteResult<{ id: string; status: string; deadline: string | null }>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }
  if (!oppDbId) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'Missing database UUID for this opportunity. Refresh from Supabase first.',
    };
  }

  const parsedDeadline = validateAndNormaliseDeadlineIso(input.deadlineIsoRaw);
  if (!parsedDeadline.ok) {
    return { ok: false, affectedRows: 0, error: parsedDeadline.error };
  }

  if (
    input.hadExistingDeadline &&
    parsedDeadline.iso === null &&
    !input.clearDeadlineConfirmed
  ) {
    return {
      ok: false,
      affectedRows: 0,
      error:
        'Clearing an existing deadline to NULL requires explicit confirmation first.',
    };
  }

  if (input.officialUrl && input.officialUrl.trim() && !isValidHttpUrl(input.officialUrl)) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'Official URL must start with https:// or http://.',
    };
  }

  const dbStatus = mapAdminStatusToDbStatus(input.adminStatus);
  const patch: Record<string, unknown> = {
    status: dbStatus,
    deadline: parsedDeadline.iso,
  };

  if (input.title?.trim()) patch.title = input.title.trim();
  if (input.category) patch.type = mapCategoryToDbType(input.category);
  if (input.funding !== undefined) patch.funding = input.funding.trim() || null;
  if (input.eligibility !== undefined) patch.eligibility = input.eligibility.trim() || null;
  if (input.officialUrl !== undefined) patch.official_url = input.officialUrl.trim() || null;
  if (input.sourceUrl !== undefined) patch.source_url = input.sourceUrl.trim() || null;
  if (input.markVerifiedNow || dbStatus === 'open') {
    patch.last_verified_at = new Date().toISOString();
  }

  if (input.orgName?.trim()) {
    const matchedOrgId = await resolveOrganisationDbId(input.orgName);
    if (matchedOrgId) {
      patch.organisation_id = matchedOrgId;
    }
  }

  const { data, error } = await supabase
    .from('opportunities')
    .update(patch)
    .eq('id', oppDbId)
    .select('id, status, deadline');

  const affectedRows = data?.length ?? 0;
  if (error || affectedRows === 0) {
    return {
      ok: false,
      affectedRows,
      error: formatDbError(error, affectedRows),
    };
  }

  if (input.changeNote?.trim()) {
    const { data: histData, error: histErr } = await supabase
      .from('change_history')
      .insert({
        opportunity_id: oppDbId,
        change: input.changeNote.trim(),
      })
      .select('id');

    if (histErr || !histData || histData.length === 0) {
      return {
        ok: true,
        affectedRows,
        data: data[0] as { id: string; status: string; deadline: string | null },
        error: `Opportunity saved, but change_history entry failed: ${formatDbError(histErr, histData?.length ?? 0)}`,
      };
    }
  }

  return {
    ok: true,
    affectedRows,
    data: data[0] as { id: string; status: string; deadline: string | null },
  };
}

export async function adminCreateOpportunityInDb(
  input: AdminOpportunityCreateInput
): Promise<AdminWriteResult<{ id: string }>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }
  if (!input.title.trim()) {
    return { ok: false, affectedRows: 0, error: 'Title is required.' };
  }
  const parsedDeadline = validateAndNormaliseDeadlineIso(input.deadlineIsoRaw);
  if (!parsedDeadline.ok) {
    return { ok: false, affectedRows: 0, error: parsedDeadline.error };
  }
  if (!isValidHttpUrl(input.officialUrl)) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'A valid official URL starting with https:// or http:// is required.',
    };
  }

  const dbStatus = mapAdminStatusToDbStatus(input.adminStatus);
  const nowIso = new Date().toISOString();
  const matchedOrgId = await resolveOrganisationDbId(input.orgName);

  const { data, error } = await supabase
    .from('opportunities')
    .insert({
      title: input.title.trim(),
      organisation_id: matchedOrgId,
      type: mapCategoryToDbType(input.category),
      status: dbStatus,
      deadline: parsedDeadline.iso,
      funding: input.funding.trim() || null,
      eligibility: input.eligibility.trim() || null,
      official_url: input.officialUrl.trim(),
      source_url: (input.sourceUrl || input.officialUrl).trim(),
      published_at: dbStatus === 'open' ? nowIso : null,
      discovered_at: nowIso,
      last_verified_at: input.markVerifiedNow || dbStatus === 'open' ? nowIso : null,
    })
    .select('id');

  const affectedRows = data?.length ?? 0;
  if (error || affectedRows === 0) {
    return {
      ok: false,
      affectedRows,
      error: formatDbError(error, affectedRows),
    };
  }

  const createdId = data[0].id as string;
  if (input.changeNote?.trim()) {
    await supabase
      .from('change_history')
      .insert({ opportunity_id: createdId, change: input.changeNote.trim() })
      .select('id');
  }

  return { ok: true, affectedRows, data: { id: createdId } };
}

export async function adminRecheckOpportunityInDb(
  oppDbId: string | undefined,
  summary: string
): Promise<AdminWriteResult<{ id: string }>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }
  if (!oppDbId) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'Missing database UUID for this opportunity.',
    };
  }

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('opportunities')
    .update({ last_verified_at: nowIso })
    .eq('id', oppDbId)
    .select('id');

  const affectedRows = data?.length ?? 0;
  if (error || affectedRows === 0) {
    return {
      ok: false,
      affectedRows,
      error: formatDbError(error, affectedRows),
    };
  }

  const { data: histData, error: histErr } = await supabase
    .from('change_history')
    .insert({ opportunity_id: oppDbId, change: summary })
    .select('id');

  const histRows = histData?.length ?? 0;
  if (histErr || histRows === 0) {
    return {
      ok: false,
      affectedRows: histRows,
      error: formatDbError(histErr, histRows),
    };
  }

  return { ok: true, affectedRows, data: { id: oppDbId } };
}

function mapDbHealthToUi(health: string): SourceHealthStatus {
  const lower = health.trim().toLowerCase();
  if (lower === 'healthy') return 'Healthy';
  if (lower === 'needs_attention') return 'Needs attention';
  if (lower === 'inactive') return 'Inactive';
  return 'Not checked yet';
}

function formatSourceTimestamp(iso: string | null): string {
  if (!iso) return 'Not checked yet';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Not checked yet';
  const datePart = d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

function formatUrlDisplay(url: string | null): string {
  if (!url) return 'Check official site';
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./i, '');
    const path = u.pathname === '/' ? '' : u.pathname.replace(/\/$/, '');
    return `${host}${path}`;
  } catch {
    return url;
  }
}

export function mapDbSourcesToRegistry(rows: DbSourceRow[]): SourceRegistryItem[] {
  const baselineByName = new Map<string, SourceRegistryItem>();
  for (const base of INITIAL_SOURCE_REGISTRY) {
    baselineByName.set(normalizeMatchKey(base.name), base);
  }

  return rows.map((row) => {
    const base = baselineByName.get(normalizeMatchKey(row.name));
    const healthStatus = mapDbHealthToUi(row.health);
    return {
      id: base?.id || `src-db-${row.id}`,
      dbId: row.id,
      name: row.name,
      organisation: row.organisation,
      type: base?.type || 'Employer',
      country: base?.country || 'Ethiopia',
      reliability: row.reliability,
      officialUrlDisplay: row.official_url
        ? formatUrlDisplay(row.official_url)
        : base?.officialUrlDisplay || 'Check official site',
      officialHref: row.official_url || null,
      monitoringFrequencyTarget: row.frequency,
      lastChecked: formatSourceTimestamp(row.last_checked_at),
      lastChange:
        healthStatus === 'Inactive'
          ? 'Deactivated by admin'
          : healthStatus === 'Needs attention'
            ? 'Needs attention'
            : healthStatus === 'Healthy'
              ? 'Checked cleanly'
              : 'No change recorded',
      healthStatus,
      isActive: healthStatus !== 'Inactive',
      relatedOpportunityIds: base?.relatedOpportunityIds || [],
    };
  });
}

export async function adminLoadSourcesFromDb(): Promise<AdminWriteResult<SourceRegistryItem[]>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('sources')
    .select('id, name, organisation, reliability, official_url, frequency, last_checked_at, health')
    .order('name', { ascending: true });

  if (error) {
    return { ok: false, affectedRows: 0, error: formatDbError(error, 0) };
  }

  const rows = (data || []) as DbSourceRow[];
  return {
    ok: true,
    affectedRows: rows.length,
    data: mapDbSourcesToRegistry(rows),
  };
}

export async function adminSyncBaselineSourcesInDb(
  baseline: SourceRegistryItem[]
): Promise<AdminWriteResult<SourceRegistryItem[]>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }

  const payload = baseline.map((item) => ({
    name: item.name,
    organisation: item.organisation,
    reliability: item.reliability,
    official_url: item.officialHref,
    frequency: item.monitoringFrequencyTarget,
    health:
      item.healthStatus === 'Healthy'
        ? 'healthy'
        : item.healthStatus === 'Needs attention'
          ? 'needs_attention'
          : item.healthStatus === 'Inactive'
            ? 'inactive'
            : 'not_checked',
  }));

  const { data, error } = await supabase
    .from('sources')
    .upsert(payload, { onConflict: 'name', ignoreDuplicates: true })
    .select('id');

  if (error) {
    return { ok: false, affectedRows: 0, error: formatDbError(error, 0) };
  }

  const reloaded = await adminLoadSourcesFromDb();
  if (!reloaded.ok) {
    return {
      ok: false,
      affectedRows: data?.length ?? 0,
      error: reloaded.error,
    };
  }
  return {
    ok: true,
    affectedRows: reloaded.data?.length ?? 0,
    data: reloaded.data,
  };
}

export async function adminCreateSourceInDb(input: {
  name: string;
  organisation: string;
  reliability: SourceReliability;
  officialUrl: string;
  frequency: string;
}): Promise<AdminWriteResult<SourceRegistryItem>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }
  if (!input.name.trim() || !input.organisation.trim()) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'Source name and organisation are required.',
    };
  }
  const cleanUrl = input.officialUrl.trim();
  if (cleanUrl && !isValidHttpUrl(cleanUrl)) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'Official URL must start with https:// or http:// (or leave blank).',
    };
  }

  const { data, error } = await supabase
    .from('sources')
    .insert({
      name: input.name.trim(),
      organisation: input.organisation.trim(),
      reliability: input.reliability,
      official_url: cleanUrl || null,
      frequency: input.frequency.trim() || 'low — daily',
      health: 'not_checked',
    })
    .select('id, name, organisation, reliability, official_url, frequency, last_checked_at, health');

  const affectedRows = data?.length ?? 0;
  if (error || affectedRows === 0) {
    return {
      ok: false,
      affectedRows,
      error: formatDbError(error, affectedRows),
    };
  }

  const mapped = mapDbSourcesToRegistry(data as DbSourceRow[]);
  return { ok: true, affectedRows, data: mapped[0] };
}

export async function adminUpdateSourceInDb(
  sourceDbId: string | undefined,
  patch: {
    organisation?: string;
    reliability?: SourceReliability;
    official_url?: string | null;
    frequency?: string;
    health?: 'not_checked' | 'healthy' | 'needs_attention' | 'inactive';
    last_checked_at?: string;
  }
): Promise<AdminWriteResult<SourceRegistryItem>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }
  if (!sourceDbId) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'This source is not persisted in Supabase yet. Sync or create it in Supabase first.',
    };
  }
  if (patch.official_url && patch.official_url.trim() && !isValidHttpUrl(patch.official_url)) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'Official URL must start with https:// or http:// (or leave blank).',
    };
  }

  const cleanPatch: Record<string, unknown> = {};
  if (patch.organisation !== undefined) cleanPatch.organisation = patch.organisation.trim();
  if (patch.reliability !== undefined) cleanPatch.reliability = patch.reliability;
  if (patch.official_url !== undefined) cleanPatch.official_url = patch.official_url?.trim() || null;
  if (patch.frequency !== undefined) cleanPatch.frequency = patch.frequency.trim() || 'low — daily';
  if (patch.health !== undefined) cleanPatch.health = patch.health;
  if (patch.last_checked_at !== undefined) cleanPatch.last_checked_at = patch.last_checked_at;

  const { data, error } = await supabase
    .from('sources')
    .update(cleanPatch)
    .eq('id', sourceDbId)
    .select('id, name, organisation, reliability, official_url, frequency, last_checked_at, health');

  const affectedRows = data?.length ?? 0;
  if (error || affectedRows === 0) {
    return {
      ok: false,
      affectedRows,
      error: formatDbError(error, affectedRows),
    };
  }

  const mapped = mapDbSourcesToRegistry(data as DbSourceRow[]);
  return { ok: true, affectedRows, data: mapped[0] };
}

const CRITICAL_KEYS: ExtractionField['key'][] = [
  'type',
  'title',
  'organisation',
  'deadline',
  'eligibility',
  'funding',
  'officialUrl',
];

export interface ReviewCompletenessEvaluation {
  completeVerified: boolean;
  missingOrUnverifiedKeys: ExtractionField['key'][];
  reason: string;
}

export function evaluateReviewItemCompleteness(
  item: ReviewQueueItem
): ReviewCompletenessEvaluation {
  const problems: ExtractionField['key'][] = [];

  for (const key of CRITICAL_KEYS) {
    const field = item.fields.find((f) => f.key === key);
    if (!field) {
      problems.push(key);
      continue;
    }
    const val = field.value.trim();
    const lower = val.toLowerCase();
    const isUnknownOrPlaceholder =
      !val ||
      lower === 'unknown' ||
      lower === 'check official site' ||
      lower === 'n/a';
    if (isUnknownOrPlaceholder || field.confidence === 'Low') {
      problems.push(key);
      continue;
    }
    if (key === 'type') {
      if (!lower.includes('scholar') && !lower.includes('intern')) {
        problems.push(key);
      }
    }
    if (key === 'title' && val.length < 4) {
      problems.push(key);
    }
    if (key === 'officialUrl' && !isValidHttpUrl(val)) {
      problems.push(key);
    }
    if (key === 'deadline') {
      // Must be either an unambiguous calendar/ISO date OR explicit 'Deadline not listed'
      const isExplicitNoDeadline = lower.includes('deadline not listed');
      const parsedMs = Date.parse(val);
      const isoAttempt = validateAndNormaliseDeadlineIso(val);
      if (!isExplicitNoDeadline && !isoAttempt.ok && Number.isNaN(parsedMs)) {
        problems.push(key);
      }
    }
  }

  if (problems.length === 0) {
    return {
      completeVerified: true,
      missingOrUnverifiedKeys: [],
      reason:
        'All 7 critical fields (type, title, organisation, deadline, eligibility, funding, official URL) are present and verified with High/Medium confidence.',
    };
  }

  return {
    completeVerified: false,
    missingOrUnverifiedKeys: problems,
    reason: `Incomplete or unverified critical field(s): ${problems.join(', ')}. Approving will mark as approved-for-manual-entry without auto-creating a live opportunity.`,
  };
}

function parseReviewFields(extracted: Record<string, unknown> | null, fallbackConf: ExtractionConfidence): ExtractionField[] {
  if (!extracted) return [];
  if (Array.isArray(extracted.fields)) {
    return extracted.fields
      .filter((f): f is ExtractionField => Boolean(f && typeof f === 'object' && 'key' in f))
      .map((f) => ({
        key: f.key,
        label: String(f.label || f.key),
        value: String(f.value || 'Unknown'),
        evidence: String(f.evidence || 'Not provided'),
        confidence:
          f.confidence === 'High' || f.confidence === 'Medium' || f.confidence === 'Low'
            ? f.confidence
            : fallbackConf,
        critical: typeof f.critical === 'boolean' ? f.critical : CRITICAL_KEYS.includes(f.key),
      }));
  }

  const labelMap: Array<[ExtractionField['key'], string]> = [
    ['type', 'Opportunity type'],
    ['title', 'Title'],
    ['organisation', 'Organisation'],
    ['deadline', 'Deadline'],
    ['eligibility', 'Eligibility'],
    ['funding', 'Funding'],
    ['skills', 'Skills'],
    ['officialUrl', 'Official URL'],
  ];

  const fields: ExtractionField[] = [];
  for (const [key, label] of labelMap) {
    const rawVal = extracted[key];
    if (rawVal === undefined) continue;
    const strVal = typeof rawVal === 'string' ? rawVal : 'Unknown';
    const isUnknown = !strVal.trim() || strVal.trim().toLowerCase() === 'unknown';
    fields.push({
      key,
      label,
      value: strVal,
      evidence: String(extracted[`${key}Evidence`] || extracted.evidence || 'Submitted for admin review'),
      confidence: isUnknown ? 'Low' : fallbackConf,
      critical: key !== 'skills',
    });
  }
  return fields;
}

export async function adminLoadReviewQueueFromDb(
  sources: SourceRegistryItem[]
): Promise<AdminWriteResult<ReviewQueueItem[]>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('review_queue')
    .select('id, source_id, extracted, confidence, status');

  if (error) {
    return { ok: false, affectedRows: 0, error: formatDbError(error, 0) };
  }

  const sourceByDbId = new Map<string, SourceRegistryItem>();
  for (const s of sources) {
    if (s.dbId) sourceByDbId.set(s.dbId, s);
  }

  const rows = (data || []) as DbReviewQueueRow[];
  const mapped: ReviewQueueItem[] = rows.map((row) => {
    const extracted =
      row.extracted && typeof row.extracted === 'object' && !Array.isArray(row.extracted)
        ? row.extracted
        : {};
    const conf: ExtractionConfidence =
      row.confidence === 'High' || row.confidence === 'Medium' || row.confidence === 'Low'
        ? (row.confidence as ExtractionConfidence)
        : 'Medium';
    const fields = parseReviewFields(extracted, conf);
    const titleField = fields.find((f) => f.key === 'title')?.value;
    const title =
      (typeof extracted.title === 'string' && extracted.title) ||
      titleField ||
      `Queue item ${row.id.slice(0, 8)}`;
    const matchedSource = sourceByDbId.get(row.source_id);

    const item: ReviewQueueItem = {
      id: `rev-db-${row.id}`,
      dbId: row.id,
      sourceDbId: row.source_id,
      dbStatus: row.status,
      opportunityId:
        typeof extracted.opportunityId === 'string' ? extracted.opportunityId : '',
      title,
      sourceName:
        matchedSource?.name ||
        (typeof extracted.sourceName === 'string' ? extracted.sourceName : 'Official source'),
      discoveredDate:
        typeof extracted.discoveredDate === 'string'
          ? extracted.discoveredDate
          : new Date().toISOString().slice(0, 10),
      status: 'Ready for review',
      fields,
    };

    const completeness = evaluateReviewItemCompleteness(item);
    let uiStatus: ReviewItemStatus = 'Ready for review';
    let reviewNote: string | undefined;

    if (row.status === 'rejected') {
      uiStatus = 'Rejected';
    } else if (row.status === 'approved') {
      const outcome = typeof extracted._decisionOutcome === 'string' ? extracted._decisionOutcome : '';
      if (outcome === 'created-live' || outcome === 'approved-existing' || completeness.completeVerified) {
        uiStatus = 'Approved';
      } else {
        uiStatus = 'Approved — manual entry required';
        reviewNote = 'Approved for manual entry (no live opportunity auto-created).';
      }
    }

    return {
      ...item,
      status: uiStatus,
      reviewNote,
    };
  });

  return {
    ok: true,
    affectedRows: mapped.length,
    data: mapped,
  };
}

export async function adminCreateReviewQueueItemInDb(input: {
  sourceDbId: string;
  sourceName: string;
  type: 'Scholarships' | 'Internships';
  title: string;
  organisation: string;
  deadline: string;
  eligibility: string;
  funding: string;
  officialUrl: string;
  evidence?: string;
}): Promise<AdminWriteResult<{ id: string }>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }
  if (!input.sourceDbId) {
    return { ok: false, affectedRows: 0, error: 'Select a Supabase source row first.' };
  }
  if (!input.title.trim()) {
    return { ok: false, affectedRows: 0, error: 'Title is required.' };
  }

  const evidence = input.evidence?.trim() || 'Submitted by admin in Review Queue';
  const fieldConf = (val: string): ExtractionConfidence => {
    const clean = val.trim().toLowerCase();
    return !clean || clean === 'unknown' || clean === 'check official site' ? 'Low' : 'High';
  };

  const fields: ExtractionField[] = [
    {
      key: 'type',
      label: 'Opportunity type',
      value: input.type,
      evidence,
      confidence: 'High',
      critical: true,
    },
    {
      key: 'title',
      label: 'Title',
      value: input.title.trim(),
      evidence,
      confidence: 'High',
      critical: true,
    },
    {
      key: 'organisation',
      label: 'Organisation',
      value: input.organisation.trim() || 'Unknown',
      evidence,
      confidence: fieldConf(input.organisation),
      critical: true,
    },
    {
      key: 'deadline',
      label: 'Deadline',
      value: input.deadline.trim() || 'Unknown',
      evidence,
      confidence: fieldConf(input.deadline),
      critical: true,
    },
    {
      key: 'eligibility',
      label: 'Eligibility',
      value: input.eligibility.trim() || 'Unknown',
      evidence,
      confidence: fieldConf(input.eligibility),
      critical: true,
    },
    {
      key: 'funding',
      label: 'Funding',
      value: input.funding.trim() || 'Unknown',
      evidence,
      confidence: fieldConf(input.funding),
      critical: true,
    },
    {
      key: 'officialUrl',
      label: 'Official URL',
      value: input.officialUrl.trim() || 'Unknown',
      evidence,
      confidence: isValidHttpUrl(input.officialUrl) ? 'High' : 'Low',
      critical: true,
    },
  ];

  const allHigh = fields.every((f) => f.confidence === 'High');

  const { data, error } = await supabase
    .from('review_queue')
    .insert({
      source_id: input.sourceDbId,
      confidence: allHigh ? 'High' : 'Low',
      status: 'ready_for_review',
      extracted: {
        title: input.title.trim(),
        sourceName: input.sourceName,
        discoveredDate: new Date().toISOString().slice(0, 10),
        fields,
      },
    })
    .select('id');

  const affectedRows = data?.length ?? 0;
  if (error || affectedRows === 0) {
    return {
      ok: false,
      affectedRows,
      error: formatDbError(error, affectedRows),
    };
  }

  return { ok: true, affectedRows, data: { id: data[0].id as string } };
}

export async function adminDecideReviewQueueItemInDb(
  item: ReviewQueueItem,
  decision: 'approved' | 'rejected' | 'ready_for_review',
  existingOpportunities: Opportunity[]
): Promise<AdminWriteResult<ReviewDecisionResult>> {
  if (!supabase) {
    return { ok: false, affectedRows: 0, error: 'Supabase is not configured.' };
  }
  if (!item.dbId) {
    return {
      ok: false,
      affectedRows: 0,
      error: 'This queue item is local-only and has no Supabase review_queue UUID.',
    };
  }

  if (decision === 'rejected' || decision === 'ready_for_review') {
    const { data, error } = await supabase
      .from('review_queue')
      .update({ status: decision })
      .eq('id', item.dbId)
      .select('id, status');

    const affectedRows = data?.length ?? 0;
    if (error || affectedRows === 0) {
      return {
        ok: false,
        affectedRows,
        error: formatDbError(error, affectedRows),
      };
    }

    return {
      ok: true,
      affectedRows,
      data: {
        decision,
        outcome: decision === 'rejected' ? 'rejected' : 'reset',
        message:
          decision === 'rejected'
            ? 'Marked rejected in Supabase review_queue.'
            : 'Reset to ready_for_review in Supabase review_queue.',
      },
    };
  }

  // decision === 'approved'
  const completeness = evaluateReviewItemCompleteness(item);
  const existingMatch = existingOpportunities.find(
    (o) => normalizeMatchKey(o.title) === normalizeMatchKey(item.title)
  );

  let outcome: ReviewApproveOutcome = 'approved-for-manual-entry';
  let createdOpportunityDbId: string | undefined;
  let message =
    'Approved for manual entry — queue item lacks complete verified fields, so no live opportunity was auto-created.';

  // Update review_queue status first (checking affected rows & RLS)
  const updatedExtracted = {
    title: item.title,
    sourceName: item.sourceName,
    discoveredDate: item.discoveredDate,
    opportunityId: item.opportunityId,
    fields: item.fields,
    _decisionOutcome: completeness.completeVerified
      ? existingMatch
        ? 'approved-existing'
        : 'created-live'
      : 'approved-for-manual-entry',
  };

  const { data: queueData, error: queueError } = await supabase
    .from('review_queue')
    .update({ status: 'approved', extracted: updatedExtracted })
    .eq('id', item.dbId)
    .select('id, status');

  const queueRows = queueData?.length ?? 0;
  if (queueError || queueRows === 0) {
    return {
      ok: false,
      affectedRows: queueRows,
      error: formatDbError(queueError, queueRows),
    };
  }

  if (completeness.completeVerified) {
    if (existingMatch) {
      outcome = 'approved-existing';
      message =
        'Approved in review_queue. Matching opportunity already exists in public.opportunities (no duplicate created).';
    } else {
      const getVal = (key: ExtractionField['key']) =>
        item.fields.find((f) => f.key === key)?.value.trim() || '';
      const rawType = getVal('type');
      const rawTitle = getVal('title');
      const rawOrg = getVal('organisation');
      const rawDeadline = getVal('deadline');
      const rawEligibility = getVal('eligibility');
      const rawFunding = getVal('funding');
      const rawUrl = getVal('officialUrl');

      const parsedDl = validateAndNormaliseDeadlineIso(rawDeadline);
      const deadlineIso = parsedDl.ok
        ? parsedDl.iso
        : !Number.isNaN(Date.parse(rawDeadline))
          ? new Date(Date.parse(rawDeadline)).toISOString()
          : null;

      const createRes = await adminCreateOpportunityInDb({
        title: rawTitle,
        orgName: rawOrg,
        category: mapCategoryToDbType(rawType) === 'internship' ? 'Internships' : 'Scholarships',
        adminStatus: 'Verification pending',
        deadlineIsoRaw: deadlineIso || '',
        funding: rawFunding,
        eligibility: rawEligibility,
        officialUrl: rawUrl,
        sourceUrl: rawUrl,
        markVerifiedNow: true,
        changeNote: `Created from approved review_queue item ${item.dbId}`,
      });

      if (!createRes.ok) {
        return {
          ok: false,
          affectedRows: queueRows,
          error: `Review item marked approved, but live opportunity creation failed: ${createRes.error}`,
        };
      }

      outcome = 'created-live';
      createdOpportunityDbId = createRes.data?.id;
      message =
        'Approved in review_queue and created in public.opportunities (Verification pending).';
    }
  }

  return {
    ok: true,
    affectedRows: queueRows,
    data: {
      decision: 'approved',
      outcome,
      createdOpportunityDbId,
      message,
    },
  };
}
