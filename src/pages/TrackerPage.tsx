import { useState } from 'react';
import {
  Clock,
  ExternalLink,
  Trash2,
  Bell,
  CheckSquare,
  Square,
  History,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  Opportunity,
  OrganisationToFollow,
  PageRoute,
  ReminderLeadTime,
  TrackedApplication,
  TrackerStatus,
} from '../types';
import {
  computeDeadlineInfo,
  getCurrentDateLabel,
  ORGANISATIONS_TO_FOLLOW,
} from '../data/opportunities';
import { STANDARD_APPLICATION_DOCUMENTS } from '../utils/storage';

interface TrackerPageProps {
  opportunities: Opportunity[];
  organisations?: OrganisationToFollow[];
  savedIds: string[];
  followedOrgIds: string[];
  tracker: TrackedApplication[];
  onSetTrackerStatus: (opportunityId: string, status: TrackerStatus) => void;
  onUpdateTrackerNotes: (opportunityId: string, notes: string) => void;
  onToggleTrackedDocument: (opportunityId: string, docName: string) => void;
  onSetReminderLeadTime: (opportunityId: string, leadTime: ReminderLeadTime) => void;
  onRemoveFromTracker: (opportunityId: string) => void;
  onToggleFollowOrg: (orgId: string) => void;
  onOpenDetail: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

const TRACKER_STATUSES: TrackerStatus[] = [
  'Saved',
  'Preparing',
  'Applied',
  'Interview',
  'Accepted',
  'Rejected',
];

const REMINDER_OPTIONS: { value: ReminderLeadTime; label: string }[] = [
  { value: 'none', label: 'No reminder' },
  { value: '7d', label: '7 days before the deadline' },
  { value: '3d', label: '3 days before the deadline' },
  { value: '1d', label: '1 day before the deadline' },
];

export function TrackerPage({
  opportunities,
  organisations = ORGANISATIONS_TO_FOLLOW,
  savedIds,
  followedOrgIds,
  tracker,
  onSetTrackerStatus,
  onUpdateTrackerNotes,
  onToggleTrackedDocument,
  onSetReminderLeadTime,
  onRemoveFromTracker,
  onToggleFollowOrg,
  onOpenDetail,
  onNavigate,
}: TrackerPageProps) {
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});

  // Combine saved IDs + explicitly tracked items so saving immediately places an item in the tracker
  const trackedIds = Array.from(
    new Set([...tracker.map((t) => t.opportunityId), ...savedIds])
  );

  const trackedEntries = trackedIds
    .map((id) => {
      const opp = opportunities.find((o) => o.id === id);
      if (!opp) return null;
      const entry = tracker.find((t) => t.opportunityId === id);
      return {
        opp,
        status: entry?.status || ('Saved' as TrackerStatus),
        notes: entry?.notes || '',
        updatedAt: entry?.updatedAt || getCurrentDateLabel(),
        documentChecklist: entry?.documentChecklist || {},
        reminderLeadTime: entry?.reminderLeadTime || ('none' as ReminderLeadTime),
        history: entry?.history || [
          {
            id: `th-${id}-init`,
            date: entry?.updatedAt || getCurrentDateLabel(),
            summary: `${entry?.updatedAt || getCurrentDateLabel()} — Added to tracker (${entry?.status || 'Saved'})`,
          },
        ],
        deadline: computeDeadlineInfo(opp),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const untrackedAvailable = opportunities.filter(
    (o) =>
      o.adminStatus !== 'Draft' &&
      o.adminStatus !== 'Rejected' &&
      !trackedIds.includes(o.id)
  );

  const followedOrgs = organisations.filter((o) => followedOrgIds.includes(o.id));

  const toggleHistory = (oppId: string) => {
    setExpandedHistory((prev) => ({ ...prev, [oppId]: !prev[oppId] }));
  };

  return (
    <div className="pt-6 sm:pt-8 pb-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
            Application tracker
          </h1>
          <p className="mt-1.5 text-[15px] text-[#737B74]">
            Track saved opportunities, tick off required documents, set local deadline reminders,
            and review your status history. Stored locally in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold whitespace-nowrap self-start"
        >
          Find more opportunities
        </button>
      </div>

      {/* Quick add dropdown */}
      {untrackedAvailable.length > 0 && (
        <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label htmlFor="quick-track-select" className="text-[14px] font-medium text-[#252B27]">
            Add an opportunity directly to your tracker:
          </label>
          <select
            id="quick-track-select"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onSetTrackerStatus(e.target.value, 'Saved');
                e.target.value = '';
              }
            }}
            className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[14px] text-[#252B27] max-w-full sm:max-w-[380px]"
          >
            <option value="" disabled>
              Select an opportunity to track...
            </option>
            {untrackedAvailable.map((opp) => (
              <option key={opp.id} value={opp.id}>
                {opp.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tracked Applications List */}
      {trackedEntries.length > 0 ? (
        <div className="space-y-5">
          {trackedEntries.map(
            ({
              opp,
              status,
              notes,
              documentChecklist,
              reminderLeadTime,
              history,
              deadline,
            }) => {
              const reminderColor =
                deadline.tone === 'danger'
                  ? 'text-[#C44D4D]'
                  : deadline.tone === 'warning'
                    ? 'text-[#B7791F]'
                    : deadline.tone === 'success'
                      ? 'text-[#287A52]'
                      : 'text-[#737B74]';

              const readyDocsCount = STANDARD_APPLICATION_DOCUMENTS.filter((doc) =>
                Boolean(documentChecklist[doc])
              ).length;

              const historyOpen = Boolean(expandedHistory[opp.id]);

              return (
                <article
                  key={opp.id}
                  className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#737B74]">
                        {opp.org} · {opp.category}
                      </p>
                      <h2 className="mt-1 font-heading text-[19px] font-bold text-[#252B27]">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(opp.id)}
                          className="text-left hover:text-[#214C3A]"
                        >
                          {opp.title}
                        </button>
                      </h2>

                      <div
                        className={`mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium tabular-nums ${reminderColor}`}
                      >
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>
                          Deadline: {deadline.badgeText} ({opp.deadlineDisplay})
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <label htmlFor={`status-${opp.id}`} className="sr-only">
                        Application status for {opp.title}
                      </label>
                      <select
                        id={`status-${opp.id}`}
                        value={status}
                        onChange={(e) =>
                          onSetTrackerStatus(opp.id, e.target.value as TrackerStatus)
                        }
                        className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#E6EEE7] text-[#214C3A] font-heading text-[14px] font-semibold"
                      >
                        {TRACKER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <a
                        href={opp.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
                      >
                        <span>Official site</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      <button
                        type="button"
                        onClick={() => onRemoveFromTracker(opp.id)}
                        aria-label={`Remove ${opp.title} from tracker`}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#C44D4D] hover:bg-[#F6E9E2]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Phase 10(c): Deadline Reminder Selector */}
                  <div className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#252B27]">
                      <Bell className="w-4 h-4 text-[#214C3A] shrink-0" />
                      <span>
                        {opp.deadlineIso
                          ? 'Remind me 7 days / 3 days / 1 day before the deadline'
                          : 'No confirmed deadline — reminder cannot be set'}
                      </span>
                    </div>

                    {opp.deadlineIso ? (
                      <div className="flex items-center gap-2">
                        <label htmlFor={`reminder-${opp.id}`} className="sr-only">
                          Deadline reminder lead time for {opp.title}
                        </label>
                        <select
                          id={`reminder-${opp.id}`}
                          value={reminderLeadTime}
                          disabled={deadline.isClosed}
                          onChange={(e) =>
                            onSetReminderLeadTime(opp.id, e.target.value as ReminderLeadTime)
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-white text-[13px] font-medium text-[#252B27] disabled:opacity-60"
                        >
                          {REMINDER_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {deadline.isClosed ? 'Deadline passed (Closed)' : opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <span className="text-[12px] font-heading font-semibold text-[#737B74]">
                        {opp.verificationStatus === 'Verification pending'
                          ? 'Verification pending'
                          : 'Deadline not listed'}
                      </span>
                    )}
                  </div>

                  {/* Phase 10(b): 7-Document Preparation Checklist */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-heading font-bold text-[#252B27]">
                        Required documents checklist
                      </span>
                      <span className="text-[13px] font-heading font-bold text-[#214C3A] tabular-nums">
                        {readyDocsCount}/{STANDARD_APPLICATION_DOCUMENTS.length} documents ready
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {STANDARD_APPLICATION_DOCUMENTS.map((docName) => {
                        const checked = Boolean(documentChecklist[docName]);
                        return (
                          <button
                            key={docName}
                            type="button"
                            aria-pressed={checked}
                            onClick={() => onToggleTrackedDocument(opp.id, docName)}
                            className={`text-left min-h-[42px] px-3 py-2 rounded-[10px] border flex items-center gap-2 transition-colors ${
                              checked
                                ? 'bg-[#E6EEE7] border-[#214C3A]/30 text-[#214C3A]'
                                : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27] hover:bg-white'
                            }`}
                          >
                            {checked ? (
                              <CheckSquare className="w-4 h-4 shrink-0 text-[#214C3A]" />
                            ) : (
                              <Square className="w-4 h-4 shrink-0 text-[#737B74]" />
                            )}
                            <span className="text-[13px] font-medium">{docName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label
                      htmlFor={`notes-${opp.id}`}
                      className="block text-[13px] font-medium text-[#737B74] mb-1"
                    >
                      Personal preparation notes
                    </label>
                    <textarea
                      id={`notes-${opp.id}`}
                      rows={2}
                      value={notes}
                      onChange={(e) => onUpdateTrackerNotes(opp.id, e.target.value)}
                      placeholder="e.g. Request transcript from registrar, draft statement of purpose..."
                      className="w-full px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px] text-[#252B27]"
                    />
                  </div>

                  {/* Phase 10(d): Application History */}
                  <div className="pt-3 border-t border-[#E6E5DD]">
                    <button
                      type="button"
                      onClick={() => toggleHistory(opp.id)}
                      aria-expanded={historyOpen}
                      className="inline-flex items-center gap-2 min-h-[38px] text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
                    >
                      <History className="w-4 h-4" />
                      <span>Application history ({history.length})</span>
                      {historyOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {historyOpen && (
                      <ul className="mt-2.5 space-y-1.5 bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3.5 text-[13px] text-[#252B27]">
                        {history.map((item) => (
                          <li key={item.id} className="leading-relaxed">
                            {item.summary}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              );
            }
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-8 text-center">
          <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
            No opportunities tracked yet
          </h2>
          <p className="mt-2 text-[14px] text-[#737B74] max-w-[460px] mx-auto">
            Save a scholarship while browsing or choose one above to track deadlines and
            application steps.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('scholarships')}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] text-white font-heading text-[14px] font-semibold"
          >
            Browse Scholarships
          </button>
        </div>
      )}

      {/* Followed Organisations */}
      <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
            Followed Ethiopian organisations ({followedOrgs.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('internships')}
            className="text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
          >
            View all {organisations.length} organisations
          </button>
        </div>

        {followedOrgs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {followedOrgs.map((org) => (
              <div
                key={org.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-[10px] bg-[#F7F5EF] border border-[#E6E5DD]"
              >
                <div className="min-w-0">
                  <p className="font-heading text-[14px] font-bold text-[#252B27] truncate">
                    {org.name}
                  </p>
                  <p className="text-[12px] text-[#737B74]">Watching for verified internships</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFollowOrg(org.id)}
                  className="min-h-[38px] px-3 rounded-[10px] bg-white border border-[#E6E5DD] text-[12px] font-heading font-semibold text-[#214C3A] inline-flex items-center gap-1 shrink-0"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Following</span>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[14px] text-[#737B74]">
            Follow Ethiopian employers on the Internships page to track when verified internships
            open.
          </p>
        )}
      </section>
    </div>
  );
}
