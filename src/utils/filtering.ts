import {
  ExploreFilters,
  FeedTab,
  Opportunity,
  OpportunityActivity,
  StudentProfile,
} from '../types';
import { computeDeadlineInfo } from '../data/opportunities';
import { evaluateOpportunityMatch, hasActiveProfile } from './matching';

export const DEFAULT_FILTERS: ExploreFilters = {
  query: '',
  category: 'All',
  feed: 'all',
  location: 'All',
  arrangement: 'All',
  funding: 'All',
  experience: 'All',
  level: 'All',
  field: 'All',
  deadline: 'All',
  verification: 'All',
  sortBy: 'best_match',
};

export function applyFeedFilterAndOrder(
  opportunities: Opportunity[],
  feed: FeedTab,
  profile: StudentProfile,
  activity: Record<string, OpportunityActivity>
): Opportunity[] {
  const visible = opportunities.filter(
    (opp) => opp.adminStatus !== 'Draft' && opp.adminStatus !== 'Rejected'
  );

  if (feed === 'all') {
    return visible;
  }

  if (feed === 'recommended') {
    if (!hasActiveProfile(profile)) {
      return visible;
    }
    return [...visible].sort((a, b) => {
      const mA = evaluateOpportunityMatch(a, profile);
      const mB = evaluateOpportunityMatch(b, profile);
      const gateRank = (status: string) =>
        status === 'Eligible'
          ? 0
          : status === 'Needs confirmation'
            ? 1
            : status === 'Unknown'
              ? 2
              : 3;
      const rA = gateRank(mA.eligibilityStatus);
      const rB = gateRank(mB.eligibilityStatus);
      if (rA !== rB) return rA - rB;
      return (mB.score ?? 0) - (mA.score ?? 0);
    });
  }

  if (feed === 'latest_discoveries') {
    return [...visible].sort((a, b) => {
      if (a.discoveredDate !== b.discoveredDate) {
        return b.discoveredDate.localeCompare(a.discoveredDate);
      }
      const dlA = computeDeadlineInfo(a);
      const dlB = computeDeadlineInfo(b);
      if (dlA.isClosed !== dlB.isClosed) return dlA.isClosed ? 1 : -1;
      return a.title.localeCompare(b.title);
    });
  }

  if (feed === 'recently_published') {
    return [...visible].sort((a, b) => {
      const hasPubA = a.publishedDate !== 'Check official site';
      const hasPubB = b.publishedDate !== 'Check official site';
      if (hasPubA !== hasPubB) return hasPubA ? -1 : 1;
      if (hasPubA && hasPubB && a.publishedDate !== b.publishedDate) {
        return b.publishedDate.localeCompare(a.publishedDate);
      }
      // Tie-break by verification status then title so feed order differs cleanly from Latest Discoveries
      if (a.verificationStatus !== b.verificationStatus) {
        return a.verificationStatus === 'Verified' ? -1 : 1;
      }
      return a.org.localeCompare(b.org);
    });
  }

  if (feed === 'hot_trending') {
    const withActivity = visible
      .map((opp) => {
        const act = activity[opp.id];
        const total = (act?.saves || 0) * 2 + (act?.views || 0);
        return { opp, total, last: act?.lastActivityAt || 0 };
      })
      .filter((item) => item.total > 0)
      .sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return b.last - a.last;
      });
    return withActivity.map((item) => item.opp);
  }

  if (feed === 'closing_soon') {
    return visible
      .map((opp) => ({ opp, dl: computeDeadlineInfo(opp) }))
      .filter((item) => !item.dl.isClosed && !item.dl.isUnconfirmed && item.dl.daysLeft !== null)
      .sort((a, b) => (a.dl.daysLeft ?? 999) - (b.dl.daysLeft ?? 999))
      .map((item) => item.opp);
  }

  if (feed === 'fully_funded') {
    return visible.filter((opp) => opp.fundingType === 'Fully funded');
  }

  if (feed === 'closed_historical') {
    return visible.filter((opp) => computeDeadlineInfo(opp).isClosed);
  }

  return visible;
}

export function filterAndSortOpportunities(
  opportunities: Opportunity[],
  filters: ExploreFilters,
  profile: StudentProfile,
  activity: Record<string, OpportunityActivity> = {}
): Opportunity[] {
  const q = filters.query.trim().toLowerCase();

  // Apply feed scope and base order first
  const feedScoped = applyFeedFilterAndOrder(opportunities, filters.feed, profile, activity);

  const filtered = feedScoped.filter((opp) => {
    if (q) {
      const inTitle = opp.title.toLowerCase().includes(q);
      const inOrg = opp.org.toLowerCase().includes(q);
      const inField = opp.fields.some((f) => f.toLowerCase().includes(q));
      const inSkills = opp.skills.some((s) => s.toLowerCase().includes(q));
      const inLocation =
        opp.location.toLowerCase().includes(q) || opp.country.toLowerCase().includes(q);
      if (!inTitle && !inOrg && !inField && !inSkills && !inLocation) {
        return false;
      }
    }

    if (filters.category !== 'All' && opp.category !== filters.category) {
      return false;
    }

    if (filters.location !== 'All') {
      if (filters.location === 'Ethiopia' && opp.country !== 'Ethiopia') return false;
      if (filters.location === 'Kenya' && opp.country !== 'Kenya') return false;
      if (filters.location === 'France' && opp.country !== 'France') return false;
      if (filters.location === 'United Kingdom' && opp.country !== 'United Kingdom') return false;
      if (filters.location === 'Global' && opp.country !== 'Global') return false;
    }

    if (filters.arrangement !== 'All' && opp.arrangement !== filters.arrangement) {
      return false;
    }

    if (filters.funding !== 'All' && opp.fundingType !== filters.funding) {
      return false;
    }

    if (filters.experience !== 'All' && opp.experienceRequirement !== filters.experience) {
      return false;
    }

    if (filters.level !== 'All') {
      if (!opp.studyLevels.includes(filters.level as Opportunity['studyLevels'][number])) {
        return false;
      }
    }

    if (filters.field !== 'All') {
      const target = filters.field.toLowerCase();
      const hasField = opp.fields.some((f) => f.toLowerCase().includes(target));
      if (!hasField) return false;
    }

    if (filters.deadline !== 'All') {
      const dl = computeDeadlineInfo(opp);
      if (filters.deadline === 'Open / Closing soon' && (dl.isClosed || dl.isUnconfirmed)) {
        return false;
      }
      if (filters.deadline === 'Unconfirmed / Check official site' && !dl.isUnconfirmed) {
        return false;
      }
      if (filters.deadline === 'Closed / Historical' && !dl.isClosed) {
        return false;
      }
    }

    if (filters.verification !== 'All' && opp.verificationStatus !== filters.verification) {
      return false;
    }

    return true;
  });

  // For specific feeds like closing_soon, hot_trending, latest_discoveries, recently_published,
  // respect the feed's canonical order unless user explicitly switches away from best_match
  if (filters.feed !== 'all' && filters.sortBy === 'best_match') {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'deadline_soonest') {
      const dlA = computeDeadlineInfo(a);
      const dlB = computeDeadlineInfo(b);
      const rank = (dl: ReturnType<typeof computeDeadlineInfo>) => {
        if (!dl.isClosed && !dl.isUnconfirmed && dl.daysLeft !== null) return 0;
        if (!dl.isClosed && !dl.isUnconfirmed) return 1;
        if (dl.isUnconfirmed) return 2;
        return 3;
      };
      const rA = rank(dlA);
      const rB = rank(dlB);
      if (rA !== rB) return rA - rB;
      if (dlA.daysLeft !== null && dlB.daysLeft !== null) {
        return dlA.daysLeft - dlB.daysLeft;
      }
      return a.title.localeCompare(b.title);
    }

    if (filters.sortBy === 'latest_published') {
      const dateA = a.publishedDate === 'Check official site' ? '0000-00-00' : a.publishedDate;
      const dateB = b.publishedDate === 'Check official site' ? '0000-00-00' : b.publishedDate;
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return b.discoveredDate.localeCompare(a.discoveredDate);
    }

    if (filters.sortBy === 'recently_discovered') {
      return b.discoveredDate.localeCompare(a.discoveredDate);
    }

    // Best match using matching engine + query relevance
    const matchA = evaluateOpportunityMatch(a, profile);
    const matchB = evaluateOpportunityMatch(b, profile);
    const scoreA = (matchA.score ?? 0) + (q && a.title.toLowerCase().includes(q) ? 25 : 0);
    const scoreB = (matchB.score ?? 0) + (q && b.title.toLowerCase().includes(q) ? 25 : 0);
    if (scoreA !== scoreB) return scoreB - scoreA;
    const dlA = computeDeadlineInfo(a);
    const dlB = computeDeadlineInfo(b);
    if (dlA.isClosed !== dlB.isClosed) return dlA.isClosed ? 1 : -1;
    return a.title.localeCompare(b.title);
  });
}
