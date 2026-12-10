import {
  DemoUser,
  IssueReport,
  Opportunity,
  OpportunityActivity,
  StudentProfile,
  TrackedApplication,
} from '../types';
import { INITIAL_OPPORTUNITIES } from '../data/opportunities';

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
} as const;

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
  return stored;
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
  return readJson<TrackedApplication[]>(KEYS.tracker, []);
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

  // Backwards compatibility if user already had Phase 1 profile saved before hasSavedProfile existed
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
