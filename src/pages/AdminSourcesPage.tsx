import React, { useState } from 'react';
import {
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Clock,
  Globe,
  RotateCcw,
  Plus,
  Edit3,
  Power,
  Database,
  X,
} from 'lucide-react';
import {
  DataSourceInfo,
  DiscoveryCheckLog,
  DiscoveryCheckResult,
  Opportunity,
  PageRoute,
  SourceReliability,
  SourceRegistryItem,
  UserRole,
} from '../types';
import { INITIAL_OPPORTUNITIES } from '../data/opportunities';
import { BACKEND_STATUS_MESSAGES, getBackendStatus } from '../lib/backendStatus';

interface AdminSourcesPageProps {
  sources: SourceRegistryItem[];
  discoveryQueue: DiscoveryCheckLog[];
  opportunities: Opportunity[];
  dataSource?: DataSourceInfo;
  isSupabaseSignedIn?: boolean;
  userRole?: UserRole;
  onRunSourceCheck: (
    sourceId: string,
    result: DiscoveryCheckResult,
    checkedAtLabel: string
  ) => Promise<{ ok: boolean; message: string }>;
  onAdminCreateSource: (input: {
    name: string;
    organisation: string;
    reliability: SourceReliability;
    officialUrl: string;
    frequency: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onAdminUpdateSource: (
    sourceDbId: string | undefined,
    patch: {
      organisation?: string;
      reliability?: SourceReliability;
      official_url?: string | null;
      frequency?: string;
      health?: 'not_checked' | 'healthy' | 'needs_attention' | 'inactive';
    }
  ) => Promise<{ ok: boolean; message: string }>;
  onAdminSyncBaselineSources: () => Promise<{ ok: boolean; message: string }>;
  onResetSources: () => void | Promise<void>;
  onNavigate: (page: PageRoute) => void;
}

const RELIABILITY_DESCRIPTIONS: Record<SourceReliability, string> = {
  A: 'Official site',
  B: 'Government / institutional',
  C: 'Established platform',
  D: 'Social / community',
};

function formatCheckTimestamp(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

export function AdminSourcesPage({
  sources,
  discoveryQueue,
  opportunities,
  dataSource,
  isSupabaseSignedIn = false,
  userRole = 'student',
  onRunSourceCheck,
  onAdminCreateSource,
  onAdminUpdateSource,
  onAdminSyncBaselineSources,
  onResetSources,
  onNavigate,
}: AdminSourcesPageProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingSource, setEditingSource] = useState<SourceRegistryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formReliability, setFormReliability] = useState<SourceReliability>('A');
  const [formUrl, setFormUrl] = useState('');
  const [formFrequency, setFormFrequency] = useState('low — daily');
  const [isSaving, setIsSaving] = useState(false);
  const [busySourceId, setBusySourceId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const backendStatus = getBackendStatus();
  const isLiveSupabase = backendStatus.connected && dataSource?.source === 'supabase';
  const isLiveAdmin = isLiveSupabase && isSupabaseSignedIn && userRole === 'admin';

  const openCreateForm = () => {
    setEditingSource(null);
    setFormName('');
    setFormOrg('');
    setFormReliability('A');
    setFormUrl('');
    setFormFrequency('low — daily');
    setFeedback(null);
    setShowForm(true);
  };

  const openEditForm = (src: SourceRegistryItem) => {
    setEditingSource(src);
    setFormName(src.name);
    setFormOrg(src.organisation);
    setFormReliability(src.reliability);
    setFormUrl(src.officialHref || '');
    setFormFrequency(src.monitoringFrequencyTarget);
    setFeedback(null);
    setShowForm(true);
  };

  const handleSubmitSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      if (editingSource) {
        const res = await onAdminUpdateSource(editingSource.dbId, {
          organisation: formOrg,
          reliability: formReliability,
          official_url: formUrl.trim() || null,
          frequency: formFrequency,
        });
        setFeedback(res);
        if (res.ok) {
          setShowForm(false);
          setEditingSource(null);
        }
      } else {
        const res = await onAdminCreateSource({
          name: formName,
          organisation: formOrg,
          reliability: formReliability,
          officialUrl: formUrl,
          frequency: formFrequency,
        });
        setFeedback(res);
        if (res.ok) {
          setShowForm(false);
        }
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (src: SourceRegistryItem) => {
    setBusySourceId(src.id);
    setFeedback(null);
    const currentlyInactive = src.healthStatus === 'Inactive' || src.isActive === false;
    try {
      const res = await onAdminUpdateSource(src.dbId, {
        health: currentlyInactive ? 'not_checked' : 'inactive',
      });
      setFeedback(res);
    } finally {
      setBusySourceId(null);
    }
  };

  const handleCheckNow = async (source: SourceRegistryItem) => {
    setBusySourceId(source.id);
    setFeedback(null);
    const checkedAt = formatCheckTimestamp();

    const hasLocalModification = source.relatedOpportunityIds.some((oppId) => {
      const current = opportunities.find((o) => o.id === oppId);
      const baseline = INITIAL_OPPORTUNITIES.find((o) => o.id === oppId);
      if (!current || !baseline) return false;
      return (
        current.deadlineDisplay !== baseline.deadlineDisplay ||
        current.deadlineIso !== baseline.deadlineIso ||
        current.funding !== baseline.funding ||
        current.adminStatus !== baseline.adminStatus
      );
    });

    const result: DiscoveryCheckResult = hasLocalModification
      ? 'Change found — sent to review'
      : 'No change';

    try {
      const res = await onRunSourceCheck(source.id, result, checkedAt);
      setFeedback(res);
    } finally {
      setBusySourceId(null);
    }
  };

  const handleSyncBaseline = async () => {
    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await onAdminSyncBaselineSources();
      setFeedback(res);
    } finally {
      setIsSaving(false);
    }
  };

  const healthStyle = (status: SourceRegistryItem['healthStatus']) => {
    if (status === 'Healthy') return 'text-[#287A52] bg-[#E6EEE7] border-[#287A52]/25';
    if (status === 'Needs attention') return 'text-[#B7791F] bg-[#F6E9E2] border-[#B7791F]/30';
    if (status === 'Inactive') return 'text-[#8B2626] bg-[#F6E9E2] border-[#C44D4D]/35';
    return 'text-[#737B74] bg-[#F7F5EF] border-[#E6E5DD]';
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
          aria-current="page"
          className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#214C3A] text-white font-heading text-[13px] font-semibold"
        >
          Sources (Phase 6)
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin_review')}
          className="min-h-[42px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#252B27] font-heading text-[13px] font-semibold"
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
              <strong>Live Supabase Sources Registry</strong> (<code>public.sources</code>) — create, update, deactivate, and record source checks directly in Supabase.
            </span>
          ) : (
            <span>
              <strong>Demo/local mode (read-only registry)</strong> — changes are not saved to the live database; sign in as an admin (<code>profiles.role=admin</code>) to manage <code>public.sources</code> in Supabase.
              {isSupabaseSignedIn && (
                <> Signed-in account role: <strong>{userRole}</strong>.</>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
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

      {/* Header */}
      <div className="bg-[#F6E9E2] border border-[#E6E5DD] rounded-[18px] p-6 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-[13px] font-heading font-bold text-[#9E4E30]">
              Phase 6 · Discovery Engine Registry ({sources.length} sources)
            </p>
            <h1 className="mt-1 font-heading text-[26px] sm:text-[32px] font-extrabold text-[#252B27]">
              Official source registry
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start">
            {isLiveAdmin && (
              <>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>New source</span>
                </button>
                {sources.length === 0 && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleSyncBaseline}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#214C3A] bg-white hover:bg-[#E6EEE7] text-[#214C3A] font-heading text-[14px] font-semibold disabled:opacity-60"
                  >
                    <Database className="w-4 h-4" />
                    <span>Sync baseline sources</span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => onResetSources()}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isLiveAdmin ? 'Refresh from Supabase' : 'Reset check history'}</span>
            </button>
          </div>
        </div>

        <p className="bg-white border border-[#E6E5DD] rounded-[10px] p-3.5 text-[14px] font-medium text-[#252B27]">
          {isLiveAdmin
            ? 'Live Supabase registry: admins can create, update, deactivate, or record manual checks in public.sources. Scheduled read-only discovery runs in GitHub Actions (see docs/DISCOVERY.md).'
            : 'Demo / read-only registry: baseline official sources are displayed for transparency. Sign in as an admin (profiles.role = admin) to modify public.sources.'}
        </p>

        {/* Reliability Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#252B27]/85 pt-1">
          <span className="font-heading font-bold text-[#252B27]">Reliability tiers:</span>
          {(['A', 'B', 'C', 'D'] as SourceReliability[]).map((tier) => (
            <span key={tier}>
              <strong className="font-heading text-[#214C3A]">{tier}</strong>{' '}
              {RELIABILITY_DESCRIPTIONS[tier]}
            </span>
          ))}
        </div>
      </div>

      {/* Admin Create / Edit Source Form */}
      {showForm && isLiveAdmin && (
        <form
          onSubmit={handleSubmitSource}
          className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E6E5DD] pb-3">
            <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
              {editingSource ? `Edit source: ${editingSource.name}` : 'Add source to public.sources'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[13px] font-heading font-semibold text-[#737B74] hover:text-[#252B27]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="src-name" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Source name *
              </label>
              <input
                id="src-name"
                required
                disabled={Boolean(editingSource)}
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] disabled:bg-[#F7F5EF]"
              />
            </div>
            <div>
              <label htmlFor="src-org" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Organisation *
              </label>
              <input
                id="src-org"
                required
                value={formOrg}
                onChange={(e) => setFormOrg(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div>
              <label htmlFor="src-rel" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Reliability tier
              </label>
              <select
                id="src-rel"
                value={formReliability}
                onChange={(e) => setFormReliability(e.target.value as SourceReliability)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white"
              >
                {(['A', 'B', 'C', 'D'] as SourceReliability[]).map((tier) => (
                  <option key={tier} value={tier}>
                    {tier} — {RELIABILITY_DESCRIPTIONS[tier]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="src-freq" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Monitoring frequency
              </label>
              <input
                id="src-freq"
                required
                value={formFrequency}
                onChange={(e) => setFormFrequency(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="src-url" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Official URL (optional, https://...)
              </label>
              <input
                id="src-url"
                value={formUrl}
                onChange={(e) => setFormUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] font-heading text-[14px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-5 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] disabled:opacity-60 text-white font-heading text-[14px] font-semibold"
            >
              {isSaving ? 'Saving...' : editingSource ? 'Save source' : 'Create source'}
            </button>
          </div>
        </form>
      )}

      {/* Registry Cards / Table */}
      <section aria-labelledby="source-registry-heading" className="space-y-4">
        <h2 id="source-registry-heading" className="font-heading text-[20px] font-bold text-[#252B27]">
          Registered sources ({sources.length})
        </h2>

        {sources.length === 0 && isLiveAdmin && (
          <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 text-[14px] text-[#737B74] space-y-3">
            <p>
              <code>public.sources</code> currently has 0 rows in Supabase. Create a source above or sync the 39 baseline sources.
            </p>
          </div>
        )}

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-4 lg:hidden">
          {sources.map((src) => {
            const isInactive = src.healthStatus === 'Inactive' || src.isActive === false;
            const isBusy = busySourceId === src.id;
            return (
              <article
                key={src.id}
                className={`bg-white border border-[#E6E5DD] rounded-[14px] p-5 space-y-3 ${
                  isInactive ? 'opacity-75' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-medium text-[#737B74]">
                      {src.type} · {src.country} · Reliability {src.reliability} (
                      {RELIABILITY_DESCRIPTIONS[src.reliability]})
                    </p>
                    <h3 className="mt-0.5 font-heading text-[17px] font-bold text-[#252B27]">
                      {src.name}
                    </h3>
                    <p className="text-[13px] text-[#737B74]">{src.organisation}</p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-[8px] border text-[12px] font-heading font-semibold whitespace-nowrap ${healthStyle(
                      src.healthStatus
                    )}`}
                  >
                    {src.healthStatus}
                  </span>
                </div>

                <div className="text-[13px] space-y-1.5 pt-2 border-t border-[#E6E5DD]">
                  <div>
                    <span className="text-[#737B74]">Official URL: </span>
                    {src.officialHref ? (
                      <a
                        href={src.officialHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#214C3A] font-medium hover:underline inline-flex items-center gap-1"
                      >
                        <span>{src.officialUrlDisplay}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="font-medium text-[#252B27]">{src.officialUrlDisplay}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-[#737B74]">Frequency: </span>
                    <span className="font-medium text-[#252B27]">
                      {src.monitoringFrequencyTarget}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737B74]">Last checked: </span>
                    <span className="font-medium text-[#252B27] tabular-nums">{src.lastChecked}</span>
                  </div>
                  <div>
                    <span className="text-[#737B74]">Last change: </span>
                    <span className="font-medium text-[#252B27]">{src.lastChange}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleCheckNow(src)}
                    className="flex-1 min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] disabled:opacity-60 text-white font-heading text-[14px] font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Check now</span>
                  </button>
                  {isLiveAdmin && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => openEditForm(src)}
                        className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleActive(src)}
                        className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[#9E4E30] font-heading text-[13px] font-semibold inline-flex items-center gap-1"
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{isInactive ? 'Reactivate' : 'Deactivate'}</span>
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden lg:block bg-white border border-[#E6E5DD] rounded-[18px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="bg-[#F7F5EF] border-b border-[#E6E5DD] font-heading text-[#737B74]">
                  <th className="p-4 font-bold">Source &amp; Organisation</th>
                  <th className="p-4 font-bold">Type &amp; Country</th>
                  <th className="p-4 font-bold">Reliability</th>
                  <th className="p-4 font-bold">Official URL</th>
                  <th className="p-4 font-bold">Frequency</th>
                  <th className="p-4 font-bold">Last Checked &amp; Change</th>
                  <th className="p-4 font-bold">Health</th>
                  <th className="p-4 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5DD]">
                {sources.map((src) => {
                  const isInactive = src.healthStatus === 'Inactive' || src.isActive === false;
                  const isBusy = busySourceId === src.id;
                  return (
                    <tr key={src.id} className={`hover:bg-[#F7F5EF]/50 ${isInactive ? 'opacity-75' : ''}`}>
                      <td className="p-4 align-top">
                        <p className="font-heading font-bold text-[#252B27] text-[14px]">
                          {src.name}
                        </p>
                        <p className="text-[12px] text-[#737B74] mt-0.5">{src.organisation}</p>
                      </td>
                      <td className="p-4 align-top">
                        <p className="font-medium text-[#252B27]">{src.type}</p>
                        <p className="text-[12px] text-[#737B74] mt-0.5">{src.country}</p>
                      </td>
                      <td className="p-4 align-top">
                        <span className="font-heading font-bold text-[#214C3A]">
                          {src.reliability}
                        </span>
                        <p className="text-[12px] text-[#737B74]">
                          {RELIABILITY_DESCRIPTIONS[src.reliability]}
                        </p>
                      </td>
                      <td className="p-4 align-top max-w-[200px]">
                        {src.officialHref ? (
                          <a
                            href={src.officialHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#214C3A] font-medium hover:underline inline-flex items-center gap-1"
                          >
                            <Globe className="w-3.5 h-3.5 shrink-0" />
                            <span>{src.officialUrlDisplay}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="text-[#252B27]">{src.officialUrlDisplay}</span>
                        )}
                      </td>
                      <td className="p-4 align-top text-[#252B27]">
                        <span className="block font-medium">{src.monitoringFrequencyTarget}</span>
                      </td>
                      <td className="p-4 align-top">
                        <p className="font-medium text-[#252B27] tabular-nums">{src.lastChecked}</p>
                        <p className="text-[12px] text-[#737B74] mt-0.5">{src.lastChange}</p>
                      </td>
                      <td className="p-4 align-top">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-[8px] border text-[12px] font-heading font-semibold whitespace-nowrap ${healthStyle(
                            src.healthStatus
                          )}`}
                        >
                          {src.healthStatus}
                        </span>
                      </td>
                      <td className="p-4 align-top text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCheckNow(src)}
                            className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] disabled:opacity-60 text-white font-heading text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Check now</span>
                          </button>
                          {isLiveAdmin && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openEditForm(src)}
                                className="min-h-[38px] px-2.5 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[12px] font-semibold inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleActive(src)}
                                className="min-h-[38px] px-2.5 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F6E9E2] text-[#9E4E30] font-heading text-[12px] font-semibold inline-flex items-center gap-1"
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>{isInactive ? 'Activate' : 'Deactivate'}</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Discovery Queue Log */}
      <section
        aria-labelledby="discovery-queue-heading"
        className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E6E5DD]">
          <div>
            <h2
              id="discovery-queue-heading"
              className="font-heading text-[20px] font-bold text-[#252B27]"
            >
              Discovery Queue ({discoveryQueue.length})
            </h2>
            <p className="text-[13px] text-[#737B74]">
              Manual checks recorded in this session.
            </p>
          </div>
        </div>

        {discoveryQueue.length > 0 ? (
          <ul className="divide-y divide-[#E6E5DD]">
            {discoveryQueue.map((entry) => {
              const isChange = entry.result === 'Change found — sent to review';
              return (
                <li
                  key={entry.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5">
                    {isChange ? (
                      <AlertCircle className="w-4 h-4 text-[#B7791F] mt-0.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#287A52] mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className="font-heading text-[14px] font-bold text-[#252B27]">
                        {entry.sourceName}
                      </p>
                      <p className="text-[13px] text-[#737B74] inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{entry.checkedAt}</span>
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-[8px] border text-[12px] font-heading font-semibold self-start sm:self-center ${
                      isChange
                        ? 'bg-[#F6E9E2] border-[#B7791F]/30 text-[#B7791F]'
                        : 'bg-[#E6EEE7] border-[#287A52]/25 text-[#287A52]'
                    }`}
                  >
                    {entry.result}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-[14px] text-[#737B74]">
            No checks run yet. Tap &ldquo;Check now&rdquo; on any source above to record a check.
          </p>
        )}
      </section>
    </div>
  );
}
