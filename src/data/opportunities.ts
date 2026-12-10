import { Opportunity, OrganisationToFollow } from '../types';

// Reference date per application specification: 10 December 2026
export const REFERENCE_DATE_ISO = '2026-12-10T00:00:00Z';
export const REFERENCE_DATE_LABEL = '10 Dec 2026';

export interface DeadlineComputed {
  isClosed: boolean;
  isClosingSoon: boolean;
  isUnconfirmed: boolean;
  daysLeft: number | null;
  badgeText: string;
  detailText: string;
  tone: 'danger' | 'warning' | 'success' | 'neutral';
}

export function computeDeadlineInfo(opportunity: Opportunity): DeadlineComputed {
  const refTime = new Date(REFERENCE_DATE_ISO).getTime();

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

  const diffMs = deadlineTime - refTime;
  const daysLeft = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    return {
      isClosed: true,
      isClosingSoon: false,
      isUnconfirmed: false,
      daysLeft: 0,
      badgeText: 'Closed',
      detailText: `Closed (${opportunity.deadlineDisplay})`,
      tone: 'danger',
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
      detailText: `${daysLeft} ${dayWord} left from ${REFERENCE_DATE_LABEL}`,
      tone: 'warning',
    };
  }

  return {
    isClosed: false,
    isClosingSoon: false,
    isUnconfirmed: false,
    daysLeft,
    badgeText: `Open · ${daysLeft} days left`,
    detailText: `${daysLeft} days left from ${REFERENCE_DATE_LABEL}`,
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
    lastVerifiedDate: '2026-12-10',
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
    lastVerifiedDate: '2026-12-10',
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
    lastVerifiedDate: '2026-12-10',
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
    lastVerifiedDate: '2026-12-10',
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
];

export const ORGANISATIONS_TO_FOLLOW: OrganisationToFollow[] = [
  {
    id: 'org-safaricom-ethiopia',
    name: 'Safaricom Ethiopia',
    sector: 'Telecommunications & Digital Services',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Cloud Computing', 'Business and Finance', 'Engineering'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
  },
  {
    id: 'org-ethio-telecom',
    name: 'Ethio Telecom',
    sector: 'Telecommunications & Infrastructure',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Engineering', 'Software Engineering', 'Cybersecurity'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
  },
  {
    id: 'org-icog-labs',
    name: 'iCog Labs',
    sector: 'Artificial Intelligence & Software R&D',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Data Science'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
  },
  {
    id: 'org-gebeya',
    name: 'Gebeya',
    sector: 'Talent & Software Engineering',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Cloud Computing', 'Data Science'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
  },
  {
    id: 'org-kifiya',
    name: 'Kifiya',
    sector: 'Financial Technology & AI',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Software Engineering', 'Data Science', 'Business and Finance'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
  },
  {
    id: 'org-cbe',
    name: 'Commercial Bank of Ethiopia',
    sector: 'Banking & Financial Services',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Business and Finance', 'Cybersecurity', 'Data Science'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
  },
  {
    id: 'org-ethiopian-airlines',
    name: 'Ethiopian Airlines',
    sector: 'Aviation & Aerospace Engineering',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Engineering', 'Business and Finance', 'Software Engineering'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
  },
  {
    id: 'org-giz-ethiopia',
    name: 'GIZ Ethiopia',
    sector: 'International Development & Technical Cooperation',
    location: 'Addis Ababa, Ethiopia',
    fields: ['Engineering', 'Business and Finance', 'Public Policy'],
    note: 'No verified open internship from this organisation right now. Follow it to get an alert when one opens.',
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
