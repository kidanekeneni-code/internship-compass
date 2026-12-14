import {
  Bookmark,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  AlertCircle,
  Scale,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import { Opportunity, StudentProfile } from '../types';
import { computeDeadlineInfo } from '../data/opportunities';
import { evaluateOpportunityMatch } from '../utils/matching';

interface OpportunityCardProps {
  opportunity: Opportunity;
  profile: StudentProfile;
  isSaved: boolean;
  isCompared?: boolean;
  compareDisabled?: boolean;
  onToggleSave: (id: string) => void;
  onToggleCompare?: (id: string) => void;
  onOpenDetail: (id: string) => void;
}

export function OpportunityCard({
  opportunity,
  profile,
  isSaved,
  isCompared = false,
  compareDisabled = false,
  onToggleSave,
  onToggleCompare,
  onOpenDetail,
}: OpportunityCardProps) {
  const deadline = computeDeadlineInfo(opportunity);
  const match = evaluateOpportunityMatch(opportunity, profile);

  const deadlineTextColor =
    deadline.tone === 'danger'
      ? 'text-[#C44D4D]'
      : deadline.tone === 'warning'
        ? 'text-[#B7791F]'
        : deadline.tone === 'success'
          ? 'text-[#287A52]'
          : 'text-[#737B74]';

  const verificationColor =
    opportunity.verificationStatus === 'Verified' ? 'text-[#287A52]' : 'text-[#B7791F]';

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

  return (
    <article
      className={`bg-white border border-[#E6E5DD] rounded-[14px] p-5 sm:p-6 transition-colors hover:border-[#214C3A]/40 ${
        deadline.isClosed ? 'opacity-90' : ''
      }`}
    >
      {/* Top quiet unboxed metadata line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#737B74]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium text-[#214C3A]">{opportunity.category}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.level}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.location}</span>
          <span aria-hidden="true">·</span>
          <span>{opportunity.arrangement}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {opportunity.category === 'Scholarships' && onToggleCompare && (
            <button
              type="button"
              onClick={() => onToggleCompare(opportunity.id)}
              disabled={!isCompared && compareDisabled}
              aria-pressed={isCompared}
              aria-label={
                isCompared
                  ? `Remove ${opportunity.title} from comparison`
                  : `Compare ${opportunity.title}`
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-[10px] border text-[13px] font-heading font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isCompared
                  ? 'bg-[#214C3A] border-[#214C3A] text-white'
                  : compareDisabled
                    ? 'bg-[#F7F5EF] border-[#E6E5DD] text-[#737B74] opacity-60 cursor-not-allowed'
                    : 'bg-white border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF]'
              }`}
            >
              <Scale className="w-4 h-4" />
              <span>{isCompared ? 'Compared' : 'Compare'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleSave(opportunity.id)}
            aria-label={
              isSaved ? `Remove ${opportunity.title} from saved` : `Save ${opportunity.title}`
            }
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-[10px] border text-[13px] font-heading font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isSaved
                ? 'bg-[#E6EEE7] border-[#214C3A]/30 text-[#214C3A]'
                : 'bg-white border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#214C3A] text-[#214C3A]' : ''}`} />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Main title & organisation */}
      <div className="mt-2">
        <p className="text-[14px] font-medium text-[#737B74]">{opportunity.org}</p>
        <h3 className="mt-1 font-heading text-[19px] sm:text-[20px] font-bold leading-snug text-[#252B27]">
          <button
            type="button"
            onClick={() => onOpenDetail(opportunity.id)}
            className="text-left hover:text-[#214C3A] transition-colors focus-visible:outline-2 focus-visible:outline-[#214C3A] rounded-[4px]"
          >
            {opportunity.title}
          </button>
        </h3>
      </div>

      <p className="mt-2.5 text-[15px] leading-relaxed text-[#252B27]/85 line-clamp-2">
        {opportunity.description}
      </p>

      {/* Eligibility & Match Guidance */}
      <div className="mt-4 bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3.5 space-y-1.5 text-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-1.5 font-heading font-bold ${eligibilityStyle}`}>
            <EligibilityIcon className="w-4 h-4 shrink-0" />
            <span>Eligibility: {match.eligibilityStatus}</span>
          </span>

          {match.hasProfile && match.score !== null ? (
            <span className="font-heading font-bold text-[#214C3A] tabular-nums">
              Match guide: {match.score}%
            </span>
          ) : (
            <span className="text-[#737B74] font-medium">Create your profile to get matches</span>
          )}
        </div>

        <p className="text-[#252B27]/85 leading-snug">
          {match.hasProfile ? match.explanation : match.eligibilityReason}
        </p>

        {match.hasProfile && (
          <p className="text-[12px] text-[#737B74]">
            {match.eligibilityReason} · {match.disclaimer}
          </p>
        )}
      </div>

      {/* Key details row */}
      <div className="mt-4 pt-4 border-t border-[#E6E5DD] grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
        <div>
          <span className="text-[#737B74]">
            {opportunity.category === 'Internships' ? 'Pay / funding: ' : 'Funding: '}
          </span>
          <span className="font-medium text-[#252B27]">{opportunity.funding}</span>
        </div>
        <div>
          <span className="text-[#737B74]">Eligibility: </span>
          <span className="font-medium text-[#252B27]">{opportunity.eligibleNationalities}</span>
        </div>
      </div>

      {/* Status & action footer */}
      <div className="mt-4 pt-3 border-t border-[#E6E5DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium">
          <span className={`inline-flex items-center gap-1.5 tabular-nums ${deadlineTextColor}`}>
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              {deadline.badgeText}
              {!deadline.isClosed && !deadline.isUnconfirmed
                ? ` (${opportunity.deadlineDisplay})`
                : ''}
            </span>
          </span>

          <span className={`inline-flex items-center gap-1.5 ${verificationColor}`}>
            {opportunity.verificationStatus === 'Verified' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>
              {opportunity.verificationStatus}
              {opportunity.lastVerifiedDate !== 'Check official site'
                ? ` (${opportunity.lastVerifiedDate})`
                : ''}
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(opportunity.id)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-[10px] bg-[#F7F5EF] hover:bg-[#E6EEE7] border border-[#E6E5DD] text-[#214C3A] font-heading text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>View details</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
