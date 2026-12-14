import {
  ArrowRight,
  Clock,
  Bookmark,
  Bell,
  UserCheck,
  Calendar,
  FileText,
  FolderLock,
  BookOpen,
  Settings,
  MessageSquare,
} from 'lucide-react';
import {
  DemoUser,
  Opportunity,
  OpportunityActivity,
  OrganisationToFollow,
  PageRoute,
  StudentProfile,
  TrackedApplication,
  TrackerStatus,
} from '../types';
import {
  computeDeadlineInfo,
  getCurrentDateLabel,
  ORGANISATIONS_TO_FOLLOW,
} from '../data/opportunities';
import { applyFeedFilterAndOrder } from '../utils/filtering';
import { hasActiveProfile } from '../utils/matching';
import { calculateProfileCompletion } from '../utils/storage';
import { OpportunityCard } from '../components/OpportunityCard';
import { getBackendStatus } from '../lib/backendStatus';
const backend = getBackendStatus();

interface DashboardPageProps {
  opportunities: Opportunity[];
  organisations?: OrganisationToFollow[];
  savedIds: string[];
  compareIds: string[];
  followedOrgIds: string[];
  tracker: TrackedApplication[];
  profile: StudentProfile;
  activity: Record<string, OpportunityActivity>;
  demoUser: DemoUser | null;
  unreadNotificationCount: number;
  savedSearchesCount: number;
  vaultDocumentCount: number;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

const TRACKER_STAGES: TrackerStatus[] = [
  'Saved',
  'Preparing',
  'Applied',
  'Interview',
  'Accepted',
  'Rejected',
];

export function DashboardPage({
  opportunities,
  organisations = ORGANISATIONS_TO_FOLLOW,
  savedIds,
  compareIds,
  followedOrgIds,
  tracker,
  profile,
  activity,
  demoUser,
  unreadNotificationCount,
  savedSearchesCount,
  vaultDocumentCount,
  onToggleSave,
  onToggleCompare,
  onOpenDetail,
  onNavigate,
}: DashboardPageProps) {
  const visible = opportunities.filter(
    (o) => o.adminStatus !== 'Draft' && o.adminStatus !== 'Rejected'
  );

  const displayName = demoUser?.name || profile.fullName || '';
  const profilePct = calculateProfileCompletion(profile);
  const profileActive = hasActiveProfile(profile);

  const recommended = applyFeedFilterAndOrder(
    opportunities,
    'recommended',
    profile,
    activity
  ).slice(0, 2);

  const newDiscoveries = applyFeedFilterAndOrder(
    opportunities,
    'latest_discoveries',
    profile,
    activity
  ).slice(0, 2);

  const upcomingDeadlines = visible
    .map((opp) => ({ opp, dl: computeDeadlineInfo(opp) }))
    .filter((item) => !item.dl.isClosed && !item.dl.isUnconfirmed && item.dl.daysLeft !== null)
    .sort((a, b) => (a.dl.daysLeft ?? 999) - (b.dl.daysLeft ?? 999));

  const savedOpportunities = visible.filter((o) => savedIds.includes(o.id));
  const followedOrgs = organisations.filter((org) => followedOrgIds.includes(org.id));

  const stageCounts = TRACKER_STAGES.reduce(
    (acc, stage) => {
      if (stage === 'Saved') {
        const trackedSavedIds = new Set(
          tracker.filter((t) => t.status === 'Saved').map((t) => t.opportunityId)
        );
        const combined = new Set([
          ...trackedSavedIds,
          ...savedIds.filter((id) => !tracker.some((t) => t.opportunityId === id)),
        ]);
        acc[stage] = combined.size;
      } else {
        acc[stage] = tracker.filter((t) => t.status === stage).length;
      }
      return acc;
    },
    {} as Record<TrackerStatus, number>
  );

  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
            {backend.connected ? 'Student Workspace' : 'Local Student Workspace (Demo)'}
          </p>
          <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
            {displayName ? `Welcome back, ${displayName}.` : 'Welcome back.'}
          </h1>
          <p className="mt-1.5 text-[15px] text-[#737B74]">
            {backend.connected ? 'Counts below reflect what you have saved or tracked. Signed-in data syncs to your account.' : 'Counts below reflect only what you have saved or tracked in this browser (localStorage).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
          >
            Explore Opportunities
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="min-h-[44px] px-4 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
          >
            Open Tracker
          </button>
        </div>
      </div>

      {/* Top Row: Profile Completion + Application Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
                Profile completion
              </h2>
              <span className="font-heading text-[18px] font-bold text-[#214C3A] tabular-nums">
                {profilePct}%
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full rounded-full bg-[#F7F5EF] overflow-hidden border border-[#E6E5DD]">
              <div
                className="h-full bg-[#214C3A] transition-all"
                style={{ width: `${profilePct}%` }}
              />
            </div>
            <p className="mt-3 text-[14px] text-[#737B74]">
              {profilePct === 100
                ? 'Your academic background, internship preferences, and scholarship preferences are complete.'
                : 'Add your Ethiopian university, target degree, and preferences to enable eligibility gates and match guides.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="mt-5 inline-flex items-center gap-2 min-h-[44px] text-[14px] font-heading font-semibold text-[#214C3A] hover:underline"
          >
            <UserCheck className="w-4 h-4" />
            <span>{profileActive ? 'Edit your profile' : 'Create your profile to get matches'}</span>
          </button>
        </section>

        {/* Application Progress */}
        <section className="lg:col-span-2 bg-white border border-[#E6E5DD] rounded-[14px] p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
              Application progress
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="text-[13px] font-heading font-semibold text-[#214C3A] hover:underline min-h-[36px]"
            >
              Manage tracker
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {TRACKER_STAGES.map((stage) => (
              <div
                key={stage}
                className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3.5 text-center"
              >
                <div className="font-heading text-[22px] font-extrabold text-[#252B27] tabular-nums">
                  {stageCounts[stage]}
                </div>
                <div className="mt-1 text-[12px] font-medium text-[#737B74]">{stage}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Student Tools & Alerts */}
      <section aria-labelledby="student-tools-heading" className="space-y-4">
        <div>
          <h2 id="student-tools-heading" className="font-heading text-[20px] font-bold text-[#252B27]">
            Student tools &amp; alerts
          </h2>
          <p className="mt-0.5 text-[14px] text-[#737B74]">
            Manage saved searches, deadlines, CVs, documents, and open learning resources.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              page: 'notifications' as PageRoute,
              title: 'Notifications',
              note: `${unreadNotificationCount} unread`,
              icon: Bell,
            },
            {
              page: 'saved_searches' as PageRoute,
              title: 'Saved Searches',
              note: `${savedSearchesCount} saved`,
              icon: Bookmark,
            },
            {
              page: 'notification_preferences' as PageRoute,
              title: 'Alert Preferences',
              note: 'Categories & frequency',
              icon: Settings,
            },
            {
              page: 'calendar' as PageRoute,
              title: 'Opportunity Calendar',
              note: 'Confirmed dates & open roles',
              icon: Calendar,
            },
            {
              page: 'cv_builder' as PageRoute,
              title: 'CV Builder',
              note: 'Draft & browser print',
              icon: FileText,
            },
            {
              page: 'document_vault' as PageRoute,
              title: 'Document Vault',
              note:
                demoUser?.id && backend.connected
                  ? `${vaultDocumentCount} private files & items`
                  : `${vaultDocumentCount} listed locally`,
              icon: FolderLock,
            },
            {
              page: 'learning_hub' as PageRoute,
              title: 'Learning Hub',
              note: 'Free open platforms',
              icon: BookOpen,
            },
            {
              page: 'student_experiences' as PageRoute,
              title: 'Student Experiences',
              note: 'Verified stories (coming soon)',
              icon: MessageSquare,
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.page}
                type="button"
                onClick={() => onNavigate(tool.page)}
                className="text-left bg-white border border-[#E6E5DD] hover:border-[#214C3A] rounded-[14px] p-4 min-h-[76px] flex items-center gap-3.5 transition-colors"
              >
                <div className="w-10 h-10 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="font-heading text-[14px] font-bold text-[#252B27] block truncate">
                    {tool.title}
                  </span>
                  <span className="text-[12px] text-[#737B74] block truncate">{tool.note}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upcoming Deadlines + Saved Opportunities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E6E5DD]">
            <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
              Upcoming deadlines
            </h2>
            <span className="text-[12px] text-[#737B74]">From {getCurrentDateLabel()}</span>
          </div>

          {upcomingDeadlines.length > 0 ? (
            <ul className="divide-y divide-[#E6E5DD]">
              {upcomingDeadlines.map(({ opp, dl }) => (
                <li key={opp.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(opp.id)}
                      className="text-left font-heading text-[15px] font-bold text-[#252B27] hover:text-[#214C3A]"
                    >
                      {opp.title}
                    </button>
                    <p className="mt-0.5 text-[13px] text-[#737B74]">{opp.org}</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B7791F] tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {dl.badgeText} · {opp.deadlineDisplay}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(opp.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] text-[13px] font-heading font-semibold text-[#214C3A] hover:bg-[#E6EEE7] whitespace-nowrap shrink-0"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-[14px] text-[#737B74]">
              No open confirmed deadlines in the catalogue right now.
            </p>
          )}
        </section>

        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E6E5DD]">
              <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
                Saved opportunities ({savedOpportunities.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('tracker')}
                className="text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
              >
                View in tracker
              </button>
            </div>

            {savedOpportunities.length > 0 ? (
              <ul className="divide-y divide-[#E6E5DD]">
                {savedOpportunities.map((opp) => (
                  <li key={opp.id} className="py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(opp.id)}
                        className="text-left font-heading text-[15px] font-semibold text-[#252B27] hover:text-[#214C3A] block truncate max-w-full"
                      >
                        {opp.title}
                      </button>
                      <span className="text-[13px] text-[#737B74]">{opp.deadlineDisplay}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSave(opp.id)}
                      className="min-h-[40px] px-3 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] text-[13px] font-heading font-semibold inline-flex items-center gap-1 shrink-0"
                    >
                      <Bookmark className="w-3.5 h-3.5 fill-[#214C3A]" />
                      <span>Saved</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-4 text-[14px] text-[#737B74]">
                You have not saved any opportunities yet. Tap Save on any listing while browsing.
              </p>
            )}
          </div>

          <div className="pt-2 border-t border-[#E6E5DD]">
            <div className="flex items-center justify-between gap-3 mb-2">
              <h3 className="font-heading text-[16px] font-bold text-[#252B27]">
                Followed Ethiopian employers ({followedOrgs.length})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('internships')}
                className="text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
              >
                Browse organisations
              </button>
            </div>
            {followedOrgs.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {followedOrgs.map((org) => (
                  <span
                    key={org.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#F7F5EF] border border-[#E6E5DD] text-[13px] font-medium text-[#252B27]"
                  >
                    <Bell className="w-3.5 h-3.5 text-[#214C3A]" />
                    <span>{org.name}</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-[14px] text-[#737B74]">
                No organisations followed yet. Visit Internships to follow employers like Safaricom
                Ethiopia or iCog Labs.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Recommended for You */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-[22px] font-bold text-[#252B27]">
              Recommended for you
            </h2>
            {!profileActive && (
              <p className="text-[14px] text-[#737B74] mt-0.5">
                Create your profile to get matches.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1 text-[14px] font-heading font-semibold text-[#214C3A] hover:underline"
          >
            <span>Explore all</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {recommended.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              profile={profile}
              isSaved={savedIds.includes(opp.id)}
              isCompared={compareIds.includes(opp.id)}
              compareDisabled={compareIds.length >= 3}
              onToggleSave={onToggleSave}
              onToggleCompare={onToggleCompare}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      </section>

      {/* New Discoveries */}
      <section className="space-y-4">
        <h2 className="font-heading text-[22px] font-bold text-[#252B27]">New discoveries</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {newDiscoveries.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              profile={profile}
              isSaved={savedIds.includes(opp.id)}
              isCompared={compareIds.includes(opp.id)}
              compareDisabled={compareIds.length >= 3}
              onToggleSave={onToggleSave}
              onToggleCompare={onToggleCompare}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
