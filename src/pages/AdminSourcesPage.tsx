import {
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Clock,
  Globe,
  RotateCcw,
} from 'lucide-react';
import {
  DataSourceInfo,
  DiscoveryCheckLog,
  DiscoveryCheckResult,
  Opportunity,
  PageRoute,
  SourceReliability,
  SourceRegistryItem,
} from '../types';
import { INITIAL_OPPORTUNITIES } from '../data/opportunities';
import { BACKEND_STATUS_MESSAGES, getBackendStatus } from '../lib/backendStatus';

interface AdminSourcesPageProps {
  sources: SourceRegistryItem[];
  discoveryQueue: DiscoveryCheckLog[];
  opportunities: Opportunity[];
  dataSource?: DataSourceInfo;
  onRunSourceCheck: (
    sourceId: string,
    result: DiscoveryCheckResult,
    checkedAtLabel: string
  ) => void;
  onResetSources: () => void;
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
  onRunSourceCheck,
  onResetSources,
  onNavigate,
}: AdminSourcesPageProps) {
  const handleCheckNow = (source: SourceRegistryItem) => {
    const checkedAt = formatCheckTimestamp();

    // Check honestly whether any local listing linked to this source was edited away from its baseline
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

    onRunSourceCheck(source.id, result, checkedAt);
  };

  const healthStyle = (status: SourceRegistryItem['healthStatus']) => {
    if (status === 'Healthy') return 'text-[#287A52] bg-[#E6EEE7] border-[#287A52]/25';
    if (status === 'Needs attention') return 'text-[#B7791F] bg-[#F6E9E2] border-[#B7791F]/30';
    return 'text-[#737B74] bg-[#F7F5EF] border-[#E6E5DD]';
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

      {/* Backend Status Banner */}
      {(() => {
        const backendStatus = getBackendStatus();
        const isLiveSupabase = backendStatus.connected && dataSource?.source === 'supabase';
        const statusLabel = isLiveSupabase
          ? BACKEND_STATUS_MESSAGES.connected
          : BACKEND_STATUS_MESSAGES.demo;
        const dataSourceNote = isLiveSupabase
          ? `Data source: Supabase (${dataSource.orgCount} organisations, ${dataSource.oppCount} opportunities)`
          : 'Data source: local demo data';

        return (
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
        );
      })()}

      {/* Header & Exact Demo Notice */}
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
          <button
            type="button"
            onClick={onResetSources}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold self-start"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset check history</span>
          </button>
        </div>

        <p className="bg-white border border-[#E6E5DD] rounded-[10px] p-3.5 text-[14px] font-medium text-[#252B27]">
          Demo discovery: in this build checks run when an admin taps Check now. Automatic
          scheduled checks need the Supabase backend (Phase 6 full build).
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

      {/* Desktop / Tablet Registry Table */}
      <section aria-labelledby="source-registry-heading" className="space-y-4">
        <h2 id="source-registry-heading" className="font-heading text-[20px] font-bold text-[#252B27]">
          Registered sources ({sources.length})
        </h2>

        {/* Mobile Cards (avoid cramped horizontal scrolling on narrow phones) */}
        <div className="grid grid-cols-1 gap-4 lg:hidden">
          {sources.map((src) => (
            <article
              key={src.id}
              className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 space-y-3"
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
                  <span className="text-[#737B74]">TARGET frequency: </span>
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

              <button
                type="button"
                onClick={() => handleCheckNow(src)}
                className="w-full min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Check now</span>
              </button>
            </article>
          ))}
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
                  <th className="p-4 font-bold">TARGET Frequency</th>
                  <th className="p-4 font-bold">Last Checked &amp; Change</th>
                  <th className="p-4 font-bold">Health</th>
                  <th className="p-4 font-bold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5DD]">
                {sources.map((src) => (
                  <tr key={src.id} className="hover:bg-[#F7F5EF]/50">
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
                      <span className="text-[11px] text-[#737B74]">Target only (manual demo)</span>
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
                      <button
                        type="button"
                        onClick={() => handleCheckNow(src)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Check now</span>
                      </button>
                    </td>
                  </tr>
                ))}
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
              Checks recorded locally when an admin taps Check now.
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
            No checks run yet. Tap &ldquo;Check now&rdquo; on any source above to record a check
            in the Discovery Queue.
          </p>
        )}
      </section>
    </div>
  );
}
