import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import {
  ExploreFilters,
  Opportunity,
  OpportunityCategory,
  StudentProfile,
} from '../types';
import { ORGANISATIONS_TO_FOLLOW } from '../data/opportunities';
import { DEFAULT_FILTERS, filterAndSortOpportunities } from '../utils/filtering';
import { OpportunityCard } from '../components/OpportunityCard';
import { OrganisationFollowCard } from '../components/OrganisationFollowCard';

interface ExplorePageProps {
  mode: 'explore' | 'scholarships' | 'internships';
  opportunities: Opportunity[];
  filters: ExploreFilters;
  onChangeFilters: (next: ExploreFilters) => void;
  savedIds: string[];
  followedOrgIds: string[];
  profile: StudentProfile;
  onToggleSave: (id: string) => void;
  onToggleFollowOrg: (orgId: string) => void;
  onOpenDetail: (id: string) => void;
}

const CATEGORIES: ('All' | OpportunityCategory)[] = [
  'All',
  'Internships',
  'Scholarships',
  'Jobs',
  'Research',
  'Training',
  'Competitions',
];

const LOCATIONS = ['All', 'Ethiopia', 'Kenya', 'France', 'United Kingdom', 'Global'];
const ARRANGEMENTS = ['All', 'On-site', 'Hybrid', 'Remote'];
const FUNDING_OPTIONS = ['All', 'Fully funded', 'Check official site'];
const EXPERIENCE_OPTIONS = [
  'All',
  'Academic merit',
  '2+ years work experience',
  'Check official site',
];
const LEVELS = ['All', 'Undergraduate', "Master's", 'PhD'];
const FIELDS = [
  'All',
  'Software Engineering',
  'Cybersecurity',
  'Data Science',
  'Cloud Computing',
  'Business and Finance',
  'Engineering',
  'Public Policy',
  'Environmental Health',
  'Agriculture',
];
const DEADLINE_OPTIONS = [
  'All',
  'Open / Closing soon',
  'Unconfirmed / Check official site',
  'Closed / Historical',
];
const VERIFICATION_OPTIONS = ['All', 'Verified', 'Verification pending'];

export function ExplorePage({
  mode,
  opportunities,
  filters,
  onChangeFilters,
  savedIds,
  followedOrgIds,
  profile,
  onToggleSave,
  onToggleFollowOrg,
  onOpenDetail,
}: ExplorePageProps) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [isLoadingSkeleton, setIsLoadingSkeleton] = useState(false);

  // Brief non-blocking skeleton flash when query or filters change
  useEffect(() => {
    setIsLoadingSkeleton(true);
    const timer = window.setTimeout(() => {
      setIsLoadingSkeleton(false);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [
    filters.query,
    filters.category,
    filters.location,
    filters.arrangement,
    filters.funding,
    filters.experience,
    filters.level,
    filters.field,
    filters.deadline,
    filters.verification,
    filters.sortBy,
  ]);

  const results = useMemo(
    () => filterAndSortOpportunities(opportunities, filters, profile),
    [opportunities, filters, profile]
  );

  // Match Organisations to follow when relevant (Internships, All, or matching search/field)
  const matchingOrgs = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return ORGANISATIONS_TO_FOLLOW.filter((org) => {
      if (filters.location !== 'All' && filters.location !== 'Ethiopia') return false;
      if (filters.field !== 'All') {
        const target = filters.field.toLowerCase();
        if (!org.fields.some((f) => f.toLowerCase().includes(target))) return false;
      }
      if (q) {
        const inName = org.name.toLowerCase().includes(q);
        const inSector = org.sector.toLowerCase().includes(q);
        const inFields = org.fields.some((f) => f.toLowerCase().includes(q));
        if (!inName && !inSector && !inFields) return false;
      }
      return true;
    });
  }, [filters.query, filters.location, filters.field]);

  const showOrganisationsSection =
    mode === 'internships' || filters.category === 'Internships' || filters.category === 'All';

  const activeFilterChips: { key: keyof ExploreFilters; label: string }[] = [];
  if (filters.query.trim()) activeFilterChips.push({ key: 'query', label: `Search: "${filters.query.trim()}"` });
  if (filters.category !== 'All') activeFilterChips.push({ key: 'category', label: `Type: ${filters.category}` });
  if (filters.location !== 'All') activeFilterChips.push({ key: 'location', label: `Location: ${filters.location}` });
  if (filters.arrangement !== 'All') activeFilterChips.push({ key: 'arrangement', label: `Mode: ${filters.arrangement}` });
  if (filters.funding !== 'All') activeFilterChips.push({ key: 'funding', label: `Funding: ${filters.funding}` });
  if (filters.experience !== 'All') activeFilterChips.push({ key: 'experience', label: `Experience: ${filters.experience}` });
  if (filters.level !== 'All') activeFilterChips.push({ key: 'level', label: `Level: ${filters.level}` });
  if (filters.field !== 'All') activeFilterChips.push({ key: 'field', label: `Field: ${filters.field}` });
  if (filters.deadline !== 'All') activeFilterChips.push({ key: 'deadline', label: `Deadline: ${filters.deadline}` });
  if (filters.verification !== 'All') activeFilterChips.push({ key: 'verification', label: `Status: ${filters.verification}` });

  const removeFilter = (key: keyof ExploreFilters) => {
    if (key === 'query') {
      onChangeFilters({ ...filters, query: '' });
    } else {
      onChangeFilters({ ...filters, [key]: 'All' });
    }
  };

  const clearAllFilters = () => {
    onChangeFilters({
      ...DEFAULT_FILTERS,
      category: mode === 'scholarships' ? 'Scholarships' : mode === 'internships' ? 'Internships' : 'All',
    });
  };

  const pageTitle =
    mode === 'scholarships'
      ? 'Global & Regional Scholarships'
      : mode === 'internships'
        ? 'Internships & Ethiopian Organisations to Follow'
        : 'Explore Opportunities';

  const pageSubtitle =
    mode === 'scholarships'
      ? 'Verified scholarships open to Ethiopian university students, plus unconfirmed annual cycles and closed historical calls.'
      : mode === 'internships'
        ? 'We never publish unverified or invented internship roles. Follow verified Ethiopian organisations below to be alerted when roles open.'
        : 'Search scholarships, follow Ethiopian employers, and filter by location, funding, study level, and verification status.';

  const renderFilterControls = () => (
    <div className="space-y-4">
      <div>
        <label htmlFor="filter-location" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Location
        </label>
        <select
          id="filter-location"
          value={filters.location}
          onChange={(e) => onChangeFilters({ ...filters, location: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {LOCATIONS.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-type" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Type
        </label>
        <select
          id="filter-type"
          value={filters.category}
          onChange={(e) =>
            onChangeFilters({
              ...filters,
              category: e.target.value as ExploreFilters['category'],
            })
          }
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-arrangement" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Remote / Hybrid / On-site
        </label>
        <select
          id="filter-arrangement"
          value={filters.arrangement}
          onChange={(e) => onChangeFilters({ ...filters, arrangement: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {ARRANGEMENTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-funding" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Funding
        </label>
        <select
          id="filter-funding"
          value={filters.funding}
          onChange={(e) => onChangeFilters({ ...filters, funding: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {FUNDING_OPTIONS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-experience" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Experience
        </label>
        <select
          id="filter-experience"
          value={filters.experience}
          onChange={(e) => onChangeFilters({ ...filters, experience: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {EXPERIENCE_OPTIONS.map((exp) => (
            <option key={exp} value={exp}>
              {exp}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-level" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Level
        </label>
        <select
          id="filter-level"
          value={filters.level}
          onChange={(e) => onChangeFilters({ ...filters, level: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-field" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Field
        </label>
        <select
          id="filter-field"
          value={filters.field}
          onChange={(e) => onChangeFilters({ ...filters, field: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {FIELDS.map((fld) => (
            <option key={fld} value={fld}>
              {fld}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-deadline" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Deadline
        </label>
        <select
          id="filter-deadline"
          value={filters.deadline}
          onChange={(e) => onChangeFilters({ ...filters, deadline: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {DEADLINE_OPTIONS.map((dl) => (
            <option key={dl} value={dl}>
              {dl}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-verification" className="block text-[13px] font-heading font-semibold text-[#252B27] mb-1.5">
          Verification
        </label>
        <select
          id="filter-verification"
          value={filters.verification}
          onChange={(e) => onChangeFilters({ ...filters, verification: e.target.value })}
          className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
        >
          {VERIFICATION_OPTIONS.map((ver) => (
            <option key={ver} value={ver}>
              {ver}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="pt-6 sm:pt-8 pb-12 space-y-6">
      {/* Page header */}
      <div className="max-w-[760px]">
        <h1 className="font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27] leading-tight">
          {pageTitle}
        </h1>
        <p className="mt-2 text-[15px] text-[#737B74] leading-relaxed">{pageSubtitle}</p>
      </div>

      {/* Search & Category Selector */}
      <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-[#737B74] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="explore-search-input" className="sr-only">
              Search opportunities by title, organisation, field, or skills
            </label>
            <input
              id="explore-search-input"
              type="text"
              value={filters.query}
              onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
              placeholder="Search title, organisation, field, or skills..."
              className="w-full min-h-[46px] pl-11 pr-10 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[15px] text-[#252B27] placeholder:text-[#737B74] focus:bg-white focus:outline-2 focus:outline-[#214C3A]"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => onChangeFilters({ ...filters, query: '' })}
                aria-label="Clear search text"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#737B74] hover:text-[#252B27]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] font-heading text-[14px] font-semibold text-[#252B27]"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>
        </div>

        {/* Category segmented buttons */}
        <div
          role="group"
          aria-label="Category filter"
          className="flex flex-wrap items-center gap-2"
        >
          {CATEGORIES.map((cat) => {
            const active = filters.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChangeFilters({ ...filters, category: cat })}
                className={`min-h-[40px] px-3.5 py-2 rounded-[10px] font-heading text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#214C3A] text-white'
                    : 'bg-[#F7F5EF] hover:bg-[#E6EEE7] text-[#252B27] border border-[#E6E5DD]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main grid: Left filters (desktop) + Results */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
        <aside
          aria-label="Opportunity filters"
          className="hidden lg:block bg-white border border-[#E6E5DD] rounded-[14px] p-5 sticky top-20"
        >
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E6E5DD]">
            <h2 className="font-heading text-[16px] font-bold text-[#252B27]">Filters</h2>
            {activeFilterChips.length > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          {renderFilterControls()}
        </aside>

        {/* Results column */}
        <div className="space-y-5 min-w-0">
          {/* Active filter chips + Sort + Count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[14px] font-medium text-[#252B27] tabular-nums">
              {results.length === 1 ? '1 verified or tracked opportunity' : `${results.length} opportunities`}
              {showOrganisationsSection && matchingOrgs.length > 0
                ? ` · ${matchingOrgs.length} organisations to follow`
                : ''}
            </p>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-[13px] text-[#737B74] whitespace-nowrap">
                Sort by
              </label>
              <select
                id="sort-select"
                value={filters.sortBy}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    sortBy: e.target.value as ExploreFilters['sortBy'],
                  })
                }
                className="min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] font-medium text-[#252B27]"
              >
                <option value="best_match">Best match</option>
                <option value="latest_published">Latest published</option>
                <option value="recently_discovered">Recently discovered</option>
                <option value="deadline_soonest">Deadline soonest</option>
              </select>
            </div>
          </div>

          {activeFilterChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeFilterChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => removeFilter(chip.key)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] text-[13px] font-medium hover:bg-[#214C3A] hover:text-white transition-colors"
                >
                  <span>{chip.label}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[36px] px-2.5 text-[13px] font-heading font-semibold text-[#D47A58] hover:underline"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Skeleton loading state */}
          {isLoadingSkeleton ? (
            <div className="space-y-4" aria-label="Loading opportunities">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 animate-pulse space-y-3"
                >
                  <div className="h-4 w-48 bg-[#E6E5DD] rounded" />
                  <div className="h-6 w-3/4 bg-[#E6E5DD] rounded" />
                  <div className="h-4 w-full bg-[#F7F5EF] rounded" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Results list */}
              {results.length > 0 ? (
                <div className="space-y-4">
                  {results.map((opp) => (
                    <OpportunityCard
                      key={opp.id}
                      opportunity={opp}
                      isSaved={savedIds.includes(opp.id)}
                      onToggleSave={onToggleSave}
                      onOpenDetail={onOpenDetail}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-8 text-center">
                  <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
                    {filters.category === 'Internships'
                      ? 'No verified open internships right now.'
                      : 'Nothing matches these filters yet.'}
                  </h2>
                  <p className="mt-2 text-[14px] text-[#737B74] max-w-[480px] mx-auto">
                    {filters.category === 'Internships'
                      ? 'Internship Compass only lists verified roles with confirmed official links. Follow Ethiopian employers below to get alerted when new internships open.'
                      : 'Try removing one or more filters or clearing your search query.'}
                  </p>
                  {filters.category !== 'Internships' && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="mt-5 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}

              {/* Organisations to follow section */}
              {showOrganisationsSection && matchingOrgs.length > 0 && (
                <section aria-labelledby="orgs-follow-heading" className="pt-6 space-y-4">
                  <div className="border-t border-[#E6E5DD] pt-6">
                    <h2
                      id="orgs-follow-heading"
                      className="font-heading text-[20px] font-bold text-[#252B27]"
                    >
                      Organisations to follow
                    </h2>
                    <p className="mt-1 text-[14px] text-[#737B74]">
                      No verified open internship from these Ethiopian organisations right now.
                      Follow any organisation to keep track of future openings.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {matchingOrgs.map((org) => (
                      <OrganisationFollowCard
                        key={org.id}
                        org={org}
                        isFollowing={followedOrgIds.includes(org.id)}
                        onToggleFollow={onToggleFollowOrg}
                      />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Filters drawer"
        >
          <div className="bg-white w-full max-w-[360px] h-full flex flex-col">
            <div className="px-5 py-4 border-b border-[#E6E5DD] flex items-center justify-between">
              <h2 className="font-heading text-[18px] font-bold text-[#252B27]">Filter results</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD]"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">{renderFilterControls()}</div>

            <div className="p-4 border-t border-[#E6E5DD] flex items-center gap-3 bg-[#F7F5EF]">
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-white font-heading text-[14px] font-semibold text-[#252B27]"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#214C3A] text-white font-heading text-[14px] font-semibold"
              >
                Show {results.length} results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
