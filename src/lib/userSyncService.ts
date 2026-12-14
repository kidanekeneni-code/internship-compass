import {
  ExploreFilters,
  LocalNotification,
  NotificationFrequency,
  NotificationPreferences,
  Opportunity,
  OpportunityCategory,
  OrganisationToFollow,
  ReminderLeadTime,
  SavedSearch,
  StudentProfile,
  TrackedApplication,
  TrackerHistoryEntry,
  TrackerStatus,
  UserRole,
} from '../types';
import { DEFAULT_FILTERS } from '../utils/filtering';
import { DEFAULT_NOTIFICATION_PREFERENCES, DEFAULT_PROFILE } from '../utils/storage';
import { formatSavedSearchSummary } from '../pages/SavedSearchesPage';
import { getCurrentDateLabel } from '../data/opportunities';
import { normalizeMatchKey } from './dataService';
import { supabase } from './supabaseClient';

export interface SyncResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface UserSyncedSnapshot {
  userRole: UserRole;
  profile: StudentProfile;
  followedOrgIds: string[];
  savedIds: string[];
  tracker: TrackedApplication[];
  savedSearches: SavedSearch[];
  notifications: LocalNotification[];
  notificationPrefs: NotificationPreferences;
}

export async function fetchSignedInUserRole(userId: string): Promise<UserRole> {
  if (!supabase || !userId) return 'student';
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return 'student';
    return data.role === 'admin' ? 'admin' : 'student';
  } catch {
    return 'student';
  }
}

function leadTimeToReminderDays(leadTime?: ReminderLeadTime): 1 | 3 | 7 | null {
  if (leadTime === '7d') return 7;
  if (leadTime === '3d') return 3;
  if (leadTime === '1d') return 1;
  return null;
}

function reminderDaysToLeadTime(days: number | null | undefined): ReminderLeadTime {
  if (days === 7) return '7d';
  if (days === 3) return '3d';
  if (days === 1) return '1d';
  return 'none';
}

function formatDbTimestampLabel(iso?: string | null): string {
  if (!iso) return getCurrentDateLabel();
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return getCurrentDateLabel();
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function asStringArray(val: unknown): string[] {
  return Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string') : [];
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

const VALID_TRACKER_STATUSES: TrackerStatus[] = [
  'Saved',
  'Preparing',
  'Applied',
  'Interview',
  'Accepted',
  'Rejected',
];

function buildPreferencesPayload(
  profile: StudentProfile,
  followedOrgNames: string[]
): Record<string, unknown> {
  return {
    hasSavedProfile: profile.hasSavedProfile,
    academicYear: profile.academicYear,
    fieldOfStudy: profile.fieldOfStudy,
    specialisation: profile.specialisation,
    graduationYear: profile.graduationYear,
    interests: profile.interests,
    skills: profile.skills,
    preferredCountries: profile.preferredCountries,
    internshipArrangement: profile.internshipArrangement,
    paidPreference: profile.paidPreference,
    organisationTypes: profile.organisationTypes,
    internshipDuration: profile.internshipDuration,
    commitmentType: profile.commitmentType,
    experienceTier: profile.experienceTier,
    preferredTechnologies: profile.preferredTechnologies,
    targetOrganisations: profile.targetOrganisations,
    nationality: profile.nationality,
    scholarshipLevels: profile.scholarshipLevels,
    scholarshipField: profile.scholarshipField,
    scholarshipSpecialisation: profile.scholarshipSpecialisation,
    preferredRegions: profile.preferredRegions,
    preferredDestinations: profile.preferredDestinations,
    fundingPreference: profile.fundingPreference,
    studyEnvironment: profile.studyEnvironment,
    gpa: profile.gpa,
    languageQualifications: profile.languageQualifications,
    willingToRelocate: profile.willingToRelocate,
    scholarshipDuration: profile.scholarshipDuration,
    applicationFeePreference: profile.applicationFeePreference,
    followedOrganisationNames: followedOrgNames,
  };
}

function parseNotificationPreferences(raw: unknown): NotificationPreferences {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_NOTIFICATION_PREFERENCES;
  }
  const obj = raw as Record<string, unknown>;
  const validCategories: OpportunityCategory[] = [
    'Internships',
    'Scholarships',
    'Jobs',
    'Research',
    'Training',
    'Competitions',
  ];
  const categories = Array.isArray(obj.categories)
    ? obj.categories.filter((c): c is OpportunityCategory =>
        typeof c === 'string' && (validCategories as string[]).includes(c)
      )
    : DEFAULT_NOTIFICATION_PREFERENCES.categories;

  const validFrequencies: NotificationFrequency[] = ['Immediately', 'Daily', 'Weekly'];
  const frequency =
    typeof obj.frequency === 'string' && (validFrequencies as string[]).includes(obj.frequency)
      ? (obj.frequency as NotificationFrequency)
      : DEFAULT_NOTIFICATION_PREFERENCES.frequency;

  return {
    categories,
    frequency,
    deadlineRemindersEnabled:
      typeof obj.deadlineRemindersEnabled === 'boolean'
        ? obj.deadlineRemindersEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.deadlineRemindersEnabled,
    savedSearchAlertsEnabled:
      typeof obj.savedSearchAlertsEnabled === 'boolean'
        ? obj.savedSearchAlertsEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.savedSearchAlertsEnabled,
    emailAlertsOptIn:
      typeof obj.emailAlertsOptIn === 'boolean'
        ? obj.emailAlertsOptIn
        : DEFAULT_NOTIFICATION_PREFERENCES.emailAlertsOptIn,
    pauseAll:
      typeof obj.pauseAll === 'boolean'
        ? obj.pauseAll
        : DEFAULT_NOTIFICATION_PREFERENCES.pauseAll,
  };
}

function isMissingColumnError(err: { message?: string; code?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    /column .* does not exist|could not find the .* column/i.test(err.message || '')
  );
}

export async function loadUserSyncedData(
  user: { id: string; email: string; name?: string; university?: string },
  opportunities: Opportunity[],
  organisations: OrganisationToFollow[]
): Promise<SyncResult<UserSyncedSnapshot>> {
  if (!supabase) {
    return { ok: false, error: 'Backend is not connected.' };
  }

  try {
    const [profileRes, savedRes, appsRes, checklistsRes, searchesRes, initialNotifsRes] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('id, email, full_name, role, university, department, study_level, preferences')
          .eq('id', user.id)
          .maybeSingle(),
        supabase.from('saved_opportunities').select('opportunity_id').eq('user_id', user.id),
        supabase
          .from('applications')
          .select('opportunity_id, status, reminder_days, history')
          .eq('user_id', user.id),
        supabase
          .from('document_checklists')
          .select('opportunity_id, documents')
          .eq('user_id', user.id),
        supabase
          .from('saved_searches')
          .select('id, query, filters, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('notifications')
          .select('id, title, body, is_read, created_at, type, dedupe_key, opportunity_id, saved_search_id, emailed_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

    let notifsData: Array<Record<string, unknown>> =
      (initialNotifsRes.data as Array<Record<string, unknown>> | null) || [];
    let notifsError = initialNotifsRes.error;

    if (isMissingColumnError(notifsError)) {
      const fallbackNotifs = await supabase
        .from('notifications')
        .select('id, title, body, is_read, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      notifsData = (fallbackNotifs.data as Array<Record<string, unknown>> | null) || [];
      notifsError = fallbackNotifs.error;
    }

    const firstError =
      profileRes.error ||
      savedRes.error ||
      appsRes.error ||
      checklistsRes.error ||
      searchesRes.error ||
      notifsError;

    if (firstError) {
      return { ok: false, error: firstError.message };
    }

    const oppByDbId = new Map<string, Opportunity>();
    for (const opp of opportunities) {
      if (opp.dbId) oppByDbId.set(opp.dbId, opp);
    }

    const orgByName = new Map<string, OrganisationToFollow>();
    for (const org of organisations) {
      orgByName.set(normalizeMatchKey(org.name), org);
    }

    // 1. Profile & Followed Organisations
    const profRow = profileRes.data;
    const rawPrefs =
      profRow?.preferences && typeof profRow.preferences === 'object' && !Array.isArray(profRow.preferences)
        ? (profRow.preferences as Record<string, unknown>)
        : {};

    const profile: StudentProfile = {
      ...DEFAULT_PROFILE,
      hasSavedProfile: Boolean(
        rawPrefs.hasSavedProfile ??
          (profRow?.department ||
            profRow?.study_level ||
            asString(rawPrefs.fieldOfStudy) ||
            asStringArray(rawPrefs.interests).length > 0 ||
            asStringArray(rawPrefs.scholarshipLevels).length > 0)
      ),
      fullName: asString(profRow?.full_name, user.name || ''),
      university: asString(profRow?.university, user.university || ''),
      department: asString(profRow?.department),
      currentLevel: asString(profRow?.study_level),
      academicYear: asString(rawPrefs.academicYear),
      fieldOfStudy: asString(rawPrefs.fieldOfStudy),
      specialisation: asString(rawPrefs.specialisation),
      graduationYear: asString(rawPrefs.graduationYear),
      interests: asStringArray(rawPrefs.interests),
      skills: asStringArray(rawPrefs.skills),
      preferredCountries: asStringArray(rawPrefs.preferredCountries),
      internshipArrangement: asString(rawPrefs.internshipArrangement),
      paidPreference: asString(rawPrefs.paidPreference) as StudentProfile['paidPreference'],
      organisationTypes: asStringArray(rawPrefs.organisationTypes),
      internshipDuration: asString(rawPrefs.internshipDuration),
      commitmentType: asString(rawPrefs.commitmentType) as StudentProfile['commitmentType'],
      experienceTier: asString(rawPrefs.experienceTier) as StudentProfile['experienceTier'],
      preferredTechnologies: asStringArray(rawPrefs.preferredTechnologies),
      targetOrganisations: asStringArray(rawPrefs.targetOrganisations),
      nationality: asString(rawPrefs.nationality, 'Ethiopian') || 'Ethiopian',
      scholarshipLevels: asStringArray(rawPrefs.scholarshipLevels),
      scholarshipField: asString(rawPrefs.scholarshipField),
      scholarshipSpecialisation: asString(rawPrefs.scholarshipSpecialisation),
      preferredRegions: asStringArray(rawPrefs.preferredRegions),
      preferredDestinations: asString(rawPrefs.preferredDestinations),
      fundingPreference: asString(
        rawPrefs.fundingPreference
      ) as StudentProfile['fundingPreference'],
      studyEnvironment: asString(rawPrefs.studyEnvironment),
      gpa: asString(rawPrefs.gpa),
      languageQualifications: asString(rawPrefs.languageQualifications),
      willingToRelocate: asString(
        rawPrefs.willingToRelocate
      ) as StudentProfile['willingToRelocate'],
      scholarshipDuration: asString(rawPrefs.scholarshipDuration),
      applicationFeePreference: asString(
        rawPrefs.applicationFeePreference
      ) as StudentProfile['applicationFeePreference'],
    };

    const followedNames = asStringArray(rawPrefs.followedOrganisationNames);
    const followedOrgIds = followedNames
      .map((name) => orgByName.get(normalizeMatchKey(name))?.id)
      .filter((id): id is string => Boolean(id));

    // 2. Saved Opportunities
    const savedIds = (savedRes.data || [])
      .map((r) => oppByDbId.get(r.opportunity_id)?.id)
      .filter((id): id is string => Boolean(id));

    // 3. Document Checklists mapped by local oppId
    const checklistsByLocalId = new Map<string, Record<string, boolean>>();
    for (const row of checklistsRes.data || []) {
      const opp = oppByDbId.get(row.opportunity_id);
      if (!opp) continue;
      const docs =
        row.documents && typeof row.documents === 'object' && !Array.isArray(row.documents)
          ? (row.documents as Record<string, boolean>)
          : {};
      checklistsByLocalId.set(opp.id, docs);
    }

    // 4. Applications / Tracker
    const trackerMap = new Map<string, TrackedApplication>();
    for (const row of appsRes.data || []) {
      const opp = oppByDbId.get(row.opportunity_id);
      if (!opp) continue;
      const status: TrackerStatus = VALID_TRACKER_STATUSES.includes(row.status as TrackerStatus)
        ? (row.status as TrackerStatus)
        : 'Saved';
      const history: TrackerHistoryEntry[] = Array.isArray(row.history)
        ? (row.history as TrackerHistoryEntry[])
        : [];
      const latestDate = history[0]?.date || getCurrentDateLabel();

      trackerMap.set(opp.id, {
        opportunityId: opp.id,
        status,
        notes: '',
        updatedAt: latestDate,
        documentChecklist: checklistsByLocalId.get(opp.id) || {},
        reminderLeadTime: reminderDaysToLeadTime(row.reminder_days),
        history,
      });
    }

    // Ensure any document checklist without an applications row is still represented
    for (const [oppId, docs] of checklistsByLocalId.entries()) {
      if (!trackerMap.has(oppId)) {
        trackerMap.set(oppId, {
          opportunityId: oppId,
          status: 'Saved',
          notes: '',
          updatedAt: getCurrentDateLabel(),
          documentChecklist: docs,
          reminderLeadTime: 'none',
          history: [],
        });
      }
    }

    // 5. Saved Searches
    const savedSearches: SavedSearch[] = (searchesRes.data || []).map((row) => {
      const rawFilters =
        row.filters && typeof row.filters === 'object' && !Array.isArray(row.filters)
          ? (row.filters as Partial<ExploreFilters>)
          : {};
      const mergedFilters: ExploreFilters = {
        ...DEFAULT_FILTERS,
        ...rawFilters,
        query: typeof rawFilters.query === 'string' ? rawFilters.query : row.query || '',
      };
      return {
        id: `srch-db-${row.id}`,
        dbId: row.id,
        name: formatSavedSearchSummary(mergedFilters),
        filters: mergedFilters,
        createdAt: formatDbTimestampLabel(row.created_at),
      };
    });

    // 6. Notifications
    const searchByDbId = new Map<string, SavedSearch>();
    for (const s of savedSearches) {
      if (s.dbId) searchByDbId.set(s.dbId, s);
    }

    const notifications: LocalNotification[] = notifsData.map((row) => {
      const id = String(row.id);
      const title = String(row.title || '');
      const body = String(row.body || '');
      const rowType = row.type === 'deadline_reminder' || row.type === 'saved_search'
        ? row.type
        : title.startsWith('Deadline reminder')
          ? 'deadline_reminder'
          : 'saved_search';
      const dbOppId = typeof row.opportunity_id === 'string' ? row.opportunity_id : undefined;
      const dbSearchId = typeof row.saved_search_id === 'string' ? row.saved_search_id : undefined;
      const matchedOpp = dbOppId
        ? oppByDbId.get(dbOppId)
        : opportunities.find(
            (o) => title === `Deadline reminder: ${o.title}` || title.endsWith(`: ${o.title}`)
          );
      const matchedSearch = dbSearchId ? searchByDbId.get(dbSearchId) : undefined;

      return {
        id: `notif-db-${id}`,
        dbId: id,
        dedupeKey: typeof row.dedupe_key === 'string' ? row.dedupe_key : undefined,
        title,
        message: body,
        createdAt: formatDbTimestampLabel(
          typeof row.created_at === 'string' ? row.created_at : undefined
        ),
        read: Boolean(row.is_read),
        type: rowType,
        opportunityId: matchedOpp?.id,
        dbOpportunityId: dbOppId,
        savedSearchId: matchedSearch?.id,
        dbSavedSearchId: dbSearchId,
        emailedAt: typeof row.emailed_at === 'string' ? row.emailed_at : null,
      };
    });

    const notificationPrefs = parseNotificationPreferences(rawPrefs.notificationPreferences);
    const userRole: UserRole = profRow?.role === 'admin' ? 'admin' : 'student';

    return {
      ok: true,
      data: {
        userRole,
        profile,
        followedOrgIds,
        savedIds,
        tracker: Array.from(trackerMap.values()),
        savedSearches,
        notifications,
        notificationPrefs,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to load user data.',
    };
  }
}

export async function syncProfileAndFollowedOrgs(
  user: { id: string; email: string },
  profile: StudentProfile,
  followedOrgNames: string[]
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const { data: existing, error: readErr } = await supabase
      .from('profiles')
      .select('id, preferences')
      .eq('id', user.id)
      .maybeSingle();

    if (readErr) return { ok: false, error: readErr.message };

    const existingPrefs =
      existing?.preferences &&
      typeof existing.preferences === 'object' &&
      !Array.isArray(existing.preferences)
        ? (existing.preferences as Record<string, unknown>)
        : {};

    const mergedPrefs: Record<string, unknown> = {
      ...existingPrefs,
      ...buildPreferencesPayload(profile, followedOrgNames),
    };

    if (existing) {
      const { error } = await supabase
        .from('profiles')
        .update({
          email: user.email,
          full_name: profile.fullName,
          university: profile.university,
          department: profile.department,
          study_level: profile.currentLevel,
          preferences: mergedPrefs,
        })
        .eq('id', user.id);

      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const { error } = await supabase.from('profiles').insert({
      id: user.id,
      email: user.email,
      full_name: profile.fullName,
      role: 'student',
      university: profile.university,
      department: profile.department,
      study_level: profile.currentLevel,
      preferences: mergedPrefs,
    });

    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncNotificationPreferences(
  user: { id: string; email: string },
  prefs: NotificationPreferences
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const { data: existing, error: readErr } = await supabase
      .from('profiles')
      .select('id, preferences')
      .eq('id', user.id)
      .maybeSingle();

    if (readErr) return { ok: false, error: readErr.message };

    const existingPrefs =
      existing?.preferences &&
      typeof existing.preferences === 'object' &&
      !Array.isArray(existing.preferences)
        ? (existing.preferences as Record<string, unknown>)
        : {};

    const mergedPrefs: Record<string, unknown> = {
      ...existingPrefs,
      notificationPreferences: prefs,
    };

    if (existing) {
      const { error } = await supabase
        .from('profiles')
        .update({ preferences: mergedPrefs })
        .eq('id', user.id);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const { error } = await supabase.from('profiles').insert({
      id: user.id,
      email: user.email,
      role: 'student',
      preferences: mergedPrefs,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncSavedOpportunity(
  userId: string,
  dbOpportunityId: string,
  saved: boolean
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    if (saved) {
      const { error } = await supabase
        .from('saved_opportunities')
        .upsert(
          { user_id: userId, opportunity_id: dbOpportunityId },
          { onConflict: 'user_id,opportunity_id' }
        );
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const { error } = await supabase
      .from('saved_opportunities')
      .delete()
      .eq('user_id', userId)
      .eq('opportunity_id', dbOpportunityId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncApplication(
  userId: string,
  dbOpportunityId: string,
  entry: TrackedApplication
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const { error } = await supabase.from('applications').upsert(
      {
        user_id: userId,
        opportunity_id: dbOpportunityId,
        status: entry.status,
        reminder_days: leadTimeToReminderDays(entry.reminderLeadTime),
        history: entry.history || [],
      },
      { onConflict: 'user_id,opportunity_id' }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncRemoveApplication(
  userId: string,
  dbOpportunityId: string
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const [appDel, savedDel, docDel] = await Promise.all([
      supabase
        .from('applications')
        .delete()
        .eq('user_id', userId)
        .eq('opportunity_id', dbOpportunityId),
      supabase
        .from('saved_opportunities')
        .delete()
        .eq('user_id', userId)
        .eq('opportunity_id', dbOpportunityId),
      supabase
        .from('document_checklists')
        .delete()
        .eq('user_id', userId)
        .eq('opportunity_id', dbOpportunityId),
    ]);
    const err = appDel.error || savedDel.error || docDel.error;
    if (err) return { ok: false, error: err.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncDocumentChecklist(
  userId: string,
  dbOpportunityId: string,
  documents: Record<string, boolean>
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const { error } = await supabase.from('document_checklists').upsert(
      {
        user_id: userId,
        opportunity_id: dbOpportunityId,
        documents,
      },
      { onConflict: 'user_id,opportunity_id' }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncCreateSavedSearch(
  userId: string,
  filters: ExploreFilters
): Promise<SyncResult<{ dbId: string }>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const { data, error } = await supabase
      .from('saved_searches')
      .insert({
        user_id: userId,
        query: filters.query || '',
        filters,
      })
      .select('id')
      .single();
    if (error) return { ok: false, error: error.message };
    return { ok: true, data: { dbId: data.id } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncDeleteSavedSearch(
  userId: string,
  search: SavedSearch
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    if (search.dbId) {
      const { error } = await supabase
        .from('saved_searches')
        .delete()
        .eq('id', search.dbId)
        .eq('user_id', userId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const { data: rows, error: listErr } = await supabase
      .from('saved_searches')
      .select('id, query, filters')
      .eq('user_id', userId)
      .eq('query', search.filters.query || '');
    if (listErr) return { ok: false, error: listErr.message };

    const targetSerialized = JSON.stringify(search.filters);
    const match = (rows || []).find((r) => JSON.stringify(r.filters) === targetSerialized);
    if (!match) return { ok: true };

    const { error } = await supabase
      .from('saved_searches')
      .delete()
      .eq('id', match.id)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncCreateNotificationIdempotent(
  userId: string,
  notif: LocalNotification
): Promise<SyncResult<{ dbId: string; read: boolean; inserted: boolean }>> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const dedupeKey = notif.dedupeKey?.trim();

    if (dedupeKey) {
      const { data: byKey, error: keyErr } = await supabase
        .from('notifications')
        .select('id, is_read')
        .eq('user_id', userId)
        .eq('dedupe_key', dedupeKey)
        .limit(1);

      if (!keyErr && byKey && byKey.length > 0) {
        return {
          ok: true,
          data: {
            dbId: byKey[0].id,
            read: Boolean(byKey[0].is_read),
            inserted: false,
          },
        };
      }
    }

    const { data: existing, error: checkErr } = await supabase
      .from('notifications')
      .select('id, is_read')
      .eq('user_id', userId)
      .eq('title', notif.title)
      .eq('body', notif.message)
      .limit(1);

    if (checkErr) return { ok: false, error: checkErr.message };

    if (existing && existing.length > 0) {
      return {
        ok: true,
        data: {
          dbId: existing[0].id,
          read: Boolean(existing[0].is_read),
          inserted: false,
        },
      };
    }

    const richPayload: Record<string, unknown> = {
      user_id: userId,
      title: notif.title,
      body: notif.message,
      is_read: notif.read,
      type: notif.type,
      dedupe_key: dedupeKey || null,
      opportunity_id: notif.dbOpportunityId || null,
      saved_search_id: notif.dbSavedSearchId || null,
    };

    const { data, error } = await supabase
      .from('notifications')
      .insert(richPayload)
      .select('id')
      .single();

    if (!error && data) {
      return {
        ok: true,
        data: { dbId: data.id, read: notif.read, inserted: true },
      };
    }

    // Handle race conflict on (user_id, dedupe_key)
    if (error && error.code === '23505' && dedupeKey) {
      const { data: raced } = await supabase
        .from('notifications')
        .select('id, is_read')
        .eq('user_id', userId)
        .eq('dedupe_key', dedupeKey)
        .limit(1);
      if (raced && raced.length > 0) {
        return {
          ok: true,
          data: {
            dbId: raced[0].id,
            read: Boolean(raced[0].is_read),
            inserted: false,
          },
        };
      }
    }

    // Graceful fallback if notifications_alerts.sql migration hasn't been run yet
    if (isMissingColumnError(error)) {
      const { data: baseData, error: baseErr } = await supabase
        .from('notifications')
        .insert({
          user_id: userId,
          title: notif.title,
          body: notif.message,
          is_read: notif.read,
        })
        .select('id')
        .single();

      if (baseErr || !baseData) {
        return { ok: false, error: baseErr?.message || 'Could not save notification.' };
      }

      return {
        ok: true,
        data: { dbId: baseData.id, read: notif.read, inserted: true },
      };
    }

    return { ok: false, error: error?.message || 'Could not save notification.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncMarkNotificationRead(
  userId: string,
  notif: LocalNotification
): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    if (notif.dbId) {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notif.dbId)
        .eq('user_id', userId);
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('title', notif.title)
      .eq('body', notif.message);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncMarkAllNotificationsRead(userId: string): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}

export async function syncClearNotifications(userId: string): Promise<SyncResult> {
  if (!supabase) return { ok: false, error: 'Backend is not connected.' };
  try {
    const { error } = await supabase.from('notifications').delete().eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed.' };
  }
}
