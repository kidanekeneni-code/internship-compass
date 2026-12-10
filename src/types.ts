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

export interface VerificationChecklist {
  officialUrlChecked: boolean;
  deadlineConfirmed: boolean;
  fundingVerified: boolean;
  eligibilityConfirmed: boolean;
}

export interface Opportunity {
  id: string;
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
}

export interface OrganisationToFollow {
  id: string;
  name: string;
  sector: string;
  location: string;
  fields: string[];
  note: string;
}

export interface StudentProfile {
  fullName: string;
  university: string;
  currentLevel: string;
  fieldOfStudy: string;
  graduationYear: string;
  interests: string[];
  internshipArrangement: string;
  targetOrganisations: string[];
  scholarshipLevels: string[];
  preferredRegions: string[];
  skills: string[];
}

export interface TrackedApplication {
  opportunityId: string;
  status: TrackerStatus;
  notes: string;
  updatedAt: string;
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
  name: string;
  email: string;
  university: string;
  signedInAt: string;
}

export type PageRoute =
  | 'home'
  | 'explore'
  | 'scholarships'
  | 'internships'
  | 'detail'
  | 'dashboard'
  | 'profile'
  | 'tracker'
  | 'admin'
  | 'login'
  | 'register';

export interface ExploreFilters {
  query: string;
  category: 'All' | OpportunityCategory;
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
