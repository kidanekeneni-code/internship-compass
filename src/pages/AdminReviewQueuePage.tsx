import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RotateCcw,
  ExternalLink,
  XCircle,
  Plus,
  X,
} from 'lucide-react';
import {
  DataSourceInfo,
  ExtractionConfidence,
  PageRoute,
  ReviewItemStatus,
  ReviewQueueItem,
  SourceRegistryItem,
  UserRole,
} from '../types';
import { BACKEND_STATUS_MESSAGES, getBackendStatus } from '../lib/backendStatus';
import { evaluateReviewItemCompleteness } from '../lib/adminService';

interface AdminReviewQueuePageProps {
  reviewQueue: ReviewQueueItem[];
  sources?: SourceRegistryItem[];
  dataSource?: DataSourceInfo;
  isSupabaseSignedIn?: boolean;
  userRole?: UserRole;
  onDecideReviewItem: (
    itemId: string,
    decision: 'approved' | 'rejected' | 'ready_for_review'
  ) => Promise<{ ok: boolean; message: string }>;
  onAdminCreateReviewItem: (input: {
    sourceDbId: string;
    sourceName: string;
    type: 'Scholarships' | 'Internships';
    title: string;
    organisation: string;
    deadline: string;
    eligibility: string;
    funding: string;
    officialUrl: string;
    evidence?: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onUpdateReviewStatus: (itemId: string, nextStatus: ReviewItemStatus) => void;
  onResetReviewQueue: () => void | Promise<void>;
  onOpenDetail: (opportunityId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function AdminReviewQueuePage({
  reviewQueue,
  sources = [],
  dataSource,
  isSupabaseSignedIn = false,
  userRole = 'student',
  onDecideReviewItem,
  onAdminCreateReviewItem,
  onResetReviewQueue,
  onOpenDetail,
  onNavigate,
}: AdminReviewQueuePageProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [formSourceDbId, setFormSourceDbId] = useState('');
  const [formType, setFormType] = useState<'Scholarships' | 'Internships'>('Internships');
  const [formTitle, setFormTitle] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formDeadline, setFormDeadline] = useState('Unknown');
  const [formEligibility, setFormEligibility] = useState('Unknown');
  const [formFunding, setFormFunding] = useState('Unknown');
  const [formOfficialUrl, setFormOfficialUrl] = useState('');
  const [formEvidence, setFormEvidence] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const backendStatus = getBackendStatus();
  const isLiveSupabase = backendStatus.connected && dataSource?.source === 'supabase';
  const isLiveAdmin = isLiveSupabase && isSupabaseSignedIn && userRole === 'admin';
  const dbSources = sources.filter((s) => Boolean(s.dbId));

  const confidenceStyle = (conf: ExtractionConfidence) => {
    if (conf === 'High') return 'text-[#287A52] bg-[#E6EEE7] border-[#287A52]/25';
    if (conf === 'Medium') return 'text-[#B7791F] bg-[#F6E9E2] border-[#B7791F]/30';
    return 'text-[#737B74] bg-[#F7F5EF] border-[#E6E5DD]';
  };

  const statusBadgeStyle = (status: ReviewItemStatus) => {
    if (status === 'Published' || status === 'Approved')
      return 'text-[#287A52] bg-[#E6EEE7] border-[#287A52]/25';
    if (status === 'Approved — manual entry required' || status === 'Verification pending')
      return 'text-[#9E4E30] bg-[#F6E9E2] border-[#D47A58]/40';
    if (status === 'Rejected') return 'text-[#8B2626] bg-[#F6E9E2] border-[#C44D4D]/40';
    if (status === 'In admin review') return 'text-[#47749A] bg-[#F7F5EF] border-[#47749A]/30';
    return 'text-[#252B27] bg-[#F7F5EF] border-[#E6E5DD]';
  };

  const handleDecision = async (
    itemId: string,
    decision: 'approved' | 'rejected' | 'ready_for_review'
  ) => {
    setBusyId(itemId);
    setFeedback(null);
    try {
      const res = await onDecideReviewItem(itemId, decision);
      setFeedback(res);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setFeedback(null);
    const chosenSource = dbSources.find((s) => s.dbId === formSourceDbId) || dbSources[0];
    try {
      const res = await onAdminCreateReviewItem({
        sourceDbId: chosenSource?.dbId || '',
        sourceName: chosenSource?.name || 'Official source',
        type: formType,
        title: formTitle,
        organisation: formOrg,
        deadline: formDeadline,
        eligibility: formEligibility,
        funding: formFunding,
        officialUrl: formOfficialUrl,
        evidence: formEvidence,
      });
      setFeedback(res);
      if (res.ok) {
        setShowAddForm(false);
        setFormTitle('');
        setFormOrg('');
        setFormDeadline('Unknown');
        setFormEligibility('Unknown');
        setFormFunding('Unknown');
        setFormOfficialUrl('');
        setFormEvidence('');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const statusLabel = isLiveSupabase
    ? BACKEND_STATUS_MESSAGES.connected
    : BACKEND_STATUS_MESSAGES.demo;
  const dataSourceNote = isLiveSupabase
    ? `Data source: Supabase (${dataSource.orgCount} organisations, ${dataSource.oppCount} opportunities)`
    : 'Data source: local demo data';

  return (
    <div className="pt-6 sm:pt-8 pb-24 space-y-6">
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

      {/* Backend & Admin Mode Banners */}
      <div className="space-y-2.5">
        <div
          role="status"
          className={`rounded-[14px] border px-4 py-3 text-[13px] font-medium flex flex-wrap items-center justify-between gap-2 ${
            isLiveSupabase
              ? 'bg-[#E6EEE7] border-[#287A52]/25 text-[#214C3A]'
              : 'bg-white border-[#E6E5DD] text-[#252B27]'
          }`}
        >
          <span>{statusLabel}</span>
          <span className="text-[12px] font-heading font-semibold tabular-nums">
            {dataSourceNote}
          </span>
        </div>

        <div
          role="status"
          className={`rounded-[14px] border px-4 py-3 text-[13px] font-medium ${
            isLiveAdmin
              ? 'bg-[#E6EEE7] border-[#287A52]/25 text-[#214C3A]'
              : 'bg-[#F6E9E2]/70 border-[#D47A58]/40 text-[#252B27]'
          }`}
        >
          {isLiveAdmin ? (
            <span>
              <strong>Live Supabase Review Queue</strong> (<code>public.review_queue</code>) — approve or reject decisions persist to Supabase. Incomplete rows are marked <em>approved-for-manual-entry</em> without auto-creating live listings.
            </span>
          ) : (
            <span>
              <strong>Demo/local mode</strong> — changes are not saved to the live database; sign in as an admin (<code>profiles.role=admin</code>) to write to Supabase.
              {isSupabaseSignedIn && (
                <> Signed-in account role: <strong>{userRole}</strong> (database admin writes will be rejected).</>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Action Feedback */}
      {feedback && (
        <div
          role={feedback.ok ? 'status' : 'alert'}
          className={`rounded-[14px] border px-4 py-3 text-[13px] font-medium flex items-start justify-between gap-3 ${
            feedback.ok
              ? 'bg-[#E6EEE7] border-[#287A52]/30 text-[#214C3A]'
              : 'bg-[#F6E9E2] border-[#C44D4D]/40 text-[#8B2626]'
          }`}
        >
          <div className="flex items-start gap-2">
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#287A52]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C44D4D]" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="p-0.5 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header & Exact Safety Rule */}
      <div className="bg-[#F6E9E2] border border-[#E6E5DD] rounded-[18px] p-6 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-heading font-bold text-[#9E4E30]">
              Phase 7 · Extraction + Human Verification Queue ({reviewQueue.length} items)
            </p>
            <h1 className="mt-1 font-heading text-[26px] sm:text-[32px] font-extrabold text-[#252B27]">
              Extraction review queue
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start">
            {isLiveAdmin && dbSources.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFormSourceDbId((prev) => prev || dbSources[0]?.dbId || '');
                  setShowAddForm((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Queue item</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onResetReviewQueue()}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isLiveAdmin ? 'Refresh from Supabase' : 'Reset queue status'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E6E5DD] rounded-[10px] p-3.5 flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#214C3A] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[14px] font-semibold text-[#252B27]">
            Never invent deadlines, eligibility or funding. Incomplete rows approve only as manual entry and never auto-create live listings.
          </p>
        </div>
      </div>

      {/* Admin Add Queue Item Form */}
      {showAddForm && isLiveAdmin && (
        <form
          onSubmit={handleCreateCandidate}
          className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E6E5DD] pb-3">
            <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
              Add candidate to Supabase review_queue
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-[13px] font-heading font-semibold text-[#737B74]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="rq-source" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Verified Source *
              </label>
              <select
                id="rq-source"
                value={formSourceDbId || dbSources[0]?.dbId || ''}
                onChange={(e) => setFormSourceDbId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white"
              >
                {dbSources.map((s) => (
                  <option key={s.dbId} value={s.dbId}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="rq-type" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Opportunity type *
              </label>
              <select
                id="rq-type"
                value={formType}
                onChange={(e) =>
                  setFormType(e.target.value as 'Scholarships' | 'Internships')
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white"
              >
                <option value="Internships">Internships</option>
                <option value="Scholarships">Scholarships</option>
              </select>
            </div>
            <div>
              <label htmlFor="rq-title" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Title *
              </label>
              <input
                id="rq-title"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div>
              <label htmlFor="rq-org" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Organisation
              </label>
              <input
                id="rq-org"
                value={formOrg}
                onChange={(e) => setFormOrg(e.target.value)}
                placeholder="Unknown if unverified"
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div>
              <label htmlFor="rq-dl" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Deadline (ISO date, &ldquo;Deadline not listed&rdquo;, or &ldquo;Unknown&rdquo;)
              </label>
              <input
                id="rq-dl"
                value={formDeadline}
                onChange={(e) => setFormDeadline(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div>
              <label htmlFor="rq-fund" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Funding / Pay
              </label>
              <input
                id="rq-fund"
                value={formFunding}
                onChange={(e) => setFormFunding(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div>
              <label htmlFor="rq-elig" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Eligibility
              </label>
              <input
                id="rq-elig"
                value={formEligibility}
                onChange={(e) => setFormEligibility(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div>
              <label htmlFor="rq-url" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Official URL
              </label>
              <input
                id="rq-url"
                value={formOfficialUrl}
                onChange={(e) => setFormOfficialUrl(e.target.value)}
                placeholder="https://... or leave blank"
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="rq-ev" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Source evidence note
              </label>
              <input
                id="rq-ev"
                value={formEvidence}
                onChange={(e) => setFormEvidence(e.target.value)}
                placeholder="e.g. Official careers page URL checked 2026-12-14"
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] font-heading text-[14px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="min-h-[44px] px-5 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold disabled:opacity-60"
            >
              {isCreating ? 'Saving...' : 'Insert into review_queue'}
            </button>
          </div>
        </form>
      )}

      {/* Review Items */}
      {reviewQueue.length === 0 ? (
        <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 text-[14px] text-[#737B74] space-y-2">
          <p className="font-heading font-bold text-[#252B27]">
            No items in Supabase <code>public.review_queue</code> yet.
          </p>
          <p>
            {dbSources.length > 0
              ? 'Use "Queue item" above to submit an extraction candidate linked to a verified source.'
              : 'Sync or create a source on the Sources tab first before queuing review items in Supabase.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {reviewQueue.map((item) => {
            const completeness = evaluateReviewItemCompleteness(item);
            const isBusy = busyId === item.id;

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
                    {item.opportunityId && (
                      <button
                        type="button"
                        onClick={() => onOpenDetail(item.opportunityId)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
                      >
                        <span>Open public listing detail</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {item.reviewNote && (
                      <p className="mt-2 text-[13px] font-medium text-[#9E4E30]">
                        {item.reviewNote}
                      </p>
                    )}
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

                {/* Completeness check & Admin Approve/Reject Actions */}
                <div className="pt-4 border-t border-[#E6E5DD] space-y-3">
                  <p className="text-[13px] text-[#737B74]">{completeness.reason}</p>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDecision(item.id, 'approved')}
                      className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] disabled:opacity-60 text-white font-heading text-[14px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {completeness.completeVerified
                          ? 'Approve'
                          : 'Approve (manual entry)'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDecision(item.id, 'rejected')}
                      className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#C44D4D]/40 bg-white hover:bg-[#F6E9E2] disabled:opacity-60 text-[#8B2626] font-heading text-[14px] font-semibold inline-flex items-center gap-1.5"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject</span>
                    </button>

                    {item.status !== 'Ready for review' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDecision(item.id, 'ready_for_review')}
                        className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] disabled:opacity-60 text-[#252B27] font-heading text-[14px] font-semibold inline-flex items-center gap-1.5"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Reset to ready</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
