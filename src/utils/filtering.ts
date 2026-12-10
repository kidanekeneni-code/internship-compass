import { ExploreFilters, Opportunity, StudentProfile } from '../types';
import { computeDeadlineInfo } from '../data/opportunities';

export const DEFAULT_FILTERS: ExploreFilters = {
  query: '',
  category: 'All',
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

export function scoreOpportunityForProfile(
  opp: Opportunity,
  profile: StudentProfile,
  query: string
): number {
  let score = 0;

  // Query relevance
  const q = query.trim().toLowerCase();
  if (q) {
    if (opp.title.toLowerCase().includes(q)) score += 30;
    if (opp.org.toLowerCase().includes(q)) score += 20;
    if (opp.fields.some((f) => f.toLowerCase().includes(q))) score += 18;
    if (opp.skills.some((s) => s.toLowerCase().includes(q))) score += 15;
    if (opp.country.toLowerCase().includes(q) || opp.location.toLowerCase().includes(q)) {
      score += 10;
    }
  }

  // Availability & verification boost
  const dl = computeDeadlineInfo(opp);
  if (!dl.isClosed && !dl.isUnconfirmed) score += 20;
  if (dl.isClosingSoon) score += 10;
  if (opp.verificationStatus === 'Verified') score += 12;
  if (dl.isClosed) score -= 40;

  // Profile personalization
  if (profile.interests.length > 0) {
    const matchedFields = opp.fields.filter((f) =>
      profile.interests.some((i) => f.toLowerCase().includes(i.toLowerCase()))
    );
    score += matchedFields.length * 14;
  }

  if (profile.skills.length > 0) {
    const matchedSkills = opp.skills.filter((s) =>
      profile.skills.some((ps) => s.toLowerCase().includes(ps.toLowerCase()))
    );
    score += matchedSkills.length * 10;
  }

  if (profile.scholarshipLevels.length > 0) {
    const matchedLevels = opp.studyLevels.filter((lvl) =>
      profile.scholarshipLevels.includes(lvl)
    );
    score += matchedLevels.length * 12;
  }

  if (profile.fieldOfStudy.trim()) {
    const fos = profile.fieldOfStudy.toLowerCase();
    if (
      opp.fields.some((f) => f.toLowerCase().includes(fos)) ||
      opp.title.toLowerCase().includes(fos) ||
      opp.description.toLowerCase().includes(fos)
    ) {
      score += 14;
    }
  }

  return score;
}

export function filterAndSortOpportunities(
  opportunities: Opportunity[],
  filters: ExploreFilters,
  profile: StudentProfile
): Opportunity[] {
  const q = filters.query.trim().toLowerCase();

  const visibleOpportunities = opportunities.filter(
    (opp) => opp.adminStatus !== 'Draft' && opp.adminStatus !== 'Rejected'
  );

  const filtered = visibleOpportunities.filter((opp) => {
    // Search matches title, org, field, and skills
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

  const sorted = [...filtered].sort((a, b) => {
    if (filters.sortBy === 'deadline_soonest') {
      const dlA = computeDeadlineInfo(a);
      const dlB = computeDeadlineInfo(b);
      const rank = (dl: ReturnType<typeof computeDeadlineInfo>) => {
        if (!dl.isClosed && !dl.isUnconfirmed && dl.daysLeft !== null) return 0;
        if (dl.isUnconfirmed) return 1;
        return 2;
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

    // Best match
    const scoreA = scoreOpportunityForProfile(a, profile, filters.query);
    const scoreB = scoreOpportunityForProfile(b, profile, filters.query);
    if (scoreA !== scoreB) return scoreB - scoreA;
    return a.title.localeCompare(b.title);
  });

  return sorted;
}
