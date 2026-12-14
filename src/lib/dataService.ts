import {
  AdminStatus,
  ChangeHistoryEntry,
  DataSourceInfo,
  Opportunity,
  OrganisationSector,
  OrganisationToFollow,
  VerificationStatus,
} from '../types';
import {
  deriveAvailabilityFromDeadline,
  INITIAL_OPPORTUNITIES,
  ORGANISATIONS_TO_FOLLOW,
} from '../data/opportunities';
import { loadOpportunities } from '../utils/storage';
import { supabase } from './supabaseClient';

export interface DbOrganisationRow {
  id: string;
  name: string;
  sector: string;
  location: string;
  official_url: string | null;
  created_at?: string;
}

export interface DbOpportunityRow {
  id: string;
  title: string;
  organisation_id: string | null;
  type: 'internship' | 'scholarship';
  status: 'open' | 'closed' | 'verification_pending';
  deadline: string | null;
  funding: string | null;
  eligibility: string | null;
  official_url: string | null;
  source_url: string | null;
  published_at: string | null;
  discovered_at: string | null;
  last_verified_at: string | null;
  created_at?: string;
}

const VALID_SECTORS: OrganisationSector[] = [
  'Banking',
  'Fintech',
  'Technology',
  'International/NGO',
  'Manufacturing',
  'Telecom',
  'Aviation',
  'Development',
];

export function normalizeMatchKey(value: string): string {
  return value
    .trim()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function slugifyId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function formatDeadlineEnGb(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function mapDbOrganisations(rows: DbOrganisationRow[]): OrganisationToFollow[] {
  const localByName = new Map<string, OrganisationToFollow>();
  for (const org of ORGANISATIONS_TO_FOLLOW) {
    localByName.set(normalizeMatchKey(org.name), org);
  }

  return rows.map((row) => {
    const local = localByName.get(normalizeMatchKey(row.name));
    const sector: OrganisationSector = VALID_SECTORS.includes(row.sector as OrganisationSector)
      ? (row.sector as OrganisationSector)
      : local?.sector || 'Technology';

    return {
      id: local?.id || `org-${slugifyId(row.name) || row.id}`,
      dbId: row.id,
      name: row.name,
      sector,
      descriptor: local?.descriptor,
      location: row.location || local?.location || 'Ethiopia',
      fields: local?.fields || [],
      officialUrl: row.official_url || null,
      note: local?.note || 'No verified open internship from this organisation right now.',
    };
  });
}

export interface DbChangeHistoryRow {
  id: string;
  opportunity_id: string;
  change: string;
  created_at: string;
}

export function mapDbOpportunities(
  rows: DbOpportunityRow[],
  organisations: OrganisationToFollow[],
  changeHistoryRows: DbChangeHistoryRow[] = []
): Opportunity[] {
  const localByTitle = new Map<string, Opportunity>();
  for (const opp of INITIAL_OPPORTUNITIES) {
    localByTitle.set(normalizeMatchKey(opp.title), opp);
  }

  const orgNameByDbId = new Map<string, string>();
  for (const org of organisations) {
    if (org.dbId) {
      orgNameByDbId.set(org.dbId, org.name);
    }
  }

  const dbHistoryByOppId = new Map<string, ChangeHistoryEntry[]>();
  for (const ch of changeHistoryRows) {
    const formattedDate = ch.created_at
      ? new Date(ch.created_at).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'Recent';
    const list = dbHistoryByOppId.get(ch.opportunity_id) || [];
    list.push({
      id: `ch-db-${ch.id}`,
      date: formattedDate,
      summary: ch.change,
    });
    dbHistoryByOppId.set(ch.opportunity_id, list);
  }

  return rows.map((row) => {
    const local = localByTitle.get(normalizeMatchKey(row.title));

    const sameDeadlineInstant = Boolean(
      row.deadline &&
        local?.deadlineIso &&
        new Date(row.deadline).getTime() === new Date(local.deadlineIso).getTime()
    );

    const deadlineIso = row.deadline
      ? sameDeadlineInstant && local?.deadlineIso
        ? local.deadlineIso
        : row.deadline
      : null;

    const deadlineDisplay = deadlineIso
      ? sameDeadlineInstant && local?.deadlineDisplay
        ? local.deadlineDisplay
        : formatDeadlineEnGb(deadlineIso)
      : row.status === 'open'
        ? local && !local.deadlineIso
          ? local.deadlineDisplay
          : 'Deadline not listed — check official page'
        : local && !local.deadlineIso
          ? local.deadlineDisplay
          : 'Check official site';

    const verificationStatus: VerificationStatus =
      row.status === 'verification_pending' ? 'Verification pending' : 'Verified';

    const availabilityStatus = deriveAvailabilityFromDeadline(row.status, deadlineIso);

    const adminStatus: AdminStatus =
      row.status === 'closed' || availabilityStatus === 'Closed'
        ? 'Closed'
        : row.status === 'verification_pending'
          ? 'Verification pending'
          : 'Published';

    const fundingText = row.funding?.trim() || local?.funding || 'Check official site';
    const fundingLower = fundingText.toLowerCase();
    const fundingType =
      fundingLower.includes('fully funded') || fundingLower.includes('fully covers') || fundingLower.includes('full cost')
        ? 'Fully funded'
        : 'Check official site';

    const orgDisplay =
      (row.organisation_id ? orgNameByDbId.get(row.organisation_id) : undefined) ||
      local?.org ||
      'Check official site';

    const eligibleNationalities =
      row.eligibility?.trim()
        ? local && row.eligibility.trim().startsWith(local.eligibleNationalities)
          ? local.eligibleNationalities
          : row.eligibility.trim()
        : local?.eligibleNationalities || 'Check official site';

    const publishedDate = row.published_at
      ? row.published_at.slice(0, 10)
      : local?.publishedDate || 'Check official site';
    const discoveredDate = row.discovered_at
      ? row.discovered_at.slice(0, 10)
      : local?.discoveredDate || 'Check official site';
    const lastVerifiedDate = row.last_verified_at
      ? row.last_verified_at.slice(0, 10)
      : 'Check official site';

    return {
      id: local?.id || `db-${row.id}`,
      dbId: row.id,
      title: row.title,
      category:
        row.type === 'internship' ? 'Internships' : local?.category || 'Scholarships',
      org: orgDisplay,
      description:
        local?.description ||
        row.eligibility ||
        'Check official site for full details and programme description.',
      country: local?.country || 'Check official site',
      location: local?.location || 'Check official site',
      arrangement: local?.arrangement || 'Check official site',
      eligibleNationalities,
      fields: local?.fields || ['Engineering'],
      level: local?.level || 'Check official site',
      studyLevels: local?.studyLevels || ['Check official site'],
      skills: local?.skills || [],
      funding: fundingText,
      fundingType,
      experienceRequirement: local?.experienceRequirement || 'Check official site',
      duration: local?.duration || 'Check official site',
      deadlineIso,
      deadlineDisplay,
      officialUrl: row.official_url || local?.officialUrl || '',
      sourceUrl: row.source_url || local?.sourceUrl || row.official_url || '',
      publishedDate,
      discoveredDate,
      lastVerifiedDate,
      verificationStatus,
      availabilityStatus,
      adminStatus,
      eligibilitySummary:
        local?.eligibilitySummary ||
        (row.eligibility ? [row.eligibility] : ['Check official site for eligibility details.']),
      requiredDocuments: local?.requiredDocuments || ['Check official site'],
      applicationSteps:
        local?.applicationSteps || ['Visit the official website to review instructions and apply.'],
      verificationChecklist: local?.verificationChecklist,
      changeHistory: (() => {
        const dbEntries = dbHistoryByOppId.get(row.id) || [];
        const localEntries = local?.changeHistory || [];
        if (dbEntries.length === 0) return local?.changeHistory;
        const seenSummaries = new Set(dbEntries.map((e) => e.summary));
        return [...dbEntries, ...localEntries.filter((e) => !seenSummaries.has(e.summary))];
      })(),
    };
  });
}

export interface PublicCatalogResult {
  opportunities: Opportunity[];
  organisations: OrganisationToFollow[];
  dataSource: DataSourceInfo;
}

export async function loadPublicCatalog(): Promise<PublicCatalogResult> {
  const localOpps = loadOpportunities();
  const localOrgs = ORGANISATIONS_TO_FOLLOW;

  if (!supabase) {
    return {
      opportunities: localOpps,
      organisations: localOrgs,
      dataSource: {
        source: 'local',
        orgCount: localOrgs.length,
        oppCount: localOpps.length,
      },
    };
  }

  try {
    const [orgsRes, oppsRes, historyRes] = await Promise.all([
      supabase
        .from('organisations')
        .select('id, name, sector, location, official_url, created_at')
        .order('created_at', { ascending: true })
        .order('name', { ascending: true }),
      supabase
        .from('opportunities')
        .select(
          'id, title, organisation_id, type, status, deadline, funding, eligibility, official_url, source_url, published_at, discovered_at, last_verified_at, created_at'
        )
        .order('discovered_at', { ascending: false }),
      supabase
        .from('change_history')
        .select('id, opportunity_id, change, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
    ]);

    if (orgsRes.error || oppsRes.error) {
      const reason = orgsRes.error?.message || oppsRes.error?.message || 'Fetch error';
      return {
        opportunities: localOpps,
        organisations: localOrgs,
        dataSource: {
          source: 'local',
          orgCount: localOrgs.length,
          oppCount: localOpps.length,
          fallbackReason: reason,
        },
      };
    }

    const mappedOrgs = mapDbOrganisations((orgsRes.data || []) as DbOrganisationRow[]);
    const dbHistoryRows = historyRes.error
      ? []
      : ((historyRes.data || []) as DbChangeHistoryRow[]);
    const mappedOpps = mapDbOpportunities(
      (oppsRes.data || []) as DbOpportunityRow[],
      mappedOrgs,
      dbHistoryRows
    );

    return {
      opportunities: mappedOpps,
      organisations: mappedOrgs,
      dataSource: {
        source: 'supabase',
        orgCount: mappedOrgs.length,
        oppCount: mappedOpps.length,
      },
    };
  } catch (err) {
    return {
      opportunities: localOpps,
      organisations: localOrgs,
      dataSource: {
        source: 'local',
        orgCount: localOrgs.length,
        oppCount: localOpps.length,
        fallbackReason: err instanceof Error ? err.message : 'Network error',
      },
    };
  }
}
