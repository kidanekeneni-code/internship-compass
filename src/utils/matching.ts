import { Opportunity, StudentProfile } from '../types';
import { computeDeadlineInfo } from '../data/opportunities';

export type EligibilityStatus =
  | 'Eligible'
  | 'Not eligible'
  | 'Needs confirmation'
  | 'Unknown';

export interface MatchBreakdown {
  academicField: number; // max 25
  interests: number; // max 20
  locationEnvironment: number; // max 15
  skills: number; // max 15
  fundingPreferences: number; // max 15
  freshness: number; // max 10
}

export interface OpportunityMatchResult {
  hasProfile: boolean;
  eligibilityStatus: EligibilityStatus;
  eligibilityReason: string;
  score: number | null;
  breakdown: MatchBreakdown | null;
  explanation: string;
  disclaimer: string;
}

export const MATCH_DISCLAIMER = 'A good match does not guarantee acceptance.';

const ETHIOPIA_PATHWAY_UNIVERSITIES = [
  'addis ababa university',
  'university of gondar',
  'mekelle university',
  "st mary's university",
  'st. mary',
];

export function hasActiveProfile(profile: StudentProfile): boolean {
  if (!profile.hasSavedProfile) return false;
  return Boolean(
    profile.university.trim() ||
      profile.department.trim() ||
      profile.academicYear.trim() ||
      profile.currentLevel.trim() ||
      profile.fieldOfStudy.trim() ||
      profile.specialisation.trim() ||
      profile.scholarshipField.trim() ||
      profile.scholarshipSpecialisation.trim() ||
      profile.interests.length > 0 ||
      profile.skills.length > 0 ||
      profile.preferredTechnologies.length > 0 ||
      profile.scholarshipLevels.length > 0 ||
      profile.preferredRegions.length > 0 ||
      profile.preferredCountries.length > 0 ||
      profile.preferredDestinations.trim() ||
      profile.internshipArrangement.trim() ||
      profile.paidPreference ||
      profile.organisationTypes.length > 0 ||
      profile.internshipDuration.trim() ||
      profile.commitmentType ||
      profile.experienceTier ||
      profile.targetOrganisations.length > 0 ||
      profile.fundingPreference ||
      profile.studyEnvironment.trim() ||
      profile.gpa.trim() ||
      profile.languageQualifications.trim() ||
      profile.willingToRelocate ||
      profile.scholarshipDuration.trim() ||
      profile.applicationFeePreference
  );
}

function inferTargetLevels(profile: StudentProfile): {
  levels: string[];
  source: 'scholarship' | 'general' | 'none';
} {
  if (profile.scholarshipLevels.length > 0) {
    return { levels: profile.scholarshipLevels, source: 'scholarship' };
  }
  const lvl = profile.currentLevel.trim().toLowerCase();
  if (!lvl) return { levels: [], source: 'none' };
  if (lvl.includes('undergraduate')) return { levels: ['Undergraduate'], source: 'general' };
  if (lvl.includes("recent bachelor")) return { levels: ["Master's"], source: 'general' };
  if (lvl.includes("master's student")) return { levels: ["Master's"], source: 'general' };
  if (lvl.includes("master's graduate")) return { levels: ['PhD'], source: 'general' };
  if (lvl.includes('phd')) return { levels: ['PhD'], source: 'general' };
  return { levels: [], source: 'none' };
}

export function evaluateEligibility(
  opp: Opportunity,
  profile: StudentProfile
): { status: EligibilityStatus; reason: string } {
  if (!hasActiveProfile(profile)) {
    return {
      status: 'Unknown',
      reason: 'Create your profile to check eligibility.',
    };
  }

  const nat = profile.nationality.trim().toLowerCase();
  const isEthiopianOrAfrican =
    nat.includes('ethiopia') || nat.includes('african') || nat.includes('sub-saharan');

  if (!nat) {
    return {
      status: 'Unknown',
      reason: 'Nationality is not set in your profile yet.',
    };
  }

  // Non-African explicit gate for African/Ethiopian programmes
  if (!isEthiopianOrAfrican) {
    if (
      opp.id === 'daad-phd-soil-water-jkuat-2027' ||
      opp.id === 'sciences-po-mastercard-ethiopia-2027' ||
      opp.id === 'daad-msc-environmental-health-jimma-2027' ||
      opp.id === 'mastercard-partner-universities'
    ) {
      return {
        status: 'Not eligible',
        reason: 'This scholarship is restricted to Ethiopian or Sub-Saharan African nationals.',
      };
    }
    return {
      status: 'Needs confirmation',
      reason: 'Confirm whether your nationality is eligible on the official host website.',
    };
  }

  // Study level gate: use scholarship target level when set, else fall back to general study level
  const { levels: effectiveLevels, source: levelSource } = inferTargetLevels(profile);

  if (effectiveLevels.length === 0) {
    return {
      status: 'Unknown',
      reason: 'Set your target study level in Profile to confirm eligibility.',
    };
  }

  const matchesLevel = opp.studyLevels.some(
    (l) => l === 'Check official site' || effectiveLevels.includes(l)
  );
  if (!matchesLevel) {
    const sourceDescription =
      levelSource === 'scholarship'
        ? `your scholarship profile targets ${effectiveLevels.join(', ')}`
        : `your profile study level is ${profile.currentLevel}`;
    return {
      status: 'Not eligible',
      reason: `This listing is for ${opp.level}, while ${sourceDescription}.`,
    };
  }

  // Verification pending listings never auto-pass as Eligible
  if (opp.verificationStatus === 'Verification pending') {
    return {
      status: 'Needs confirmation',
      reason:
        'Official current-cycle dates and exact requirements are pending verification — confirm directly on the official host site.',
    };
  }

  // Listing-specific eligibility checks
  if (opp.id === 'sciences-po-mastercard-ethiopia-2027') {
    const uni = profile.university.trim().toLowerCase();
    if (!uni) {
      return {
        status: 'Needs confirmation',
        reason:
          "Matches Ethiopian nationality. Add your university to check the Ethiopia Pathway (AAU, Gondar, Mekelle, or St Mary's) and confirm age under 35.",
      };
    }
    const isPathwayUni = ETHIOPIA_PATHWAY_UNIVERSITIES.some((u) => uni.includes(u));
    if (isPathwayUni) {
      return {
        status: 'Eligible',
        reason: `Matches Ethiopian nationality, Master's pathway, and ${profile.university} eligibility (confirm age under 35 on Sciences Po’s site).`,
      };
    }
    return {
      status: 'Needs confirmation',
      reason: `The Ethiopia Pathway targets AAU, Gondar, Mekelle, and St Mary's graduates — confirm general African-citizen eligibility for ${profile.university} on Sciences Po’s site.`,
    };
  }

  if (opp.id === 'chevening-uk-masters-2027-28') {
    if (profile.experienceTier === 'beginner-friendly') {
      return {
        status: 'Needs confirmation',
        reason:
          'Chevening requires 2+ years of work experience; your profile currently selects beginner-friendly roles (also note 2027/28 cycle is closed).',
      };
    }
    if (profile.experienceTier === 'advanced') {
      return {
        status: 'Eligible',
        reason:
          "Matches Ethiopian nationality, Master's level, and work-experience profile (note: 2027/28 cycle is closed).",
      };
    }
    return {
      status: 'Needs confirmation',
      reason:
        'Matches Ethiopian nationality. Confirm that you meet the 2+ years work-experience requirement (2027/28 cycle is closed).',
    };
  }

  if (opp.id === 'daad-phd-soil-water-jkuat-2027') {
    return {
      status: 'Eligible',
      reason:
        'Matches Sub-Saharan African / Ethiopian nationality and PhD level for DAAD In-Region at JKUAT (confirm degree recency on daad.de).',
    };
  }

  if (opp.id === 'daad-msc-environmental-health-jimma-2027') {
    return {
      status: 'Eligible',
      reason:
        "Matches Ethiopian nationality and Master's level at Jimma University (note: Nov 2026 deadline is closed).",
    };
  }

  return {
    status: 'Needs confirmation',
    reason: 'Confirm detailed criteria directly on the official host page.',
  };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

export function evaluateOpportunityMatch(
  opp: Opportunity,
  profile: StudentProfile
): OpportunityMatchResult {
  const active = hasActiveProfile(profile);
  const gate = evaluateEligibility(opp, profile);

  if (!active) {
    return {
      hasProfile: false,
      eligibilityStatus: 'Unknown',
      eligibilityReason: 'Create your profile to get matches',
      score: null,
      breakdown: null,
      explanation: 'Create your profile to get matches',
      disclaimer: MATCH_DISCLAIMER,
    };
  }

  const oppFieldText = [...opp.fields, opp.title, opp.description].join(' ').toLowerCase();
  const oppSkillText = [...opp.skills, ...opp.fields, opp.description].join(' ').toLowerCase();
  const isBroadMultidisciplinary = opp.fields.length >= 5 || oppFieldText.includes('all');

  // 1. Academic field (25%)
  const studentFields = [
    profile.fieldOfStudy,
    profile.department,
    profile.specialisation,
    profile.scholarshipField,
    profile.scholarshipSpecialisation,
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  let academicField = 0;
  const matchedFieldLabels: string[] = [];

  if (studentFields.length > 0) {
    for (const sf of studentFields) {
      const lower = sf.toLowerCase();
      const tokens = tokenize(sf);
      if (
        opp.fields.some((f) => f.toLowerCase().includes(lower) || lower.includes(f.toLowerCase())) ||
        tokens.some((t) => oppFieldText.includes(t))
      ) {
        academicField = 25;
        matchedFieldLabels.push(sf);
        break;
      }
    }
    if (academicField === 0 && isBroadMultidisciplinary) {
      academicField = 17;
    }
  }

  // 2. Career / study interests (20%)
  let interests = 0;
  const matchedInterests: string[] = [];
  if (profile.interests.length > 0) {
    for (const interest of profile.interests) {
      const lower = interest.toLowerCase();
      const tokens = tokenize(interest);
      if (
        opp.fields.some((f) => f.toLowerCase().includes(lower) || lower.includes(f.toLowerCase())) ||
        tokens.some((t) => oppFieldText.includes(t))
      ) {
        matchedInterests.push(interest);
      }
    }
    if (matchedInterests.length >= 2) interests = 20;
    else if (matchedInterests.length === 1) interests = 15;
    else if (isBroadMultidisciplinary) interests = 10;
  }

  // 3. Location / environment (15%)
  let locationEnvironment = 0;
  const matchedLocLabels: string[] = [];
  const countryLower = opp.country.toLowerCase();
  const locationLower = opp.location.toLowerCase();

  const regionText = [
    ...profile.preferredRegions,
    ...profile.preferredCountries,
    profile.preferredDestinations,
  ]
    .join(' ')
    .toLowerCase();

  if (regionText) {
    if (
      (countryLower === 'ethiopia' && regionText.includes('ethiopia')) ||
      (countryLower === 'kenya' &&
        (regionText.includes('kenya') || regionText.includes('east africa') || regionText.includes('africa'))) ||
      ((countryLower === 'france' || countryLower === 'united kingdom') &&
        (regionText.includes('europe') ||
          regionText.includes(countryLower) ||
          regionText.includes('uk'))) ||
      (countryLower === 'global' && regionText.includes('global')) ||
      regionText.includes(countryLower)
    ) {
      locationEnvironment = 15;
      matchedLocLabels.push(opp.country);
    }
  } else if (profile.willingToRelocate === 'yes') {
    locationEnvironment = 10;
  } else if (profile.willingToRelocate === 'no' && countryLower === 'ethiopia') {
    locationEnvironment = 15;
    matchedLocLabels.push('Ethiopia');
  } else if (profile.internshipArrangement && locationLower.includes('ethiopia')) {
    locationEnvironment = 10;
  }

  if (profile.willingToRelocate === 'no' && countryLower !== 'ethiopia') {
    locationEnvironment = 0;
  }

  // 4. Skills (15%)
  let skills = 0;
  const studentSkills = Array.from(
    new Set([...profile.skills, ...profile.preferredTechnologies])
  ).filter(Boolean);
  const matchedSkills: string[] = [];

  if (studentSkills.length > 0) {
    for (const sk of studentSkills) {
      const lower = sk.toLowerCase();
      const tokens = tokenize(sk);
      if (oppSkillText.includes(lower) || tokens.some((t) => oppSkillText.includes(t))) {
        matchedSkills.push(sk);
      }
    }
    if (matchedSkills.length >= 2) skills = 15;
    else if (matchedSkills.length === 1) skills = 10;
  }

  // 5. Funding / preferences (15%)
  let fundingPreferences = 0;
  const matchedPrefNotes: string[] = [];

  if (profile.fundingPreference) {
    if (profile.fundingPreference === 'fully_funded' && opp.fundingType === 'Fully funded') {
      fundingPreferences += 10;
      matchedPrefNotes.push('fully funded preference');
    } else if (profile.fundingPreference === 'any') {
      fundingPreferences += 8;
    } else if (
      (profile.fundingPreference === 'partially_funded' ||
        profile.fundingPreference === 'tuition_waiver') &&
      opp.fundingType === 'Fully funded'
    ) {
      fundingPreferences += 8;
    }
  } else if (opp.fundingType === 'Fully funded') {
    fundingPreferences += 5;
  }

  if (profile.scholarshipLevels.length > 0) {
    if (opp.studyLevels.some((l) => profile.scholarshipLevels.includes(l))) {
      fundingPreferences += 5;
      matchedPrefNotes.push(`${opp.level} target`);
    }
  }
  fundingPreferences = Math.min(15, fundingPreferences);

  // 6. Freshness (10%)
  const dl = computeDeadlineInfo(opp);
  let freshness = 5;
  if (!dl.isClosed && opp.verificationStatus === 'Verified') {
    freshness = 10;
  } else if (dl.isUnconfirmed) {
    freshness = 6;
  } else if (dl.isClosed) {
    freshness = 2;
  }

  const totalScore = Math.min(
    100,
    academicField + interests + locationEnvironment + skills + fundingPreferences + freshness
  );

  // Build transparent match explanation strictly from real matched attributes
  const reasons: string[] = [];
  if (matchedFieldLabels.length > 0) {
    reasons.push(`${matchedFieldLabels[0]} background`);
  }
  if (matchedInterests.length > 0) {
    reasons.push(`${matchedInterests.slice(0, 2).join(' & ')} interest`);
  }
  if (matchedSkills.length > 0) {
    reasons.push(`${matchedSkills.slice(0, 2).join(', ')} skills`);
  }
  if (matchedLocLabels.length > 0) {
    reasons.push(`${matchedLocLabels[0]} destination`);
  }
  if (matchedPrefNotes.length > 0) {
    reasons.push(matchedPrefNotes[0]);
  }

  let explanation = '';
  if (reasons.length > 0) {
    explanation = `Matches your ${reasons.slice(0, 3).join(', ')}.`;
  } else if (gate.status === 'Not eligible') {
    explanation = 'Outside your current eligibility criteria.';
  } else {
    explanation = 'Limited overlap with your saved fields — update preferences or browse details.';
  }

  return {
    hasProfile: true,
    eligibilityStatus: gate.status,
    eligibilityReason: gate.reason,
    score: totalScore,
    breakdown: {
      academicField,
      interests,
      locationEnvironment,
      skills,
      fundingPreferences,
      freshness,
    },
    explanation,
    disclaimer: MATCH_DISCLAIMER,
  };
}
