export type OpportunityCategory =
  | 'Internships'
  | 'Scholarships'
  | 'Jobs'
  | 'Research'
  | 'Training'
  | 'Competitions';

export type Arrangement = 'On-site' | 'Hybrid' | 'Remote' | 'Check official site';

export type VerificationStatus = 'Verified' | 'Verification pending';

export type AdminStatus =
  | 'Draft'
  | 'Verification pending'
  | 'Verified'
  | 'Published'
  | 'Updated'
  | 'Expired'
  | 'Closed'
  | 'Rejected';

export type AvailabilityStatus = 'Open' | 'Closing soon' | 'Closed' | 'Check official site';

export type TrackerStatus =
  | 'Saved'
  | 'Preparing'
  | 'Applied'
  | 'Interview'
  | 'Accepted'
  | 'Rejected';

export type StudyLevel = 'Undergraduate' | "Master's" | 'PhD' | 'Check official site';

export type FundingType = 'Fully funded' | 'Check official site';

export type ExperienceRequirement =
  | 'Academic merit'
  | '2+ years work experience'
  | 'Check official site';

export type FeedTab =
  | 'all'
  | 'recommended'
  | 'latest_discoveries'
  | 'recently_published'
  | 'hot_trending'
  | 'closing_soon'
  | 'fully_funded'
  | 'closed_historical';

export interface VerificationChecklist {
  officialUrlChecked: boolean;
  deadlineConfirmed: boolean;
  fundingVerified: boolean;
  eligibilityConfirmed: boolean;
}

export interface ChangeHistoryEntry {
  id: string;
  date: string;
  summary: string;
}

export interface Opportunity {
  id: string;
  dbId?: string;
  title: string;
  category: OpportunityCategory;
  org: string;
  description: string;
  country: string;
  location: string;
  arrangement: Arrangement;
  eligibleNationalities: string;
  fields: string[];
  level: string;
  studyLevels: StudyLevel[];
  skills: string[];
  funding: string;
  fundingType: FundingType;
  experienceRequirement: ExperienceRequirement;
  duration: string;
  deadlineIso: string | null;
  deadlineDisplay: string;
  officialUrl: string;
  sourceUrl: string;
  publishedDate: string;
  discoveredDate: string;
  lastVerifiedDate: string;
  verificationStatus: VerificationStatus;
  availabilityStatus: AvailabilityStatus;
  adminStatus: AdminStatus;
  eligibilitySummary: string[];
  requiredDocuments: string[];
  applicationSteps: string[];
  verificationChecklist?: VerificationChecklist;
  changeHistory?: ChangeHistoryEntry[];
}

export type SourceType = 'Scholarship funder' | 'University' | 'Employer';
export type SourceReliability = 'A' | 'B' | 'C' | 'D';
export type SourceHealthStatus = 'Healthy' | 'Needs attention' | 'Not checked yet' | 'Inactive';

export interface SourceRegistryItem {
  id: string;
  dbId?: string;
  name: string;
  organisation: string;
  type: SourceType;
  country: string;
  reliability: SourceReliability;
  officialUrlDisplay: string;
  officialHref: string | null;
  monitoringFrequencyTarget: string;
  lastChecked: string;
  lastChange: string;
  healthStatus: SourceHealthStatus;
  isActive?: boolean;
  relatedOpportunityIds: string[];
}

export type DiscoveryCheckResult = 'No change' | 'Change found — sent to review';

export interface DiscoveryCheckLog {
  id: string;
  sourceId: string;
  sourceName: string;
  checkedAt: string;
  result: DiscoveryCheckResult;
}

export type ExtractionConfidence = 'High' | 'Medium' | 'Low';
export type ReviewItemStatus =
  | 'Ready for review'
  | 'Approved — manual entry required'
  | 'Approved'
  | 'Rejected'
  | 'Published'
  | 'In admin review'
  | 'Verification pending';

export interface ExtractionField {
  key:
    | 'type'
    | 'title'
    | 'organisation'
    | 'deadline'
    | 'eligibility'
    | 'funding'
    | 'skills'
    | 'officialUrl';
  label: string;
  value: string;
  evidence: string;
  confidence: ExtractionConfidence;
  critical: boolean;
}

export interface ReviewQueueItem {
  id: string;
  dbId?: string;
  sourceDbId?: string;
  dbStatus?: 'ready_for_review' | 'approved' | 'rejected';
  opportunityId: string;
  title: string;
  sourceName: string;
  discoveredDate: string;
  status: ReviewItemStatus;
  reviewNote?: string;
  fields: ExtractionField[];
}

export type OrganisationSector =
  | 'Banking'
  | 'Fintech'
  | 'Technology'
  | 'International/NGO'
  | 'Manufacturing'
  | 'Telecom'
  | 'Aviation'
  | 'Development';

export interface OrganisationToFollow {
  id: string;
  dbId?: string;
  name: string;
  sector: OrganisationSector;
  descriptor?: string;
  location: string;
  fields: string[];
  officialUrl: string | null;
  note: string;
}

export interface StudentProfile {
  hasSavedProfile: boolean;
  fullName: string;
  // Academic & Internship Preferences
  university: string;
  department: string;
  academicYear: string;
  currentLevel: string;
  fieldOfStudy: string;
  specialisation: string;
  graduationYear: string;
  interests: string[];
  skills: string[];
  preferredCountries: string[];
  internshipArrangement: string;
  paidPreference: 'paid' | 'unpaid' | 'either' | '';
  organisationTypes: string[];
  internshipDuration: string;
  commitmentType: 'full-time' | 'part-time' | 'either' | '';
  experienceTier: 'beginner-friendly' | 'advanced' | 'either' | '';
  preferredTechnologies: string[];
  targetOrganisations: string[];
  // Scholarship Preferences
  nationality: string;
  scholarshipLevels: string[];
  scholarshipField: string;
  scholarshipSpecialisation: string;
  preferredRegions: string[];
  preferredDestinations: string;
  fundingPreference: 'fully_funded' | 'partially_funded' | 'tuition_waiver' | 'any' | '';
  studyEnvironment: string;
  gpa: string;
  languageQualifications: string;
  willingToRelocate: 'yes' | 'no' | 'depends' | '';
  scholarshipDuration: string;
  applicationFeePreference: 'no_fee_only' | 'any' | '';
}

export type ReminderLeadTime = '7d' | '3d' | '1d' | 'none';

export interface TrackerHistoryEntry {
  id: string;
  date: string;
  summary: string;
}

export interface TrackedApplication {
  opportunityId: string;
  status: TrackerStatus;
  notes: string;
  updatedAt: string;
  documentChecklist?: Record<string, boolean>;
  reminderLeadTime?: ReminderLeadTime;
  history?: TrackerHistoryEntry[];
}

export type VaultDocumentStatus = 'Ready' | 'In progress' | 'Not started';

export interface VaultDocumentItem {
  id: string;
  dbId?: string;
  name: string;
  status: VaultDocumentStatus;
  updatedAt: string;
  storagePath?: string;
  fileSize?: number;
  mimeType?: string;
}

export interface SavedSearch {
  id: string;
  dbId?: string;
  name: string;
  filters: ExploreFilters;
  createdAt: string;
}

export type NotificationFrequency = 'Immediately' | 'Daily' | 'Weekly';

export interface NotificationPreferences {
  categories: OpportunityCategory[];
  frequency: NotificationFrequency;
  deadlineRemindersEnabled: boolean;
  savedSearchAlertsEnabled: boolean;
  emailAlertsOptIn: boolean;
  pauseAll: boolean;
}

export interface LocalNotification {
  id: string;
  dbId?: string;
  dedupeKey?: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  type: 'saved_search' | 'deadline_reminder';
  opportunityId?: string;
  dbOpportunityId?: string;
  savedSearchId?: string;
  dbSavedSearchId?: string;
  emailedAt?: string | null;
}

export interface IssueReport {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  reason: string;
  details: string;
  createdAt: string;
}

export interface DemoUser {
  id?: string;
  name: string;
  email: string;
  university: string;
  signedInAt: string;
}

export type UserRole = 'student' | 'admin';

export interface DataSourceInfo {
  source: 'supabase' | 'local';
  orgCount: number;
  oppCount: number;
  fallbackReason?: string;
}

export interface OpportunityActivity {
  views: number;
  saves: number;
  lastActivityAt: number;
}

export type PageRoute =
  | 'home'
  | 'explore'
  | 'scholarships'
  | 'internships'
  | 'detail'
  | 'compare'
  | 'careers'
  | 'career_detail'
  | 'learning_hub'
  | 'dashboard'
  | 'profile'
  | 'tracker'
  | 'notifications'
  | 'saved_searches'
  | 'notification_preferences'
  | 'cv_builder'
  | 'calendar'
  | 'document_vault'
  | 'student_experiences'
  | 'admin'
  | 'admin_sources'
  | 'admin_review'
  | 'login'
  | 'register';

export interface ExploreFilters {
  query: string;
  category: 'All' | OpportunityCategory;
  feed: FeedTab;
  location: string;
  arrangement: string;
  funding: string;
  experience: string;
  level: string;
  field: string;
  deadline: string;
  verification: string;
  sortBy: 'best_match' | 'latest_published' | 'recently_discovered' | 'deadline_soonest';
}
