import {
  DemoUser,
  DiscoveryCheckLog,
  IssueReport,
  LocalNotification,
  NotificationPreferences,
  Opportunity,
  OpportunityActivity,
  ReviewQueueItem,
  SavedSearch,
  SourceRegistryItem,
  StudentProfile,
  TrackedApplication,
  VaultDocumentItem,
} from '../types';
import { getCurrentDateLabel, INITIAL_OPPORTUNITIES } from '../data/opportunities';
import { INITIAL_REVIEW_QUEUE, INITIAL_SOURCE_REGISTRY } from '../data/adminWorkflowData';

const KEYS = {
  opportunities: 'ic_opportunities_v1',
  savedIds: 'ic_saved_ids_v1',
  tracker: 'ic_tracker_v1',
  followedOrgs: 'ic_followed_orgs_v1',
  profile: 'ic_profile_v1',
  demoUser: 'ic_demo_user_v1',
  reports: 'ic_reports_v1',
  compareIds: 'ic_compare_ids_v1',
  activity: 'ic_activity_v1',
  careerSkills: 'ic_career_skills_v1',
  sources: 'ic_admin_sources_v1',
  discoveryQueue: 'ic_discovery_queue_v1',
  reviewQueue: 'ic_review_queue_v1',
  savedSearches: 'ic_saved_searches_v1',
  notifications: 'ic_notifications_v1',
  notificationPrefs: 'ic_notification_prefs_v1',
  documentVault: 'ic_document_vault_v1',
} as const;

export const STANDARD_APPLICATION_DOCUMENTS = [
  'CV',
  'Academic transcript',
  'Recommendation letter',
  'Motivation letter',
  'Passport',
  'Language certificate',
  'Portfolio',
] as const;

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  categories: [
    'Internships',
    'Scholarships',
    'Jobs',
    'Research',
    'Training',
    'Competitions',
  ],
  frequency: 'Immediately',
  deadlineRemindersEnabled: true,
  savedSearchAlertsEnabled: true,
  emailAlertsOptIn: false,
  pauseAll: false,
};

export const DEFAULT_PROFILE: StudentProfile = {
  hasSavedProfile: false,
  fullName: '',
  university: '',
  department: '',
  academicYear: '',
  currentLevel: '',
  fieldOfStudy: '',
  specialisation: '',
  graduationYear: '',
  interests: [],
  skills: [],
  preferredCountries: [],
  internshipArrangement: '',
  paidPreference: '',
  organisationTypes: [],
  internshipDuration: '',
  commitmentType: '',
  experienceTier: '',
  preferredTechnologies: [],
  targetOrganisations: [],
  nationality: 'Ethiopian',
  scholarshipLevels: [],
  scholarshipField: '',
  scholarshipSpecialisation: '',
  preferredRegions: [],
  preferredDestinations: '',
  fundingPreference: '',
  studyEnvironment: '',
  gpa: '',
  languageQualifications: '',
  willingToRelocate: '',
  scholarshipDuration: '',
  applicationFeePreference: '',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function loadOpportunities(): Opportunity[] {
  const stored = readJson<Opportunity[] | null>(KEYS.opportunities, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return INITIAL_OPPORTUNITIES;
  }

  const storedById = new Map<string, Opportunity>();
  for (const item of stored) {
    storedById.set(item.id, item);
  }

  const mergedInitial = INITIAL_OPPORTUNITIES.map((init) => {
    const existing = storedById.get(init.id);
    if (!existing) return init;

    const initHasNewerVerification =
      init.lastVerifiedDate !== 'Check official site' &&
      (existing.lastVerifiedDate === 'Check official site' ||
        init.lastVerifiedDate > existing.lastVerifiedDate);

    if (initHasNewerVerification) {
      return {
        ...existing,
        lastVerifiedDate: init.lastVerifiedDate,
        availabilityStatus: init.availabilityStatus,
        changeHistory: init.changeHistory,
      };
    }

    if (!existing.changeHistory || existing.changeHistory.length === 0) {
      return {
        ...existing,
        changeHistory: init.changeHistory,
      };
    }
    return existing;
  });

  const initialIds = new Set(INITIAL_OPPORTUNITIES.map((o) => o.id));
  const customStored = stored
    .filter((item) => !initialIds.has(item.id))
    .map((item) => {
      if (item.changeHistory && item.changeHistory.length > 0) return item;
      const fallbackDate =
        item.discoveredDate && item.discoveredDate !== 'Check official site'
          ? item.discoveredDate
          : getCurrentDateLabel();
      return {
        ...item,
        changeHistory: [
          {
            id: `hist-${item.id}-init`,
            date: fallbackDate,
            summary: `${fallbackDate} — Added to local directory (${item.verificationStatus})`,
          },
        ],
      };
    });

  return [...mergedInitial, ...customStored];
}

export function saveOpportunities(items: Opportunity[]): void {
  writeJson(KEYS.opportunities, items);
}

export function resetOpportunitiesToDefault(): Opportunity[] {
  writeJson(KEYS.opportunities, INITIAL_OPPORTUNITIES);
  return INITIAL_OPPORTUNITIES;
}

export function loadSavedIds(): string[] {
  return readJson<string[]>(KEYS.savedIds, []);
}

export function saveSavedIds(ids: string[]): void {
  writeJson(KEYS.savedIds, ids);
}

export function loadTracker(): TrackedApplication[] {
  const stored = readJson<TrackedApplication[]>(KEYS.tracker, []);
  return stored.map((entry) => ({
    ...entry,
    documentChecklist: entry.documentChecklist || {},
    reminderLeadTime: entry.reminderLeadTime || 'none',
    history:
      entry.history && entry.history.length > 0
        ? entry.history
        : [
            {
              id: `th-${entry.opportunityId}-init`,
              date: entry.updatedAt || getCurrentDateLabel(),
              summary: `${entry.updatedAt || getCurrentDateLabel()} — Added to tracker (${entry.status})`,
            },
          ],
  }));
}

export function saveTracker(items: TrackedApplication[]): void {
  writeJson(KEYS.tracker, items);
}

export function loadFollowedOrgs(): string[] {
  return readJson<string[]>(KEYS.followedOrgs, []);
}

export function saveFollowedOrgs(orgIds: string[]): void {
  writeJson(KEYS.followedOrgs, orgIds);
}

export function loadProfile(): StudentProfile {
  const stored = readJson<Partial<StudentProfile> | null>(KEYS.profile, null);
  if (!stored) return DEFAULT_PROFILE;

  const merged: StudentProfile = {
    ...DEFAULT_PROFILE,
    ...stored,
    nationality: stored.nationality || 'Ethiopian',
  };

  if (stored.hasSavedProfile === undefined) {
    const hasLegacyData =
      Boolean(merged.university.trim()) ||
      Boolean(merged.fieldOfStudy.trim()) ||
      merged.interests.length > 0 ||
      merged.skills.length > 0 ||
      merged.scholarshipLevels.length > 0;
    merged.hasSavedProfile = hasLegacyData;
  }

  return merged;
}

export function saveProfile(profile: StudentProfile): void {
  writeJson(KEYS.profile, profile);
}

export function clearProfileStorage(): StudentProfile {
  try {
    window.localStorage.removeItem(KEYS.profile);
  } catch {
    // Ignore
  }
  return DEFAULT_PROFILE;
}

export function loadDemoUser(): DemoUser | null {
  return readJson<DemoUser | null>(KEYS.demoUser, null);
}

export function saveDemoUser(user: DemoUser | null): void {
  if (!user) {
    try {
      window.localStorage.removeItem(KEYS.demoUser);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.demoUser, user);
}

export function loadReports(): IssueReport[] {
  return readJson<IssueReport[]>(KEYS.reports, []);
}

export function saveReports(reports: IssueReport[]): void {
  writeJson(KEYS.reports, reports);
}

export function loadCompareIds(): string[] {
  return readJson<string[]>(KEYS.compareIds, []);
}

export function saveCompareIds(ids: string[]): void {
  writeJson(KEYS.compareIds, ids.slice(0, 3));
}

export function loadActivity(): Record<string, OpportunityActivity> {
  return readJson<Record<string, OpportunityActivity>>(KEYS.activity, {});
}

export function saveActivity(activity: Record<string, OpportunityActivity>): void {
  writeJson(KEYS.activity, activity);
}

export function loadCareerCheckedSkills(): string[] {
  return readJson<string[]>(KEYS.careerSkills, []);
}

export function saveCareerCheckedSkills(skills: string[]): void {
  writeJson(KEYS.careerSkills, skills);
}

export function loadSources(): SourceRegistryItem[] {
  const stored = readJson<SourceRegistryItem[] | null>(KEYS.sources, null);
  if (!stored || !Array.isArray(stored) || stored.length !== INITIAL_SOURCE_REGISTRY.length) {
    return INITIAL_SOURCE_REGISTRY;
  }
  return stored;
}

export function saveSources(sources: SourceRegistryItem[]): void {
  writeJson(KEYS.sources, sources);
}

export function loadDiscoveryQueue(): DiscoveryCheckLog[] {
  return readJson<DiscoveryCheckLog[]>(KEYS.discoveryQueue, []);
}

export function saveDiscoveryQueue(logs: DiscoveryCheckLog[]): void {
  writeJson(KEYS.discoveryQueue, logs);
}

export function loadReviewQueue(): ReviewQueueItem[] {
  const stored = readJson<ReviewQueueItem[] | null>(KEYS.reviewQueue, null);
  if (!stored || !Array.isArray(stored) || stored.length !== INITIAL_REVIEW_QUEUE.length) {
    return INITIAL_REVIEW_QUEUE;
  }
  return stored;
}

export function saveReviewQueue(items: ReviewQueueItem[]): void {
  writeJson(KEYS.reviewQueue, items);
}

export function loadSavedSearches(): SavedSearch[] {
  return readJson<SavedSearch[]>(KEYS.savedSearches, []);
}

export function saveSavedSearches(items: SavedSearch[]): void {
  writeJson(KEYS.savedSearches, items);
}

export function loadNotifications(): LocalNotification[] {
  return readJson<LocalNotification[]>(KEYS.notifications, []);
}

export function saveNotifications(items: LocalNotification[]): void {
  writeJson(KEYS.notifications, items);
}

export function loadNotificationPrefs(): NotificationPreferences {
  const stored = readJson<Partial<NotificationPreferences> | null>(KEYS.notificationPrefs, null);
  if (!stored) return DEFAULT_NOTIFICATION_PREFERENCES;
  return {
    ...DEFAULT_NOTIFICATION_PREFERENCES,
    ...stored,
    categories:
      Array.isArray(stored.categories)
        ? stored.categories
        : DEFAULT_NOTIFICATION_PREFERENCES.categories,
    deadlineRemindersEnabled:
      typeof stored.deadlineRemindersEnabled === 'boolean'
        ? stored.deadlineRemindersEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.deadlineRemindersEnabled,
    savedSearchAlertsEnabled:
      typeof stored.savedSearchAlertsEnabled === 'boolean'
        ? stored.savedSearchAlertsEnabled
        : DEFAULT_NOTIFICATION_PREFERENCES.savedSearchAlertsEnabled,
    emailAlertsOptIn:
      typeof stored.emailAlertsOptIn === 'boolean'
        ? stored.emailAlertsOptIn
        : DEFAULT_NOTIFICATION_PREFERENCES.emailAlertsOptIn,
    pauseAll:
      typeof stored.pauseAll === 'boolean'
        ? stored.pauseAll
        : DEFAULT_NOTIFICATION_PREFERENCES.pauseAll,
  };
}

export function saveNotificationPrefs(prefs: NotificationPreferences): void {
  writeJson(KEYS.notificationPrefs, prefs);
}

export function loadDismissedAlertKeys(scope = 'local'): string[] {
  const stored = readJson<unknown>(`ic_dismissed_alerts_${scope}_v1`, []);
  return Array.isArray(stored) ? stored.filter((v): v is string => typeof v === 'string') : [];
}

export function saveDismissedAlertKeys(keys: string[], scope = 'local'): void {
  writeJson(`ic_dismissed_alerts_${scope}_v1`, keys.slice(0, 500));
}

export function loadDocumentVault(): VaultDocumentItem[] {
  return readJson<VaultDocumentItem[]>(KEYS.documentVault, []);
}

export function saveDocumentVault(items: VaultDocumentItem[]): void {
  writeJson(KEYS.documentVault, items);
}

export function loadUserDeviceNotes(userId: string): Record<string, string> {
  return readJson<Record<string, string>>(`ic_user_notes_${userId}_v1`, {});
}

export function saveUserDeviceNotes(userId: string, notesByOppId: Record<string, string>): void {
  writeJson(`ic_user_notes_${userId}_v1`, notesByOppId);
}

export function calculateProfileCompletion(profile: StudentProfile): number {
  const checks = [
    Boolean(profile.university.trim()),
    Boolean(profile.department.trim() || profile.fieldOfStudy.trim()),
    Boolean(profile.currentLevel.trim()),
    profile.interests.length > 0,
    Boolean(profile.internshipArrangement.trim()) || profile.preferredCountries.length > 0,
    Boolean(profile.nationality.trim()) &&
      (profile.scholarshipLevels.length > 0 || Boolean(profile.scholarshipField.trim())),
    profile.skills.length > 0 || profile.preferredTechnologies.length > 0,
    Boolean(profile.fundingPreference.trim()),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

