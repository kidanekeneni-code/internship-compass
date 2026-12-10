import {
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Send,
  Clock,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import {
  ExtractionConfidence,
  ExtractionField,
  PageRoute,
  ReviewItemStatus,
  ReviewQueueItem,
} from '../types';

interface AdminReviewQueuePageProps {
  reviewQueue: ReviewQueueItem[];
  onUpdateReviewStatus: (itemId: string, nextStatus: ReviewItemStatus) => void;
  onResetReviewQueue: () => void;
  onOpenDetail: (opportunityId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

const CRITICAL_FIELD_KEYS: ExtractionField['key'][] = [
  'type',
  'title',
  'organisation',
  'deadline',
  'eligibility',
  'funding',
  'officialUrl',
];

function evaluateFastTrack(item: ReviewQueueItem): {
  allowed: boolean;
  reason: string;
} {
  const unsupported = CRITICAL_FIELD_KEYS.filter((key) => {
    const field = item.fields.find((f) => f.key === key);
    if (!field) return true;
    const isUnknown = field.value.trim().toLowerCase() === 'unknown';
    const lowConfidence = field.confidence === 'Low';
    return isUnknown || lowConfidence;
  });

  if (unsupported.length === 0) {
    return {
      allowed: true,
      reason:
        'All 7 critical fields (type, title, organisation, deadline, eligibility, funding, official URL) are supported with High/Medium confidence.',
    };
  }

  return {
    allowed: false,
    reason: `Fast-track disabled: unsupported or Low-confidence critical field(s): ${unsupported.join(', ')}.`,
  };
}

export function AdminReviewQueuePage({
  reviewQueue,
  onUpdateReviewStatus,
  onResetReviewQueue,
  onOpenDetail,
  onNavigate,
}: AdminReviewQueuePageProps) {
  const confidenceStyle = (conf: ExtractionConfidence) => {
    if (conf === 'High') return 'text-[#287A52] bg-[#E6EEE7] border-[#287A52]/25';
    if (conf === 'Medium') return 'text-[#B7791F] bg-[#F6E9E2] border-[#B7791F]/30';
    return 'text-[#737B74] bg-[#F7F5EF] border-[#E6E5DD]';
  };

  const statusBadgeStyle = (status: ReviewItemStatus) => {
    if (status === 'Published') return 'text-[#287A52] bg-[#E6EEE7] border-[#287A52]/25';
    if (status === 'Verification pending')
      return 'text-[#B7791F] bg-[#F6E9E2] border-[#B7791F]/30';
    if (status === 'In admin review') return 'text-[#47749A] bg-[#F7F5EF] border-[#47749A]/30';
    return 'text-[#252B27] bg-[#F7F5EF] border-[#E6E5DD]';
  };

  return (
    <div className="pt-6 sm:pt-8 pb-24 space-y-8">
      {/* Admin Sub-Navigation */}
      <nav aria-label="Admin sections" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate('admin')}
          className="min-h-[42px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#252B27] font-heading text-[13px] font-semibold"
        >
          Listings &amp; Verification
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin_sources')}
          className="min-h-[42px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#252B27] font-heading text-[13px] font-semibold"
        >
          Sources (Phase 6)
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin_review')}
          aria-current="page"
          className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#214C3A] text-white font-heading text-[13px] font-semibold"
        >
          Review Queue (Phase 7)
        </button>
      </nav>

      {/* Header & Exact Safety Rule */}
      <div className="bg-[#F6E9E2] border border-[#E6E5DD] rounded-[18px] p-6 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-heading font-bold text-[#9E4E30]">
              Phase 7 · AI Extraction + Human Verification Queue ({reviewQueue.length} items)
            </p>
            <h1 className="mt-1 font-heading text-[26px] sm:text-[32px] font-extrabold text-[#252B27]">
              Extraction review queue
            </h1>
          </div>

          <button
            type="button"
            onClick={onResetReviewQueue}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold self-start"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset queue status</span>
          </button>
        </div>

        <div className="bg-white border border-[#E6E5DD] rounded-[10px] p-3.5 flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#214C3A] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[14px] font-semibold text-[#252B27]">
            Gemini never invents deadlines, eligibility or funding. Unknown stays unknown.
          </p>
        </div>
      </div>

      {/* Review Items */}
      <div className="space-y-6">
        {reviewQueue.map((item) => {
          const fastTrack = evaluateFastTrack(item);

          return (
            <article
              key={item.id}
              className="bg-white border border-[#E6E5DD] rounded-[18px] p-5 sm:p-7 space-y-5"
            >
              {/* Item Header */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 border-b border-[#E6E5DD]">
                <div>
                  <p className="text-[13px] text-[#737B74]">
                    Discovered page:{' '}
                    <strong className="font-semibold text-[#252B27]">{item.sourceName}</strong> ·
                    Discovered date:{' '}
                    <strong className="font-semibold text-[#252B27] tabular-nums">
                      {item.discoveredDate}
                    </strong>
                  </p>
                  <h2 className="mt-1 font-heading text-[20px] font-bold text-[#252B27]">
                    {item.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(item.opportunityId)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
                  >
                    <span>Open public listing detail</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="shrink-0">
                  <span className="block text-[11px] font-heading font-semibold uppercase tracking-wide text-[#737B74] mb-1">
                    Current status
                  </span>
                  <span
                    className={`inline-flex items-center px-3 py-1.5 rounded-[10px] border text-[13px] font-heading font-bold ${statusBadgeStyle(
                      item.status
                    )}`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>

              {/* Structured Extraction Fields */}
              <div className="space-y-3">
                <h3 className="font-heading text-[15px] font-bold text-[#252B27]">
                  Structured extraction fields (value + evidence + confidence)
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {item.fields.map((field) => {
                    const isUnknown = field.value.trim().toLowerCase() === 'unknown';
                    return (
                      <div
                        key={field.key}
                        className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[12px] p-4 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading text-[13px] font-bold text-[#252B27]">
                            {field.label}
                            {field.critical ? '' : ' (optional)'}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-[6px] border text-[11px] font-heading font-bold ${confidenceStyle(
                              field.confidence
                            )}`}
                          >
                            {field.confidence} confidence
                          </span>
                        </div>

                        <p
                          className={`text-[14px] font-medium break-words ${
                            isUnknown ? 'text-[#737B74] italic' : 'text-[#252B27]'
                          }`}
                        >
                          {field.value}
                        </p>

                        <p className="text-[12px] text-[#737B74]">
                          Evidence: <span className="text-[#252B27]/85">{field.evidence}</span>
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Fast-track eligibility note & Admin Actions */}
              <div className="pt-4 border-t border-[#E6E5DD] space-y-3">
                <p className="text-[13px] text-[#737B74]">{fastTrack.reason}</p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!fastTrack.allowed}
                    onClick={() => onUpdateReviewStatus(item.id, 'Published')}
                    className={`min-h-[44px] px-4 py-2 rounded-[10px] font-heading text-[14px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      fastTrack.allowed
                        ? 'bg-[#214C3A] hover:bg-[#193C2E] text-white'
                        : 'bg-[#F7F5EF] border border-[#E6E5DD] text-[#737B74] cursor-not-allowed opacity-70'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Fast-track publish</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateReviewStatus(item.id, 'In admin review')}
                    className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#252B27] font-heading text-[14px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4 text-[#214C3A]" />
                    <span>Send to admin review</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateReviewStatus(item.id, 'Verification pending')}
                    className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F6E9E2] text-[#B7791F] font-heading text-[14px] font-semibold inline-flex items-center gap-1.5"
                  >
                    {item.status === 'Verification pending' ? (
                      <Clock className="w-4 h-4" />
                    ) : (
                      <AlertCircle className="w-4 h-4" />
                    )}
                    <span>Mark verification pending</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
