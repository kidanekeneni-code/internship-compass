import { ExternalLink, X, ArrowLeft, Scale } from 'lucide-react';
import { Opportunity, PageRoute, StudentProfile } from '../types';
import { computeDeadlineInfo } from '../data/opportunities';
import { evaluateOpportunityMatch } from '../utils/matching';

interface ComparePageProps {
  opportunities: Opportunity[];
  compareIds: string[];
  profile: StudentProfile;
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onOpenDetail: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function ComparePage({
  opportunities,
  compareIds,
  profile,
  onToggleCompare,
  onClearCompare,
  onOpenDetail,
  onNavigate,
}: ComparePageProps) {
  const scholarships = opportunities.filter(
    (o) =>
      o.category === 'Scholarships' &&
      o.adminStatus !== 'Draft' &&
      o.adminStatus !== 'Rejected'
  );

  const selected = compareIds
    .map((id) => scholarships.find((s) => s.id === id))
    .filter((s): s is Opportunity => Boolean(s));

  const unselected = scholarships.filter((s) => !compareIds.includes(s.id));

  return (
    <div className="pt-6 sm:pt-8 pb-28 sm:pb-24 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('scholarships')}
            className="inline-flex items-center gap-1.5 min-h-[36px] text-[14px] font-heading font-semibold text-[#214C3A] hover:underline mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to scholarships</span>
          </button>
          <h1 className="font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
            Compare scholarships
          </h1>
          <p className="mt-1 text-[15px] text-[#737B74]">
            Side-by-side comparison of up to 3 scholarships. Selection is saved locally in your
            browser.
          </p>
        </div>

        {selected.length > 0 && (
          <button
            type="button"
            onClick={onClearCompare}
            className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold self-start"
          >
            Clear selection
          </button>
        )}
      </div>

      {/* Quick add selector when < 3 selected */}
      {selected.length < 3 && unselected.length > 0 && (
        <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label htmlFor="add-compare-select" className="text-[14px] font-medium text-[#252B27]">
            Add a scholarship to compare ({selected.length}/3 selected):
          </label>
          <select
            id="add-compare-select"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onToggleCompare(e.target.value);
                e.target.value = '';
              }
            }}
            className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[14px] text-[#252B27] max-w-full sm:max-w-[400px]"
          >
            <option value="" disabled>
              Select a scholarship...
            </option>
            {unselected.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {selected.length === 0 ? (
        <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-8 text-center">
          <Scale className="w-8 h-8 text-[#214C3A] mx-auto mb-3" />
          <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
            No scholarships selected to compare yet
          </h2>
          <p className="mt-2 text-[14px] text-[#737B74] max-w-[460px] mx-auto">
            Click &ldquo;Compare&rdquo; on up to 3 scholarship cards or pick from the dropdown
            above to view funding, level, eligibility, and deadlines side by side.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('scholarships')}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] text-white font-heading text-[14px] font-semibold"
          >
            Browse Scholarships
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E6E5DD] rounded-[18px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E6E5DD] bg-[#F7F5EF]">
                  <th className="p-4 font-heading text-[13px] font-bold text-[#737B74] w-[170px] align-top">
                    Criteria
                  </th>
                  {selected.map((s) => (
                    <th key={s.id} className="p-4 align-top min-w-[220px]">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[12px] font-medium text-[#737B74]">{s.org}</p>
                          <button
                            type="button"
                            onClick={() => onOpenDetail(s.id)}
                            className="mt-1 text-left font-heading text-[16px] font-bold text-[#252B27] hover:text-[#214C3A]"
                          >
                            {s.title}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onToggleCompare(s.id)}
                          aria-label={`Remove ${s.title} from comparison`}
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-[8px] border border-[#E6E5DD] bg-white text-[#737B74] hover:text-[#C44D4D] shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E5DD] text-[14px]">
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">
                    Funding coverage
                  </th>
                  {selected.map((s) => (
                    <td key={s.id} className="p-4 text-[#252B27] align-top">
                      {s.funding}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">Level</th>
                  {selected.map((s) => (
                    <td key={s.id} className="p-4 text-[#252B27] align-top">
                      {s.level}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">Field</th>
                  {selected.map((s) => (
                    <td key={s.id} className="p-4 text-[#252B27] align-top">
                      {s.fields.join(', ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">
                    Country
                  </th>
                  {selected.map((s) => (
                    <td key={s.id} className="p-4 text-[#252B27] align-top">
                      {s.country} ({s.location})
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">
                    Duration
                  </th>
                  {selected.map((s) => (
                    <td key={s.id} className="p-4 text-[#252B27] align-top">
                      {s.duration}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">
                    Deadline
                  </th>
                  {selected.map((s) => {
                    const dl = computeDeadlineInfo(s);
                    return (
                      <td key={s.id} className="p-4 align-top">
                        <p className="font-medium text-[#252B27] tabular-nums">{dl.badgeText}</p>
                        <p className="text-[13px] text-[#737B74] mt-0.5">{s.deadlineDisplay}</p>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">
                    Eligibility
                  </th>
                  {selected.map((s) => {
                    const m = evaluateOpportunityMatch(s, profile);
                    return (
                      <td key={s.id} className="p-4 align-top space-y-1.5">
                        <p className="font-heading font-bold text-[#214C3A]">
                          {m.eligibilityStatus}
                        </p>
                        <p className="text-[13px] text-[#252B27]">{s.eligibleNationalities}</p>
                        {m.hasProfile && (
                          <p className="text-[12px] text-[#737B74]">{m.eligibilityReason}</p>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th className="p-4 font-heading font-semibold text-[#737B74] align-top">
                    Official link
                  </th>
                  {selected.map((s) => (
                    <td key={s.id} className="p-4 align-top">
                      <a
                        href={s.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[13px] font-semibold whitespace-nowrap"
                      >
                        <span>Official website</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
