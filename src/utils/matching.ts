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

  if (opp.category === 'Internships') {
    return {
      status: 'Needs confirmation',
      reason:
        'Official recruitment page marks this role open — confirm specific role eligibility and application criteria on the official site.',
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

export interface EligibilityRequirementCheck {
  id: string;
  requirement: string;
  status: EligibilityStatus;
  explanation: string;
}

export function evaluateEligibilityChecklist(
  opp: Opportunity,
  profile: StudentProfile
): EligibilityRequirementCheck[] {
  const active = hasActiveProfile(profile);
  const nat = profile.nationality.trim().toLowerCase();
  const isEthiopianOrAfrican =
    nat.includes('ethiopia') || nat.includes('african') || nat.includes('sub-saharan');
  const { levels: effectiveLevels, source: levelSource } = inferTargetLevels(profile);

  const checks: EligibilityRequirementCheck[] = [];

  // 1. Nationality requirement (derived from opp.eligibleNationalities)
  if (!active || !nat) {
    checks.push({
      id: 'req-nationality',
      requirement: `Nationality: ${opp.eligibleNationalities}`,
      status: 'Unknown',
      explanation: 'Set your nationality in Profile to check this requirement.',
    });
  } else if (!isEthiopianOrAfrican) {
    if (
      opp.id === 'daad-phd-soil-water-jkuat-2027' ||
      opp.id === 'sciences-po-mastercard-ethiopia-2027' ||
      opp.id === 'daad-msc-environmental-health-jimma-2027' ||
      opp.id === 'mastercard-partner-universities'
    ) {
      checks.push({
        id: 'req-nationality',
        requirement: `Nationality: ${opp.eligibleNationalities}`,
        status: 'Not eligible',
        explanation: `Your profile nationality (${profile.nationality}) is outside the Ethiopian / Sub-Saharan African eligibility stated in this listing.`,
      });
    } else {
      checks.push({
        id: 'req-nationality',
        requirement: `Nationality: ${opp.eligibleNationalities}`,
        status: 'Needs confirmation',
        explanation: 'Confirm nationality eligibility directly on the official host site.',
      });
    }
  } else if (
    opp.id === 'mastercard-aau-scholars-program' ||
    opp.id === 'mastercard-partner-universities'
  ) {
    checks.push({
      id: 'req-nationality',
      requirement: `Nationality: ${opp.eligibleNationalities}`,
      status: 'Needs confirmation',
      explanation:
        'Listing criteria vary or are pending cycle verification — confirm exact nationality rules on the official portal.',
    });
  } else if (opp.eligibleNationalities === 'Check official site') {
    checks.push({
      id: 'req-nationality',
      requirement: 'Nationality / location eligibility: Check official site',
      status: 'Needs confirmation',
      explanation: 'Confirm nationality or remote-work eligibility directly on the official site.',
    });
  } else {
    checks.push({
      id: 'req-nationality',
      requirement: `Nationality: ${opp.eligibleNationalities}`,
      status: 'Eligible',
      explanation: `Matches your saved nationality (${profile.nationality}).`,
    });
  }

  // 2. Study level requirement (derived from opp.level / opp.studyLevels)
  if (opp.studyLevels.includes('Check official site')) {
    checks.push({
      id: 'req-level',
      requirement: `${opp.category === 'Internships' ? 'Role level' : 'Study level'}: ${opp.level}`,
      status: 'Needs confirmation',
      explanation: 'Check the official website for eligible academic or experience levels.',
    });
  } else if (!active || effectiveLevels.length === 0) {
    checks.push({
      id: 'req-level',
      requirement: `Study level: ${opp.level}`,
      status: 'Unknown',
      explanation: 'Set your target study level in Profile to check this.',
    });
  } else {
    const matchesLevel = opp.studyLevels.some((l) => effectiveLevels.includes(l));
    if (matchesLevel) {
      checks.push({
        id: 'req-level',
        requirement: `Study level: ${opp.level}`,
        status: 'Eligible',
        explanation:
          levelSource === 'scholarship'
            ? `Matches your scholarship target level (${effectiveLevels.join(', ')}).`
            : `Matches your profile study level (${profile.currentLevel}).`,
      });
    } else {
      checks.push({
        id: 'req-level',
        requirement: `Study level: ${opp.level}`,
        status: 'Not eligible',
        explanation:
          levelSource === 'scholarship'
            ? `This listing requires ${opp.level}, while your scholarship profile targets ${effectiveLevels.join(', ')}.`
            : `This listing requires ${opp.level}, while your profile study level is ${profile.currentLevel}.`,
      });
    }
  }

  // 3. Experience / academic merit requirement (derived from opp.experienceRequirement)
  if (opp.experienceRequirement === '2+ years work experience') {
    if (!active || !profile.experienceTier) {
      checks.push({
        id: 'req-experience',
        requirement: 'Work experience: Minimum 2 years (2,800 hours)',
        status: 'Unknown',
        explanation:
          'Set your experience level in Profile to check whether you meet the 2+ years work experience requirement.',
      });
    } else if (profile.experienceTier === 'advanced') {
      checks.push({
        id: 'req-experience',
        requirement: 'Work experience: Minimum 2 years (2,800 hours)',
        status: 'Eligible',
        explanation:
          'Your profile selects Advanced / Experienced roles; confirm full 2,800+ work hours on chevening.org.',
      });
    } else if (profile.experienceTier === 'beginner-friendly') {
      checks.push({
        id: 'req-experience',
        requirement: 'Work experience: Minimum 2 years (2,800 hours)',
        status: 'Needs confirmation',
        explanation:
          'Your profile currently selects beginner-friendly roles, whereas this scholarship requires 2+ years of work experience.',
      });
    } else {
      checks.push({
        id: 'req-experience',
        requirement: 'Work experience: Minimum 2 years (2,800 hours)',
        status: 'Needs confirmation',
        explanation: 'Confirm that you have at least 2 years (2,800 hours) of eligible work experience.',
      });
    }
  } else if (opp.experienceRequirement === 'Academic merit') {
    if (!active || (!profile.gpa.trim() && !profile.fieldOfStudy.trim() && !profile.scholarshipField.trim())) {
      checks.push({
        id: 'req-merit',
        requirement: 'Academic background & merit requirements',
        status: 'Unknown',
        explanation:
          'Add your academic field or GPA in Profile and confirm exact thresholds on the official host site.',
      });
    } else {
      checks.push({
        id: 'req-merit',
        requirement: 'Academic background & merit requirements',
        status: 'Needs confirmation',
        explanation:
          'This programme selects on academic merit — confirm exact GPA, transcript, and degree recency rules on the official website.',
      });
    }
  } else {
    checks.push({
      id: 'req-merit',
      requirement: 'Academic & experience criteria',
      status: 'Needs confirmation',
      explanation: 'Confirm specific academic and experience requirements directly on the official site.',
    });
  }

  // 4. Listing-specific stated requirements (from opp.eligibilitySummary, never invented)
  if (opp.id === 'sciences-po-mastercard-ethiopia-2027') {
    const uni = profile.university.trim().toLowerCase();
    if (!active || !uni) {
      checks.push({
        id: 'req-pathway-uni',
        requirement:
          "Ethiopian pathway: Graduates of Addis Ababa University, University of Gondar, Mekelle University, or St Mary's University (and under 35 years old)",
        status: 'Unknown',
        explanation:
          "Add your university in Profile to check the Ethiopia Pathway, and confirm age under 35 on Sciences Po's website.",
      });
    } else if (ETHIOPIA_PATHWAY_UNIVERSITIES.some((u) => uni.includes(u))) {
      checks.push({
        id: 'req-pathway-uni',
        requirement:
          "Ethiopian pathway: Graduates of Addis Ababa University, University of Gondar, Mekelle University, or St Mary's University (and under 35 years old)",
        status: 'Needs confirmation',
        explanation: `Your university (${profile.university}) is one of the 4 Ethiopia Pathway universities; confirm age under 35 on Sciences Po's site.`,
      });
    } else {
      checks.push({
        id: 'req-pathway-uni',
        requirement:
          "Ethiopian pathway: Graduates of Addis Ababa University, University of Gondar, Mekelle University, or St Mary's University (and under 35 years old)",
        status: 'Needs confirmation',
        explanation: `${profile.university} is not in the 4 listed Ethiopia Pathway universities — check general African-citizen eligibility and age under 35 on Sciences Po's site.`,
      });
    }
  } else if (opp.id === 'daad-phd-soil-water-jkuat-2027') {
    checks.push({
      id: 'req-jkuat-call',
      requirement: 'Admission to PhD in Soil and Water Engineering at JKUAT, Kenya (2027 start)',
      status: 'Needs confirmation',
      explanation: 'Confirm JKUAT doctoral admission criteria, GPA, and degree recency on daad.de.',
    });
  } else if (opp.id === 'mastercard-aau-scholars-program') {
    checks.push({
      id: 'req-aau-status',
      requirement: 'Financial barrier criterion & Addis Ababa University cycle opening',
      status: 'Unknown',
      explanation:
        'Next annual opening and exact criteria are not yet confirmed — verify directly on aau.edu.et and mastercardfdn.org.',
    });
  } else if (opp.id === 'mastercard-partner-universities') {
    checks.push({
      id: 'req-partner-uni',
      requirement:
        'Individual partner university admission & deadlines (Edinburgh, Toronto, McGill, Arizona State, Cape Town, Makerere, KNUST, EARTH)',
      status: 'Needs confirmation',
      explanation:
        'Each partner institution sets its own eligible degrees, intake levels, and deadlines.',
    });
  }

  // 5. Explicit closed-deadline check where applicable
  const dl = computeDeadlineInfo(opp);
  if (dl.isClosed) {
    checks.push({
      id: 'req-deadline-closed',
      requirement: `Application window (${opp.deadlineDisplay})`,
      status: 'Not eligible',
      explanation:
        'This application window has already closed and is listed as a historical reference for future cycles.',
    });
  }

  return checks;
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
