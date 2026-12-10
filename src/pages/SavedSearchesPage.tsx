import { ArrowLeft, Bookmark, ExternalLink, Trash2 } from 'lucide-react';
import {
  ExploreFilters,
  Opportunity,
  OpportunityActivity,
  PageRoute,
  SavedSearch,
  StudentProfile,
} from '../types';
import { filterAndSortOpportunities } from '../utils/filtering';

interface SavedSearchesPageProps {
  savedSearches: SavedSearch[];
  opportunities: Opportunity[];
  profile: StudentProfile;
  activity: Record<string, OpportunityActivity>;
  onApplySavedSearch: (search: SavedSearch) => void;
  onDeleteSavedSearch: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function formatSavedSearchSummary(filters: ExploreFilters): string {
  const parts: string[] = [];
  if (filters.query.trim()) parts.push(`Query: "${filters.query.trim()}"`);
  if (filters.category !== 'All') parts.push(filters.category);
  if (filters.feed !== 'all') parts.push(`Feed: ${filters.feed.replace(/_/g, ' ')}`);
  if (filters.location !== 'All') parts.push(filters.location);
  if (filters.funding !== 'All') parts.push(filters.funding);
  if (filters.level !== 'All') parts.push(filters.level);
  if (filters.field !== 'All') parts.push(filters.field);
  if (filters.deadline !== 'All') parts.push(filters.deadline);
  if (filters.verification !== 'All') parts.push(filters.verification);
  return parts.length > 0 ? parts.join(' · ') : 'All listings (no extra filters)';
}

export function SavedSearchesPage({
  savedSearches,
  opportunities,
  profile,
  activity,
  onApplySavedSearch,
  onDeleteSavedSearch,
  onNavigate,
}: SavedSearchesPageProps) {
  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-6 max-w-[920px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('notifications')}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 -ml-3 rounded-[10px] text-[14px] font-heading font-semibold text-[#214C3A] hover:bg-[#E6EEE7]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Notifications</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[13px] font-semibold"
        >
          New search in Explore
        </button>
      </div>

      <div>
        <h1 className="font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
          Saved searches ({savedSearches.length})
        </h1>
        <p className="mt-1.5 text-[15px] text-[#737B74]">
          Each saved search recalculates live matching opportunities from verified listings stored
          in your browser.
        </p>
      </div>

      {savedSearches.length > 0 ? (
        <div className="space-y-4">
          {savedSearches.map((search) => {
            const matchCount = filterAndSortOpportunities(
              opportunities,
              search.filters,
              profile,
              activity
            ).length;

            return (
              <article
                key={search.id}
                className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
                      {search.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-[8px] bg-[#E6EEE7] text-[#214C3A] text-[12px] font-heading font-bold tabular-nums">
                      {matchCount === 1 ? '1 match right now' : `${matchCount} matches right now`}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#737B74]">
                    {formatSavedSearchSummary(search.filters)}
                  </p>
                  <p className="text-[12px] text-[#737B74]">Saved on {search.createdAt}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onApplySavedSearch(search)}
                    className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
                  >
                    <span>Open in Explore</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedSearch(search.id)}
                    aria-label={`Delete saved search ${search.name}`}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#C44D4D] hover:bg-[#F6E9E2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-8 text-center space-y-3">
          <Bookmark className="w-8 h-8 text-[#737B74] mx-auto" />
          <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
            No saved searches yet
          </h2>
          <p className="text-[14px] text-[#737B74] max-w-[460px] mx-auto">
            Set your preferred filters on Explore and click &ldquo;Save this search&rdquo; to track
            matching opportunities here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="mt-2 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] text-white font-heading text-[14px] font-semibold"
          >
            Go to Explore
          </button>
        </div>
      )}
    </div>
  );
}
