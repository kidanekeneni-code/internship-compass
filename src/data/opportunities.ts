import { AvailabilityStatus, Opportunity, OrganisationToFollow } from '../types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function getCurrentIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getCurrentDateLabel(now: Date = new Date()): string {
  return now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getCurrentDateLongLabel(now: Date = new Date()): string {
  return now.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function getDeadlineCalendarDiffDays(deadlineIso: string, now: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(deadlineIso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const deadlineUtcMidnight = Date.UTC(year, month, day);
  const todayUtcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  return Math.round((deadlineUtcMidnight - todayUtcMidnight) / MS_PER_DAY);
}

export function deriveAvailabilityFromDeadline(
  status: 'open' | 'closed' | 'verification_pending',
  deadlineIso: string | null,
  now: Date = new Date()
): AvailabilityStatus {
  if (status === 'closed') return 'Closed';
  if (status === 'verification_pending') return 'Check official site';
  if (!deadlineIso) return 'Open';

  const deadlineTime = new Date(deadlineIso).getTime();
  if (Number.isNaN(deadlineTime)) return 'Open';
  if (now.getTime() > deadlineTime) return 'Closed';

  const daysLeft = getDeadlineCalendarDiffDays(deadlineIso, now);
  if (daysLeft === null) return 'Open';
  if (daysLeft < 0) return 'Closed';
  return daysLeft <= 14 ? 'Closing soon' : 'Open';
}

export interface DeadlineComputed {
  isClosed: boolean;
  isClosingSoon: boolean;
  isUnconfirmed: boolean;
  daysLeft: number | null;
  badgeText: string;
  detailText: string;
  tone: 'danger' | 'warning' | 'success' | 'neutral';
}

export function computeDeadlineInfo(
  opportunity: Opportunity,
  now: Date = new Date()
): DeadlineComputed {
  if (
    opportunity.availabilityStatus === 'Closed' ||
    opportunity.adminStatus === 'Closed' ||
    opportunity.adminStatus === 'Expired'
  ) {
    return {
      isClosed: true,
      isClosingSoon: false,
      isUnconfirmed: false,
      daysLeft: null,
      badgeText: 'Closed',
      detailText: `Closed (${opportunity.deadlineDisplay})`,
      tone: 'danger',
    };
  }

  if (!opportunity.deadlineIso) {
    if (
      opportunity.availabilityStatus === 'Open' &&
      opportunity.verificationStatus === 'Verified'
    ) {
      return {
        isClosed: false,
        isClosingSoon: false,
        isUnconfirmed: false,
        daysLeft: null,
        badgeText: 'Open',
        detailText: opportunity.deadlineDisplay,
        tone: 'success',
      };
    }

    return {
      isClosed: false,
      isClosingSoon: false,
      isUnconfirmed: true,
      daysLeft: null,
      badgeText: 'Check official site',
      detailText: opportunity.deadlineDisplay,
      tone: 'neutral',
    };
  }

  const deadlineTime = new Date(opportunity.deadlineIso).getTime();
  if (Number.isNaN(deadlineTime)) {
    return {
      isClosed: false,
      isClosingSoon: false,
      isUnconfirmed: true,
      daysLeft: null,
      badgeText: 'Check official site',
      detailText: opportunity.deadlineDisplay,
      tone: 'neutral',
    };
  }

  if (now.getTime() > deadlineTime) {
    return {
      isClosed: true,
      isClosingSoon: false,
      isUnconfirmed: false,
      daysLeft: null,
      badgeText: 'Closed',
      detailText: `Closed (${opportunity.deadlineDisplay})`,
      tone: 'danger',
    };
  }

  const calendarDays = getDeadlineCalendarDiffDays(opportunity.deadlineIso, now);
  const daysLeft =
    calendarDays !== null
      ? calendarDays
      : Math.floor((deadlineTime - now.getTime()) / MS_PER_DAY);

  if (daysLeft < 0) {
    return {
      isClosed: true,
      isClosingSoon: false,
      isUnconfirmed: false,
      daysLeft: null,
      badgeText: 'Closed',
      detailText: `Closed (${opportunity.deadlineDisplay})`,
      tone: 'danger',
    };
  }

  if (daysLeft === 0) {
    return {
      isClosed: false,
      isClosingSoon: true,
      isUnconfirmed: false,
      daysLeft: 0,
      badgeText: 'Closing today',
      detailText: `Closing today (${opportunity.deadlineDisplay})`,
      tone: 'warning',
    };
  }

  if (daysLeft <= 14) {
    const dayWord = daysLeft === 1 ? 'day' : 'days';
    return {
      isClosed: false,
      isClosingSoon: true,
      isUnconfirmed: false,
      daysLeft,
      badgeText: `Closing soon · ${daysLeft} ${dayWord} left`,
      detailText: `${daysLeft} ${dayWord} left`,
      tone: 'warning',
    };
  }

  return {
    isClosed: false,
    isClosingSoon: false,
    isUnconfirmed: false,
    daysLeft,
    badgeText: `Open · ${daysLeft} days left`,
    detailText: `${daysLeft} days left`,
    tone: 'success',
  };
}

export const INITIAL_OPPORTUNITIES: Opportunity[] = [
  {
    id: 'daad-phd-soil-water-jkuat-2027',
    title: 'DAAD PhD Soil and Water Engineering, JKUAT Kenya',
    category: 'Scholarships',
    org: 'DAAD / Jomo Kenyatta University of Agriculture and Technology (JKUAT)',
    description:
      'DAAD In-Country/In-Region doctoral scholarship programme hosted at Jomo Kenyatta University of Agriculture and Technology (JKUAT) in Kenya for Sub-Saharan African nationals including Ethiopia, starting in 2027.',
    country: 'Kenya',
    location: 'Juja, Kenya',
    arrangement: 'On-site',
    eligibleNationalities: 'Sub-Saharan African nationals including Ethiopia',
    fields: ['Engineering', 'Soil and Water Engineering', 'Agriculture'],
    level: 'PhD',
    studyLevels: ['PhD'],
    skills: ['Research', 'Soil Science', 'Water Engineering', 'Hydrology'],
    funding:
      'Fully funded (DAAD In-Country/In-Region; In-Region adds travel and health insurance)',
    fundingType: 'Fully funded',
    experienceRequirement: 'Academic merit',
    duration: 'PhD programme (starts 2027)',
    deadlineIso: '2026-12-21T23:59:00+01:00',
    deadlineDisplay: '21 December 2026 midnight CET',
    officialUrl: 'https://www.daad.de',
    sourceUrl: 'https://www.daad.de',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-10',
    lastVerifiedDate: '2026-12-14',
    verificationStatus: 'Verified',
    availabilityStatus: 'Closing soon',
    adminStatus: 'Published',
    eligibilitySummary: [
      'Sub-Saharan African nationals, including Ethiopian citizens',
      'Applying for PhD in Soil and Water Engineering at JKUAT, Kenya (2027 start)',
      'Check the official DAAD call on daad.de for exact GPA, degree recency, and language requirements',
    ],
    requiredDocuments: [
      'Completed DAAD portal application form',
      'Research proposal, academic transcripts, and degree certificates (check official site for exact document list)',
    ],
    applicationSteps: [
      'Review the complete eligibility criteria and required documents on the official DAAD website (daad.de).',
      'Prepare your doctoral application and supporting academic documents for JKUAT admission and DAAD funding.',
      'Submit your application directly via the official DAAD portal before 21 December 2026 midnight CET.',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: true,
      fundingVerified: true,
      eligibilityConfirmed: true,
    },
    changeHistory: [
      {
        id: 'hist-daad-phd-3',
        date: '14 Dec 2026',
        summary: '14 Dec 2026 — Re-verified open; deadline remains 21 December 2026 midnight CET',
      },
      {
        id: 'hist-daad-phd-1',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Verified, deadline confirmed 21 Dec 2026',
      },
      {
        id: 'hist-daad-phd-2',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Discovered from official DAAD source (daad.de)',
      },
    ],
  },
  {
    id: 'sciences-po-mastercard-ethiopia-2027',
    title: "Sciences Po Mastercard Foundation Scholars Program, Ethiopia Pathway, Master's 2027",
    category: 'Scholarships',
    org: 'Sciences Po / Mastercard Foundation Scholars Program',
    description:
      "Scholarship pathway for a two-year Master's programme at Sciences Po starting 2027, supporting African citizens under 35 with a dedicated Ethiopian pathway for graduates of Addis Ababa University, University of Gondar, Mekelle University, or St Mary's University.",
    country: 'France',
    location: 'Paris, France',
    arrangement: 'On-site',
    eligibleNationalities:
      "African citizens under 35; Ethiopian pathway for graduates of Addis Ababa University, University of Gondar, Mekelle University, or St Mary's University",
    fields: ['Public Policy', 'Business and Finance', 'International Affairs'],
    level: "Master's (2 years)",
    studyLevels: ["Master's"],
    skills: ['Leadership', 'Policy Analysis', 'Academic Writing'],
    funding: "Fully covers financial needs for eligible 2-year Master's",
    fundingType: 'Fully funded',
    experienceRequirement: 'Academic merit',
    duration: '2 years (decisions April 2027)',
    deadlineIso: '2026-12-14T23:59:00Z',
    deadlineDisplay: '14 December 2026 (scholarship-request deadline)',
    officialUrl:
      'https://www.sciencespo.fr/students/en/fees-funding/financial-aid/mastercard-foundation',
    sourceUrl:
      'https://www.sciencespo.fr/students/en/fees-funding/financial-aid/mastercard-foundation',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-10',
    lastVerifiedDate: '2026-12-14',
    verificationStatus: 'Verified',
    availabilityStatus: 'Closing soon',
    adminStatus: 'Published',
    eligibilitySummary: [
      'African citizens under 35 years old',
      "Ethiopian pathway specifically open to graduates of Addis Ababa University, University of Gondar, Mekelle University, or St Mary's University",
      "Applying to an eligible two-year Master's programme at Sciences Po (decisions released April 2027)",
    ],
    requiredDocuments: [
      'Sciences Po graduate admissions application and Mastercard Foundation scholarship request',
      'Academic transcripts, proof of citizenship, and financial/pathway documentation (check official site)',
    ],
    applicationSteps: [
      'Confirm programme eligibility and Ethiopia Pathway criteria on the official Sciences Po Mastercard Foundation page.',
      'Submit your scholarship request and graduate application before 14 December 2026.',
      'Track admissions and scholarship decisions scheduled for April 2027 on the official portal.',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: true,
      fundingVerified: true,
      eligibilityConfirmed: true,
    },
    changeHistory: [
      {
        id: 'hist-sciencespo-3',
        date: '14 Dec 2026',
        summary: '14 Dec 2026 — Re-verified; scholarship-request deadline confirmed 14 December 2026',
      },
      {
        id: 'hist-sciencespo-1',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Verified, scholarship-request deadline confirmed 14 Dec 2026',
      },
      {
        id: 'hist-sciencespo-2',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Discovered from Sciences Po Mastercard Foundation programme page',
      },
    ],
  },
  {
    id: 'chevening-uk-masters-2027-28',
    title: "Chevening Scholarship 2027/28, one-year UK Master's",
    category: 'Scholarships',
    org: 'Chevening (UK Government)',
    description:
      "Fully funded one-year UK Master's scholarship for Ethiopian citizens and other Chevening-eligible applicants with 2+ years of work experience. The 2027/28 application window is now closed and listed here as a historical reference.",
    country: 'United Kingdom',
    location: 'United Kingdom',
    arrangement: 'On-site',
    eligibleNationalities: 'Ethiopian citizens (among Chevening-eligible countries)',
    fields: [
      'Software Engineering',
      'Cybersecurity',
      'Data Science',
      'Cloud Computing',
      'Business and Finance',
      'Engineering',
      'Public Policy',
    ],
    level: "Master's (1 year)",
    studyLevels: ["Master's"],
    skills: ['Leadership', 'Networking', 'Professional Experience'],
    funding: 'Fully funded (tuition and living stipend)',
    fundingType: 'Fully funded',
    experienceRequirement: '2+ years work experience',
    duration: '1 year',
    deadlineIso: '2026-10-06T11:00:00Z',
    deadlineDisplay: '6 October 2026 11:00 UTC',
    officialUrl: 'https://www.chevening.org/apply',
    sourceUrl: 'https://www.chevening.org',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-10',
    lastVerifiedDate: '2026-12-14',
    verificationStatus: 'Verified',
    availabilityStatus: 'Closed',
    adminStatus: 'Closed',
    eligibilitySummary: [
      'Ethiopian citizens (check chevening.org for full country list)',
      'Minimum 2 years (2,800 hours) of work experience',
      'Notice: The 2027/28 cycle deadline passed on 6 October 2026 11:00 UTC',
    ],
    requiredDocuments: [
      'Online Chevening application, three UK university course choices, and reference letters (for open cycles — check official site)',
    ],
    applicationSteps: [
      'Note that the 2027/28 cycle is closed.',
      'Use chevening.org to review eligibility and prepare work-experience documentation ahead of future cycles.',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: true,
      fundingVerified: true,
      eligibilityConfirmed: true,
    },
    changeHistory: [
      {
        id: 'hist-chevening-3',
        date: '14 Dec 2026',
        summary:
          '14 Dec 2026 — Re-verified Closed / Historical (2027/28 deadline passed 6 Oct 2026 11:00 UTC)',
      },
      {
        id: 'hist-chevening-1',
        date: '10 Dec 2026',
        summary:
          '10 Dec 2026 — Verified Closed / Historical (2027/28 deadline passed 6 Oct 2026 11:00 UTC)',
      },
      {
        id: 'hist-chevening-2',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Discovered from official Chevening site (chevening.org)',
      },
    ],
  },
  {
    id: 'daad-msc-environmental-health-jimma-2027',
    title: 'DAAD MSc Environmental Health, Jimma University, Sept 2027 intake',
    category: 'Scholarships',
    org: 'DAAD / Jimma University',
    description:
      'DAAD In-Country/In-Region MSc scholarship in Environmental Health hosted at Jimma University, Ethiopia for the September 2027 intake. The 12 November 2026 application deadline has passed; listed here as a closed historical record.',
    country: 'Ethiopia',
    location: 'Jimma, Ethiopia',
    arrangement: 'On-site',
    eligibleNationalities: 'Ethiopians and other Sub-Saharan Africans',
    fields: ['Environmental Health', 'Engineering', 'Data Science'],
    level: "Master's",
    studyLevels: ["Master's"],
    skills: ['Environmental Science', 'Research', 'Public Health'],
    funding: 'Check official site for exact DAAD In-Country/In-Region coverage',
    fundingType: 'Check official site',
    experienceRequirement: 'Academic merit',
    duration: "Master's programme (Sept 2027 intake)",
    deadlineIso: '2026-11-12T23:59:00Z',
    deadlineDisplay: '12 November 2026',
    officialUrl: 'https://www.daad.de/go/en/stipa10000486',
    sourceUrl: 'https://www.daad.de/go/en/stipa10000486',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-10',
    lastVerifiedDate: '2026-12-14',
    verificationStatus: 'Verified',
    availabilityStatus: 'Closed',
    adminStatus: 'Closed',
    eligibilitySummary: [
      'Ethiopians and other Sub-Saharan Africans',
      'Sept 2027 intake at Jimma University, Ethiopia',
      'Notice: Application deadline closed on 12 November 2026',
    ],
    requiredDocuments: [
      'DAAD portal application and Jimma University academic prerequisites (check official DAAD link)',
    ],
    applicationSteps: [
      'This intake deadline (12 November 2026) has passed.',
      'Review the official DAAD announcement (stipa10000486) and Jimma University portal for future call announcements.',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: true,
      fundingVerified: true,
      eligibilityConfirmed: true,
    },
    changeHistory: [
      {
        id: 'hist-daad-jimma-3',
        date: '14 Dec 2026',
        summary:
          '14 Dec 2026 — Re-verified Closed / Historical (Sept 2027 intake deadline passed 12 Nov 2026)',
      },
      {
        id: 'hist-daad-jimma-1',
        date: '10 Dec 2026',
        summary:
          '10 Dec 2026 — Verified Closed / Historical (Sept 2027 intake deadline passed 12 Nov 2026)',
      },
      {
        id: 'hist-daad-jimma-2',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Discovered from official DAAD call (daad.de)',
      },
    ],
  },
  {
    id: 'mastercard-aau-scholars-program',
    title: 'Mastercard Foundation Scholars Program, Addis Ababa University',
    category: 'Scholarships',
    org: 'Mastercard Foundation / Addis Ababa University',
    description:
      'Comprehensive scholarship covering full cost of attendance for academically talented undergraduate and Master’s students facing financial barriers at Addis Ababa University. Typically opens around July annually; current cycle date is unconfirmed.',
    country: 'Ethiopia',
    location: 'Addis Ababa, Ethiopia',
    arrangement: 'On-site',
    eligibleNationalities:
      'Academically talented students facing financial barriers (check official site for exact nationality criteria)',
    fields: [
      'Software Engineering',
      'Cybersecurity',
      'Data Science',
      'Cloud Computing',
      'Business and Finance',
      'Engineering',
    ],
    level: "Undergraduate & Master's",
    studyLevels: ['Undergraduate', "Master's"],
    skills: ['Academic Excellence', 'Community Leadership'],
    funding: 'Full cost of attendance',
    fundingType: 'Fully funded',
    experienceRequirement: 'Academic merit',
    duration: 'Check official site',
    deadlineIso: null,
    deadlineDisplay: 'Check official website — no confirmed deadline (typically July annually)',
    officialUrl: 'https://www.aau.edu.et',
    sourceUrl: 'https://mastercardfdn.org/all/scholars/',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-10',
    lastVerifiedDate: 'Check official site',
    verificationStatus: 'Verification pending',
    availabilityStatus: 'Check official site',
    adminStatus: 'Verification pending',
    eligibilitySummary: [
      'Academically talented students facing financial barriers',
      "Undergraduate and Master's study at Addis Ababa University",
      'Exact next cycle opening and deadline are not yet confirmed — verify directly on official AAU and Mastercard Foundation pages',
    ],
    requiredDocuments: [
      'Check official site for confirmed application requirements once the next cycle opens',
    ],
    applicationSteps: [
      'Visit Addis Ababa University and Mastercard Foundation Scholars Program official pages.',
      'Check whether the upcoming annual call (typically July) has published confirmed dates and forms.',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: false,
      fundingVerified: true,
      eligibilityConfirmed: false,
    },
    changeHistory: [
      {
        id: 'hist-mc-aau-3',
        date: '14 Dec 2026',
        summary:
          '14 Dec 2026 — Re-checked official site; no confirmed current-cycle deadline (remains Verification pending)',
      },
      {
        id: 'hist-mc-aau-1',
        date: '10 Dec 2026',
        summary:
          '10 Dec 2026 — Marked Verification pending (next annual cycle deadline unconfirmed on official site)',
      },
      {
        id: 'hist-mc-aau-2',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Discovered from AAU & Mastercard Foundation programme records',
      },
    ],
  },
  {
    id: 'mastercard-partner-universities',
    title: 'Mastercard Foundation Scholars Program, general partner universities',
    category: 'Scholarships',
    org: 'Mastercard Foundation Partner Universities (Edinburgh, Toronto, McGill, Arizona State, Cape Town, Makerere, KNUST, EARTH)',
    description:
      'Partner-university scholarships delivered through Mastercard Foundation partner institutions including University of Edinburgh, University of Toronto, McGill University, Arizona State University, University of Cape Town, Makerere University, KNUST, and EARTH University. Deadlines and programmes vary by university (usually Oct–Jan).',
    country: 'Global',
    location: 'Multiple partner universities (UK, Canada, USA, South Africa, Uganda, Ghana, Costa Rica)',
    arrangement: 'On-site',
    eligibleNationalities:
      'Check partner university (typically African students with strong academic and leadership promise)',
    fields: [
      'Software Engineering',
      'Data Science',
      'Cloud Computing',
      'Business and Finance',
      'Engineering',
    ],
    level: "Undergraduate & Master's (varies by partner)",
    studyLevels: ['Undergraduate', "Master's"],
    skills: ['Leadership', 'Academic Readiness'],
    funding: 'Check official site (partner-specific scholarship coverage)',
    fundingType: 'Check official site',
    experienceRequirement: 'Check official site',
    duration: 'Varies by partner university and degree',
    deadlineIso: null,
    deadlineDisplay: 'Varies — check partner university (usually Oct–Jan)',
    officialUrl: 'https://mastercardfdn.org/all/scholars/',
    sourceUrl: 'https://mastercardfdn.org/all/scholars/',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-10',
    lastVerifiedDate: 'Check official site',
    verificationStatus: 'Verification pending',
    availabilityStatus: 'Check official site',
    adminStatus: 'Verification pending',
    eligibilitySummary: [
      'Each partner university (Edinburgh, Toronto, McGill, Arizona State, Cape Town, Makerere, KNUST, EARTH) sets its own eligible degrees, intake levels, and deadlines',
      'Applications usually fall between October and January — verify exact dates on the individual university portal',
    ],
    requiredDocuments: [
      'University admission documents plus partner-specific Mastercard Foundation scholarship form (check official site)',
    ],
    applicationSteps: [
      'Start on mastercardfdn.org/all/scholars/ to select your target partner university.',
      'Check that specific university’s admissions and scholarship deadline before preparing your application.',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: false,
      fundingVerified: false,
      eligibilityConfirmed: false,
    },
    changeHistory: [
      {
        id: 'hist-mc-partner-3',
        date: '14 Dec 2026',
        summary:
          '14 Dec 2026 — Re-checked official directory; deadlines continue to vary by partner university (remains Verification pending)',
      },
      {
        id: 'hist-mc-partner-1',
        date: '10 Dec 2026',
        summary:
          '10 Dec 2026 — Marked Verification pending (deadlines vary by partner university, usually Oct–Jan)',
      },
      {
        id: 'hist-mc-partner-2',
        date: '10 Dec 2026',
        summary: '10 Dec 2026 — Discovered from Mastercard Foundation Scholars Program directory',
      },
    ],
  },
  {
    id: 'axum-sec-graphic-designer-multimedia-creator',
    title: 'Graphic Designer & Multimedia Creator',
    category: 'Internships',
    org: 'AXUM SEC Technology PLC',
    description:
      'Open remote-first internship at AXUM SEC Technology PLC (Accepting Applications, Intern). Official recruitment page does not list a closing deadline or stated pay amount.',
    country: 'Ethiopia',
    location: 'Ethiopia (Remote-first)',
    arrangement: 'Remote',
    eligibleNationalities: 'Check official site',
    fields: ['Technology', 'Software Engineering', 'Design & Multimedia'],
    level: 'Intern',
    studyLevels: ['Check official site'],
    skills: [],
    funding: 'Not stated — page says competitive / disclosed on request',
    fundingType: 'Check official site',
    experienceRequirement: 'Check official site',
    duration: 'Check official site',
    deadlineIso: null,
    deadlineDisplay: 'Deadline not listed — check official page',
    officialUrl: 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    sourceUrl: 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-14',
    lastVerifiedDate: '2026-12-14',
    verificationStatus: 'Verified',
    availabilityStatus: 'Open',
    adminStatus: 'Published',
    eligibilitySummary: [
      'Official page status: ACCEPTING APPLICATIONS (Internship, Remote-first, Intern)',
      'Listed among 3 open roles on AXUM SEC Technology PLC creative & technical recruitment page',
      'Check the official recruitment page for specific portfolio, eligibility, and application instructions (no deadline listed)',
    ],
    requiredDocuments: [
      'Check official page (axumsec.com/hunters/careers/creative-technical-recruitment)',
    ],
    applicationSteps: [
      'Open the official AXUM SEC Technology PLC recruitment page (axumsec.com/hunters/careers/creative-technical-recruitment).',
      'Review the Graphic Designer & Multimedia Creator internship expectations and remote-first terms.',
      'Submit your application directly via the official AXUM SEC recruitment page (no closing date listed).',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: false,
      fundingVerified: true,
      eligibilityConfirmed: false,
    },
    changeHistory: [
      {
        id: 'hist-axum-design-1',
        date: '14 Dec 2026',
        summary:
          '14 Dec 2026 — Verified live on official page axumsec.com/hunters/careers/creative-technical-recruitment (Accepting Applications, Remote-first; publication date & deadline not stated; compensation stated as competitive / disclosed on request)',
      },
    ],
  },
  {
    id: 'axum-sec-technical-content-writer-cybersecurity-researcher',
    title: 'Technical Content Writer / Cybersecurity Researcher',
    category: 'Internships',
    org: 'AXUM SEC Technology PLC',
    description:
      'Open remote-first internship at AXUM SEC Technology PLC (Accepting Applications, Intern). Official recruitment page does not list a closing deadline or stated pay amount.',
    country: 'Ethiopia',
    location: 'Ethiopia (Remote-first)',
    arrangement: 'Remote',
    eligibleNationalities: 'Check official site',
    fields: ['Cybersecurity', 'Technology', 'Software Engineering'],
    level: 'Intern',
    studyLevels: ['Check official site'],
    skills: [],
    funding: 'Not stated — page says competitive / disclosed on request',
    fundingType: 'Check official site',
    experienceRequirement: 'Check official site',
    duration: 'Check official site',
    deadlineIso: null,
    deadlineDisplay: 'Deadline not listed — check official page',
    officialUrl: 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    sourceUrl: 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-14',
    lastVerifiedDate: '2026-12-14',
    verificationStatus: 'Verified',
    availabilityStatus: 'Open',
    adminStatus: 'Published',
    eligibilitySummary: [
      'Official page status: ACCEPTING APPLICATIONS (Internship, Remote-first, Intern)',
      'Listed among 3 open roles on AXUM SEC Technology PLC creative & technical recruitment page',
      'Check the official recruitment page for specific writing, cybersecurity research, and eligibility details (no deadline listed)',
    ],
    requiredDocuments: [
      'Check official page (axumsec.com/hunters/careers/creative-technical-recruitment)',
    ],
    applicationSteps: [
      'Open the official AXUM SEC Technology PLC recruitment page (axumsec.com/hunters/careers/creative-technical-recruitment).',
      'Review the Technical Content Writer / Cybersecurity Researcher internship details and remote-first terms.',
      'Submit your application directly via the official AXUM SEC recruitment page (no closing date listed).',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: false,
      fundingVerified: true,
      eligibilityConfirmed: false,
    },
    changeHistory: [
      {
        id: 'hist-axum-writer-1',
        date: '14 Dec 2026',
        summary:
          '14 Dec 2026 — Verified live on official page axumsec.com/hunters/careers/creative-technical-recruitment (Accepting Applications, Remote-first; publication date & deadline not stated; compensation stated as competitive / disclosed on request)',
      },
    ],
  },
  {
    id: 'axum-sec-social-media-manager',
    title: 'Social Media Manager',
    category: 'Internships',
    org: 'AXUM SEC Technology PLC',
    description:
      'Open remote-first internship at AXUM SEC Technology PLC (Accepting Applications, Intern). Official recruitment page does not list a closing deadline or stated pay amount.',
    country: 'Ethiopia',
    location: 'Ethiopia (Remote-first)',
    arrangement: 'Remote',
    eligibleNationalities: 'Check official site',
    fields: ['Technology', 'Business and Finance', 'Communications'],
    level: 'Intern',
    studyLevels: ['Check official site'],
    skills: [],
    funding: 'Not stated — page says competitive / disclosed on request',
    fundingType: 'Check official site',
    experienceRequirement: 'Check official site',
    duration: 'Check official site',
    deadlineIso: null,
    deadlineDisplay: 'Deadline not listed — check official page',
    officialUrl: 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    sourceUrl: 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    publishedDate: 'Check official site',
    discoveredDate: '2026-12-14',
    lastVerifiedDate: '2026-12-14',
    verificationStatus: 'Verified',
    availabilityStatus: 'Open',
    adminStatus: 'Published',
    eligibilitySummary: [
      'Official page status: ACCEPTING APPLICATIONS (Internship, Remote-first, Intern)',
      'Listed among 3 open roles on AXUM SEC Technology PLC creative & technical recruitment page',
      'Check the official recruitment page for specific eligibility and application instructions (no deadline listed)',
    ],
    requiredDocuments: [
      'Check official page (axumsec.com/hunters/careers/creative-technical-recruitment)',
    ],
    applicationSteps: [
      'Open the official AXUM SEC Technology PLC recruitment page (axumsec.com/hunters/careers/creative-technical-recruitment).',
      'Review the Social Media Manager internship details and remote-first terms.',
      'Submit your application directly via the official AXUM SEC recruitment page (no closing date listed).',
    ],
    verificationChecklist: {
      officialUrlChecked: true,
      deadlineConfirmed: false,
      fundingVerified: true,
      eligibilityConfirmed: false,
    },
    changeHistory: [
      {
        id: 'hist-axum-social-1',
        date: '14 Dec 2026',
        summary:
          '14 Dec 2026 — Verified live on official page axumsec.com/hunters/careers/creative-technical-recruitment (Accepting Applications, Remote-first; publication date & deadline not stated; compensation stated as competitive / disclosed on request)',
      },
    ],
  },
];

const ORG_NOTE = 'No verified open internship from this organisation right now.';

export const ORGANISATIONS_TO_FOLLOW: OrganisationToFollow[] = [
  // Existing 8 (aligned to exact sector taxonomy)
  {
    id: 'org-safaricom-ethiopia',
    name: 'Safaricom Ethiopia',
    sector: 'Telecom',
    descriptor: 'Telecommunications & Digital Services',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Cloud Computing', 'Business and Finance', 'Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-ethio-telecom',
    name: 'Ethio Telecom',
    sector: 'Telecom',
    descriptor: 'Telecommunications & Infrastructure',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Engineering', 'Software Engineering', 'Cybersecurity'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-icog-labs',
    name: 'iCog Labs',
    sector: 'Technology',
    descriptor: 'Artificial Intelligence & Software R&D',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-gebeya',
    name: 'Gebeya',
    sector: 'Technology',
    descriptor: 'Talent & Software Engineering',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Cloud Computing', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-kifiya',
    name: 'Kifiya',
    sector: 'Fintech',
    descriptor: 'Financial Technology & AI',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Data Science', 'Business and Finance'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-cbe',
    name: 'Commercial Bank of Ethiopia',
    sector: 'Banking',
    descriptor: 'Banking & Financial Services',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Cybersecurity', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-ethiopian-airlines',
    name: 'Ethiopian Airlines',
    sector: 'Aviation',
    descriptor: 'Aviation & Aerospace Engineering',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Engineering', 'Business and Finance', 'Software Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-giz-ethiopia',
    name: 'GIZ Ethiopia',
    sector: 'Development',
    descriptor: 'International Development & Technical Cooperation',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Engineering', 'Business and Finance', 'Public Policy'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  // Added 24 organisations (total 32)
  // Banking (8 new -> 9 total)
  {
    id: 'org-awash-bank',
    name: 'Awash Bank',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Cybersecurity', 'Software Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-dashen-bank',
    name: 'Dashen Bank',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Software Engineering', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-bank-of-abyssinia',
    name: 'Bank of Abyssinia',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Software Engineering', 'Cybersecurity'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-hibret-bank',
    name: 'Hibret Bank',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Software Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-coop-bank-oromia',
    name: 'Cooperative Bank of Oromia',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Software Engineering', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-oromia-bank',
    name: 'Oromia Bank',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Software Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-zemen-bank',
    name: 'Zemen Bank',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Cybersecurity', 'Software Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-wegagen-bank',
    name: 'Wegagen Bank',
    sector: 'Banking',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Software Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  // Fintech (3 new -> 4 total)
  {
    id: 'org-chapa',
    name: 'Chapa',
    sector: 'Fintech',
    descriptor: 'Payments & Financial Technology',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Business and Finance', 'Cloud Computing'],
    officialUrl: 'https://Chapa.co/',
    note: ORG_NOTE,
  },
  {
    id: 'org-arifpay',
    name: 'ArifPay',
    sector: 'Fintech',
    descriptor: 'Digital Payments',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Business and Finance', 'Cybersecurity'],
    officialUrl: 'https://arifpay.net/',
    note: ORG_NOTE,
  },
  {
    id: 'org-ethswitch',
    name: 'EthSwitch',
    sector: 'Fintech',
    descriptor: 'National payment switch',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Cybersecurity', 'Business and Finance'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  // Technology (4 new -> 6 total)
  {
    id: 'org-eaglelion',
    name: 'EagleLion System Technology',
    sector: 'Technology',
    descriptor: 'Software',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Cloud Computing'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-iceaddis',
    name: 'iceaddis',
    sector: 'Technology',
    descriptor: 'Innovation hub',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Business and Finance'],
    officialUrl: 'https://www.iceaddis.com/about/',
    note: ORG_NOTE,
  },
  {
    id: 'org-orbit-innovation-hub',
    name: 'Orbit Innovation Hub',
    sector: 'Technology',
    descriptor: 'Innovation hub / health-tech',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-a2sv',
    name: 'A2SV — Africa to Silicon Valley',
    sector: 'Technology',
    descriptor: 'Tech academy / incubator',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Data Science', 'Cloud Computing'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  // International/NGO (6 new -> 6 total)
  {
    id: 'org-unicef-ethiopia',
    name: 'UNICEF Ethiopia',
    sector: 'International/NGO',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Public Policy', 'Data Science', 'Business and Finance'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-undp-ethiopia',
    name: 'UNDP Ethiopia',
    sector: 'International/NGO',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Public Policy', 'Business and Finance', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-uneca',
    name: 'UNECA',
    sector: 'International/NGO',
    descriptor: 'UN Economic Commission for Africa',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Public Policy', 'Business and Finance', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-african-union',
    name: 'African Union Commission',
    sector: 'International/NGO',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Public Policy', 'Business and Finance', 'Software Engineering'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-amref-ethiopia',
    name: 'Amref Health Africa in Ethiopia',
    sector: 'International/NGO',
    descriptor: 'Health NGO',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Environmental Health', 'Public Policy', 'Data Science'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-ilri',
    name: 'ILRI — International Livestock Research Institute',
    sector: 'International/NGO',
    descriptor: 'Research',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Agriculture', 'Data Science', 'Environmental Health'],
    officialUrl: 'https://www.ilri.org/',
    note: ORG_NOTE,
  },
  // Manufacturing (3 new -> 3 total)
  {
    id: 'org-heineken-ethiopia',
    name: 'HEINEKEN Ethiopia',
    sector: 'Manufacturing',
    location: 'Addis Ababa Kilinto and Harar',
    fields: ['Engineering', 'Business and Finance'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-ccba-ethiopia',
    name: 'Coca-Cola Beverages Africa — East Africa Bottling S.C.',
    sector: 'Manufacturing',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Engineering', 'Business and Finance'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  {
    id: 'org-bgi-ethiopia',
    name: 'BGI Ethiopia',
    sector: 'Manufacturing',
    location: 'Ethiopia',
    fields: ['Engineering', 'Business and Finance'],
    officialUrl: null,
    note: ORG_NOTE,
  },
  // Added 1 organisation with 3 verified open remote internships (total 33 organisations)
  {
    id: 'org-axum-sec',
    name: 'AXUM SEC Technology PLC',
    sector: 'Technology',
    descriptor: 'Cybersecurity & Technology',
    location: 'Ethiopia (Remote-first)',
    fields: ['Cybersecurity', 'Software Engineering', 'Business and Finance'],
    officialUrl: 'https://www.axumsec.com/hunters/careers/creative-technical-recruitment',
    note: '3 verified open remote internships accepting applications (checked 2026-12-14).',
  },
];

export const CAREER_FIELDS = [
  {
    title: 'Software Engineering',
    summary: 'Backend systems, mobile development, web engineering, and software architecture roles.',
  },
  {
    title: 'Cybersecurity',
    summary: 'Network defence, security operations, risk assessment, and digital infrastructure resilience.',
  },
  {
    title: 'Data Science',
    summary: 'Statistical modelling, applied analytics, machine learning research, and data pipelines.',
  },
  {
    title: 'Cloud Computing',
    summary: 'Distributed infrastructure, DevOps automation, cloud architecture, and platform reliability.',
  },
  {
    title: 'Business and Finance',
    summary: 'Financial analysis, fintech operations, economics, and organisational strategy.',
  },
  {
    title: 'Engineering',
    summary: 'Civil, water, electrical, mechanical, aviation, and environmental engineering pathways.',
  },
] as const;
