import { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink,
  Flag,
  Scale,
  HelpCircle,
  XCircle,
  CheckSquare,
  Square,
  Languages,
} from 'lucide-react';
import {
  Opportunity,
  PageRoute,
  StudentProfile,
  TrackedApplication,
  TrackerStatus,
} from '../types';
import { computeDeadlineInfo, getCurrentDateLabel } from '../data/opportunities';
import {
  evaluateEligibilityChecklist,
  evaluateOpportunityMatch,
} from '../utils/matching';
import { STANDARD_APPLICATION_DOCUMENTS } from '../utils/storage';
import { OpportunityCard } from '../components/OpportunityCard';

interface OpportunityDetailPageProps {
  opportunity: Opportunity;
  allOpportunities: Opportunity[];
  profile: StudentProfile;
  isSaved: boolean;
  isCompared: boolean;
  compareDisabled: boolean;
  compareIds: string[];
  hasCompareBar?: boolean;
  trackerStatus?: TrackerStatus;
  trackedEntry?: TrackedApplication;
  savedIds: string[];
  onBack: () => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSetTrackerStatus: (id: string, status: TrackerStatus) => void;
  onToggleTrackedDocument: (id: string, docName: string) => void;
  onOpenDetail: (id: string) => void;
  onReportIssue: (id: string) => void;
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

export function OpportunityDetailPage({
  opportunity,
  allOpportunities,
  profile,
  isSaved,
  isCompared,
  compareDisabled,
  compareIds,
  hasCompareBar = false,
  trackerStatus,
  trackedEntry,
  savedIds,
  onBack,
  onToggleSave,
  onToggleCompare,
  onSetTrackerStatus,
  onToggleTrackedDocument,
  onOpenDetail,
  onReportIssue,
  onNavigate,
}: OpportunityDetailPageProps) {
  const [simpleEnglish, setSimpleEnglish] = useState(false);

  const deadline = computeDeadlineInfo(opportunity);
  const match = evaluateOpportunityMatch(opportunity, profile);
  const eligibilityChecklist = evaluateEligibilityChecklist(opportunity, profile);

  const docChecklist = trackedEntry?.documentChecklist || {};
  const docsReadyCount = STANDARD_APPLICATION_DOCUMENTS.filter(
    (doc) => Boolean(docChecklist[doc])
  ).length;

  const related = allOpportunities
    .filter(
      (o) =>
        o.id !== opportunity.id &&
        o.adminStatus !== 'Draft' &&
        o.adminStatus !== 'Rejected' &&
        (o.category === opportunity.category ||
          o.fields.some((f) => opportunity.fields.includes(f)))
    )
    .slice(0, 2);

  const deadlinePanelStyles =
    deadline.tone === 'danger'
      ? 'bg-[#F6E9E2] border-[#C44D4D]/35 text-[#252B27]'
      : deadline.tone === 'warning'
        ? 'bg-[#F6E9E2] border-[#B7791F]/35 text-[#252B27]'
        : deadline.tone === 'success'
          ? 'bg-[#E6EEE7] border-[#287A52]/30 text-[#252B27]'
          : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27]';

  const eligibilityStyle =
    match.eligibilityStatus === 'Eligible'
      ? 'text-[#287A52]'
      : match.eligibilityStatus === 'Not eligible'
        ? 'text-[#C44D4D]'
        : match.eligibilityStatus === 'Needs confirmation'
          ? 'text-[#B7791F]'
          : 'text-[#47749A]';

  const EligibilityIcon =
    match.eligibilityStatus === 'Eligible'
      ? CheckCircle2
      : match.eligibilityStatus === 'Not eligible'
        ? XCircle
        : match.eligibilityStatus === 'Needs confirmation'
          ? AlertCircle
          : HelpCircle;

  const applyButtonLabel = deadline.isClosed
    ? 'View Official Website (Closed)'
    : 'Apply on Official Website';

  const statusPillStyle = (status: string) => {
    if (status === 'Eligible') return 'bg-[#E6EEE7] text-[#287A52] border-[#287A52]/25';
    if (status === 'Not eligible') return 'bg-[#F6E9E2] text-[#C44D4D] border-[#C44D4D]/30';
    if (status === 'Needs confirmation') return 'bg-[#F6E9E2] text-[#B7791F] border-[#B7791F]/30';
    return 'bg-[#F7F5EF] text-[#47749A] border-[#E6E5DD]';
  };

  return (
    <div
      className={`pt-6 sm:pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom,0px))] ${
        hasCompareBar ? 'lg:pb-28' : 'lg:pb-12'
      }`}
    >
      {/* Back navigation */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 -ml-3 rounded-[10px] text-[14px] font-heading font-semibold text-[#214C3A] hover:bg-[#E6EEE7] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to opportunities</span>
        </button>

        <button
          type="button"
          aria-pressed={simpleEnglish}
          onClick={() => setSimpleEnglish((prev) => !prev)}
          className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-[10px] border font-heading text-[13px] font-semibold transition-colors ${
            simpleEnglish
              ? 'bg-[#214C3A] border-[#214C3A] text-white'
              : 'bg-white border-[#E6E5DD] text-[#252B27] hover:bg-[#E6EEE7]'
          }`}
        >
          <Languages className="w-4 h-4" />
          <span>Simple English</span>
        </button>
      </div>

      {/* Main layout: Reading width article + Action Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 items-start">
        {/* Reading Column (constrained max-w-[760px]) */}
        <article className="max-w-[760px] space-y-8 min-w-0">
          {/* Header block */}
          <header className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#737B74]">
              <span className="font-semibold text-[#214C3A]">{opportunity.category}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.level}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.location}</span>
              <span aria-hidden="true">·</span>
              <span>{opportunity.arrangement}</span>
            </div>

            <p className="mt-3 text-[15px] font-medium text-[#737B74]">{opportunity.org}</p>
            <h1 className="mt-1 font-heading text-[26px] sm:text-[32px] font-extrabold leading-tight text-[#252B27]">
              {opportunity.title}
            </h1>

            <div className="mt-4 pt-4 border-t border-[#E6E5DD] flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  opportunity.verificationStatus === 'Verified'
                    ? 'text-[#287A52]'
                    : 'text-[#B7791F]'
                }`}
              >
                {opportunity.verificationStatus === 'Verified' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertCircle className="w-4 h-4" />
                )}
                <span>{opportunity.verificationStatus}</span>
              </span>

              <span className="text-[#737B74]">
                Published:{' '}
                <strong className="font-medium text-[#252B27]">{opportunity.publishedDate}</strong>
              </span>
              <span className="text-[#737B74]">
                Discovered:{' '}
                <strong className="font-medium text-[#252B27]">{opportunity.discoveredDate}</strong>
              </span>
              <span className="text-[#737B74]">
                Last verified:{' '}
                <strong className="font-medium text-[#252B27]">
                  {opportunity.lastVerifiedDate}
                </strong>
              </span>
            </div>

            {/* Save, Compare & Tracker bar */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onToggleSave(opportunity.id)}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[10px] border font-heading text-[14px] font-semibold transition-colors ${
                  isSaved
                    ? 'bg-[#E6EEE7] border-[#214C3A]/30 text-[#214C3A]'
                    : 'bg-white border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#214C3A]' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save Opportunity'}</span>
              </button>

              {opportunity.category === 'Scholarships' && (
                <button
                  type="button"
                  onClick={() => onToggleCompare(opportunity.id)}
                  disabled={!isCompared && compareDisabled}
                  className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[10px] border font-heading text-[14px] font-semibold transition-colors ${
                    isCompared
                      ? 'bg-[#214C3A] border-[#214C3A] text-white'
                      : compareDisabled
                        ? 'bg-[#F7F5EF] border-[#E6E5DD] text-[#737B74] opacity-60 cursor-not-allowed'
                        : 'bg-white border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF]'
                  }`}
                >
                  <Scale className="w-4 h-4" />
                  <span>{isCompared ? 'In Compare' : 'Compare'}</span>
                </button>
              )}

              <div className="flex items-center gap-2">
                <label htmlFor="detail-tracker-status" className="text-[13px] text-[#737B74]">
                  Tracker:
                </label>
                <select
                  id="detail-tracker-status"
                  value={trackerStatus || ''}
                  onChange={(e) => {
                    if (e.target.value) {
                      onSetTrackerStatus(opportunity.id, e.target.value as TrackerStatus);
                    }
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[14px] font-medium text-[#252B27]"
                >
                  <option value="" disabled>
                    Add to tracker...
                  </option>
                  {TRACKER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </header>

          {/* Simple English Summary (Phase 13e) */}
          {simpleEnglish && (
            <section
              aria-labelledby="simple-english-heading"
              className="bg-[#E6EEE7] border border-[#214C3A]/25 rounded-[14px] p-6 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="simple-english-heading"
                  className="font-heading text-[18px] font-bold text-[#214C3A]"
                >
                  Simple English summary
                </h2>
                <span className="text-[12px] font-heading font-semibold text-[#214C3A]">
                  Plain-language guide
                </span>
              </div>

              <ul className="space-y-2 text-[14px] text-[#252B27] leading-relaxed">
                <li>
                  <strong className="font-semibold">What it is:</strong> A{' '}
                  {opportunity.level.toLowerCase()} programme in {opportunity.location} offered by{' '}
                  {opportunity.org}.
                </li>
                <li>
                  <strong className="font-semibold">Who can apply:</strong>{' '}
                  {opportunity.eligibleNationalities}.
                </li>
                <li>
                  <strong className="font-semibold">Money and support:</strong>{' '}
                  {opportunity.funding}.
                </li>
                <li>
                  <strong className="font-semibold">When to apply:</strong>{' '}
                  {deadline.isClosed
                    ? `This deadline has already closed (${opportunity.deadlineDisplay}). Keep this page only to prepare for a future round.`
                    : deadline.isUnconfirmed
                      ? `${opportunity.deadlineDisplay}. Check the official website to see if applications are open now.`
                      : opportunity.deadlineIso
                        ? `Open now. Apply before ${opportunity.deadlineDisplay}.`
                        : `Open now (${opportunity.deadlineDisplay}).`}
                </li>
                <li>
                  <strong className="font-semibold">Where to apply:</strong> Only on the official
                  website ({opportunity.officialUrl}).
                </li>
              </ul>

              <p className="pt-2 border-t border-[#214C3A]/15 text-[13px] font-medium text-[#252B27]">
                Amharic and Afaan Oromoo summaries are coming later. Always check the official
                English text before you apply.
              </p>
            </section>
          )}

          {/* Personal Eligibility Gate & Match Guide */}
          <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className={`inline-flex items-center gap-2 font-heading text-[18px] font-bold ${eligibilityStyle}`}>
                <EligibilityIcon className="w-5 h-5 shrink-0" />
                <span>Eligibility status: {match.eligibilityStatus}</span>
              </div>

              {match.hasProfile && match.score !== null && (
                <div className="text-right">
                  <span className="font-heading text-[18px] font-extrabold text-[#214C3A] tabular-nums">
                    Match guide: {match.score}%
                  </span>
                </div>
              )}
            </div>

            {match.hasProfile ? (
              <>
                <p className="text-[15px] text-[#252B27]">{match.eligibilityReason}</p>
                <p className="text-[14px] text-[#737B74]">
                  {match.explanation}{' '}
                  <strong className="font-medium text-[#252B27]">{match.disclaimer}</strong>
                </p>

                {match.breakdown && (
                  <div className="pt-3 border-t border-[#E6E5DD] grid grid-cols-2 sm:grid-cols-3 gap-3 text-[13px] tabular-nums">
                    <div>
                      <span className="text-[#737B74]">Academic field (25%): </span>
                      <strong className="text-[#252B27]">{match.breakdown.academicField}/25</strong>
                    </div>
                    <div>
                      <span className="text-[#737B74]">Interests (20%): </span>
                      <strong className="text-[#252B27]">{match.breakdown.interests}/20</strong>
                    </div>
                    <div>
                      <span className="text-[#737B74]">Location (15%): </span>
                      <strong className="text-[#252B27]">
                        {match.breakdown.locationEnvironment}/15
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#737B74]">Skills (15%): </span>
                      <strong className="text-[#252B27]">{match.breakdown.skills}/15</strong>
                    </div>
                    <div>
                      <span className="text-[#737B74]">Funding/prefs (15%): </span>
                      <strong className="text-[#252B27]">
                        {match.breakdown.fundingPreferences}/15
                      </strong>
                    </div>
                    <div>
                      <span className="text-[#737B74]">Freshness (10%): </span>
                      <strong className="text-[#252B27]">{match.breakdown.freshness}/10</strong>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-4">
                <div>
                  <p className="font-heading text-[15px] font-bold text-[#252B27]">
                    Create your profile to get matches
                  </p>
                  <p className="text-[13px] text-[#737B74] mt-0.5">
                    Add your university, nationality, study level, and skills to evaluate eligibility
                    and get a match guide.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] text-white font-heading text-[13px] font-semibold whitespace-nowrap shrink-0"
                >
                  Create Your Profile
                </button>
              </div>
            )}
          </section>

          {/* Overview */}
          <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 sm:p-7 space-y-4">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">Overview</h2>
            <p className="text-[15px] leading-relaxed text-[#252B27]">{opportunity.description}</p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E6E5DD] text-[14px]">
              <div>
                <dt className="text-[#737B74]">Country &amp; Location</dt>
                <dd className="mt-0.5 font-medium text-[#252B27]">{opportunity.location}</dd>
              </div>
              <div>
                <dt className="text-[#737B74]">Duration</dt>
                <dd className="mt-0.5 font-medium text-[#252B27]">{opportunity.duration}</dd>
              </div>
              <div>
                <dt className="text-[#737B74]">Fields</dt>
                <dd className="mt-0.5 font-medium text-[#252B27]">
                  {opportunity.fields.join(', ')}
                </dd>
              </div>
              <div>
                <dt className="text-[#737B74]">Relevant Skills</dt>
                <dd className="mt-0.5 font-medium text-[#252B27]">
                  {opportunity.skills.length > 0
                    ? opportunity.skills.join(', ')
                    : 'Check official site'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Eligibility & Funding */}
          <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
                Eligibility summary
              </h2>
              <p className="mt-2 text-[14px] font-medium text-[#214C3A]">
                Eligible nationalities: {opportunity.eligibleNationalities}
              </p>
              <ul className="mt-3 space-y-2 list-disc pl-5 text-[15px] text-[#252B27]">
                {opportunity.eligibilitySummary.map((item) => (
                  <li key={item} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>

              {/* Phase 10(a): Individual Eligibility Checklist */}
              <div className="mt-6 pt-5 border-t border-[#E6E5DD] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-heading text-[16px] font-bold text-[#252B27]">
                    Individual eligibility checklist
                  </h3>
                  {!match.hasProfile && (
                    <button
                      type="button"
                      onClick={() => onNavigate('profile')}
                      className="text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
                    >
                      Set up Profile to check each item
                    </button>
                  )}
                </div>

                <ul className="space-y-2.5">
                  {eligibilityChecklist.map((req) => (
                    <li
                      key={req.id}
                      className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[#252B27]">
                          {req.requirement}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[#737B74] leading-relaxed">
                          {req.explanation}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-[8px] border text-[12px] font-heading font-bold whitespace-nowrap shrink-0 self-start ${statusPillStyle(
                          req.status
                        )}`}
                      >
                        {req.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E6E5DD]">
              <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
                {opportunity.category === 'Internships' ? 'Pay / funding' : 'Funding coverage'}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#252B27]">
                {opportunity.funding}
              </p>
            </div>
          </section>

          {/* Required documents & Application steps */}
          <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
                Required documents
              </h2>
              <ul className="mt-3 space-y-2 list-disc pl-5 text-[15px] text-[#252B27]">
                {opportunity.requiredDocuments.map((doc) => (
                  <li key={doc} className="leading-relaxed">
                    {doc}
                  </li>
                ))}
              </ul>

              {/* Phase 10(b): Personal Document Preparation Checklist synced with Tracker */}
              <div className="mt-6 pt-5 border-t border-[#E6E5DD] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-[16px] font-bold text-[#252B27]">
                      Your preparation checklist
                    </h3>
                    <p className="text-[13px] text-[#737B74]">
                      Tick items as you prepare them — synced directly with your Application
                      Tracker.
                    </p>
                  </div>
                  <span className="font-heading text-[14px] font-bold text-[#214C3A] tabular-nums">
                    {docsReadyCount}/{STANDARD_APPLICATION_DOCUMENTS.length} documents ready
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {STANDARD_APPLICATION_DOCUMENTS.map((docName) => {
                    const checked = Boolean(docChecklist[docName]);
                    return (
                      <button
                        key={docName}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => onToggleTrackedDocument(opportunity.id, docName)}
                        className={`text-left min-h-[44px] px-3.5 py-2.5 rounded-[10px] border flex items-center gap-2.5 transition-colors ${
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
                        <span className="text-[14px] font-medium">{docName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E6E5DD]">
              <h2 className="font-heading text-[20px] font-bold text-[#252B27]">How to apply</h2>
              <ol className="mt-3 space-y-3 list-decimal pl-5 text-[15px] text-[#252B27]">
                {opportunity.applicationSteps.map((step) => (
                  <li key={step} className="leading-relaxed pl-1">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Official Source Section */}
          <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 sm:p-7 space-y-4">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              Official source &amp; verification
            </h2>
            <p className="text-[14px] text-[#737B74]">
              Internship Compass connects you directly to official host portals. Applications are
              submitted on the host website — Compass never collects or submits your application.
            </p>

            <dl className="space-y-3 text-[14px] pt-2">
              <div>
                <dt className="text-[#737B74]">Official Application URL</dt>
                <dd className="mt-0.5 break-all">
                  <a
                    href={opportunity.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#214C3A] font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <span>{opportunity.officialUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[#737B74]">Original Source URL</dt>
                <dd className="mt-0.5 break-all">
                  <a
                    href={opportunity.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#214C3A] font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <span>{opportunity.sourceUrl}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-[#737B74]">Last Verification Date</dt>
                <dd className="mt-0.5 font-medium text-[#252B27]">
                  {opportunity.lastVerifiedDate} ({opportunity.verificationStatus})
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#E6E5DD]">
              <button
                type="button"
                onClick={() => onReportIssue(opportunity.id)}
                className="inline-flex items-center gap-2 min-h-[44px] text-[14px] font-heading font-semibold text-[#D47A58] hover:text-[#252B27]"
              >
                <Flag className="w-4 h-4" />
                <span>Report incorrect info on this listing</span>
              </button>
            </div>
          </section>

          {/* Freshness & Change History (Phase 8) */}
          <section
            aria-labelledby="change-history-heading"
            className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 sm:p-7 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="change-history-heading"
                className="font-heading text-[20px] font-bold text-[#252B27]"
              >
                Change history
              </h2>
              {deadline.isClosed && (
                <span className="inline-flex items-center px-3 py-1 rounded-[8px] border border-[#C44D4D]/30 bg-[#F6E9E2] text-[#C44D4D] font-heading text-[12px] font-bold">
                  Closed / Historical
                </span>
              )}
            </div>

            {deadline.isClosed && (
              <p className="text-[13px] text-[#C44D4D] font-medium">
                Closed / Historical record — this programme&apos;s deadline has passed and it is
                kept visible for reference and preparation only.
              </p>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-4 text-[13px]">
              <div>
                <dt className="text-[#737B74]">Published date</dt>
                <dd className="mt-0.5 font-heading font-bold text-[#252B27] tabular-nums">
                  {opportunity.publishedDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#737B74]">Discovered date</dt>
                <dd className="mt-0.5 font-heading font-bold text-[#252B27] tabular-nums">
                  {opportunity.discoveredDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#737B74]">Last verified date</dt>
                <dd className="mt-0.5 font-heading font-bold text-[#214C3A] tabular-nums">
                  {opportunity.lastVerifiedDate}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 pt-1">
              <h3 className="font-heading text-[14px] font-bold text-[#252B27]">
                Verification &amp; deadline log
              </h3>
              {opportunity.changeHistory && opportunity.changeHistory.length > 0 ? (
                <ul className="divide-y divide-[#E6E5DD] border border-[#E6E5DD] rounded-[10px]">
                  {opportunity.changeHistory.map((entry) => (
                    <li key={entry.id} className="px-4 py-3 text-[14px] text-[#252B27]">
                      {entry.summary}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[14px] text-[#737B74]">
                  {opportunity.discoveredDate} — Added to Internship Compass (
                  {opportunity.verificationStatus})
                </p>
              )}
            </div>
          </section>
        </article>

        {/* Right Deadline & Apply Panel */}
        <aside className="space-y-5 lg:sticky lg:top-20">
          <div className={`border rounded-[18px] p-6 ${deadlinePanelStyles}`}>
            <div className="flex items-center gap-2 font-heading text-[14px] font-bold">
              <Clock className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">{deadline.badgeText}</span>
            </div>

            <h2 className="mt-3 font-heading text-[18px] font-bold text-[#252B27]">
              Application deadline
            </h2>
            <p className="mt-1 text-[15px] font-medium text-[#252B27]">
              {opportunity.deadlineDisplay}
            </p>
            <p className="mt-1 text-[13px] text-[#737B74] tabular-nums">
              Computed from {getCurrentDateLabel()}: {deadline.detailText}
            </p>

            <a
              href={opportunity.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 w-full min-h-[48px] px-5 py-3 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <span>{applyButtonLabel}</span>
              <ExternalLink className="w-4 h-4" />
            </a>

            <p className="mt-3 text-[12px] text-[#737B74] leading-relaxed">
              Opens the official host website in a new tab. Compass does not submit applications.
            </p>
          </div>
        </aside>
      </div>

      {/* Related Opportunities */}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-14 pt-8 border-t border-[#E6E5DD]">
          <h2 id="related-heading" className="font-heading text-[22px] font-bold text-[#252B27] mb-5">
            Related opportunities
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {related.map((opp) => (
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
      )}

      {/* Mobile Sticky Bottom Apply Bar (compact, safe-area aware, never covers content) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-sm border-t border-[#E6E5DD] px-[18px] pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))] flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-heading font-bold text-[#252B27] truncate tabular-nums">
            {deadline.badgeText}
          </p>
          <p className="text-[11px] text-[#737B74] truncate">{opportunity.deadlineDisplay}</p>
        </div>
        <a
          href={opportunity.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[13px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <span>{deadline.isClosed ? 'Official Site' : 'Apply on Official Website'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
