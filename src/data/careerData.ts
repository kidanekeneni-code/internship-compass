export interface CareerDetailInfo {
  name: string;
  overview: string;
  responsibilities: string[];
  requiredSkills: string[];
  commonTools: string[];
  entryRequirements: string[];
  relatedCareers: string[];
  dedicatedOpportunityIds: string[];
  broadOpportunityIds: string[];
}

export interface LearningPlatformLink {
  name: 'freeCodeCamp' | 'MDN Web Docs' | 'Coursera free audit' | 'Khan Academy';
  url: string;
  note: string;
}

export interface LearningSkillGroup {
  id: string;
  title: string;
  summary: string;
  skillsCovered: string[];
  platforms: LearningPlatformLink[];
}

export const LEARNING_PLATFORMS = {
  freeCodeCamp: {
    name: 'freeCodeCamp' as const,
    url: 'https://www.freecodecamp.org',
    note: 'Check the site for free options',
  },
  mdn: {
    name: 'MDN Web Docs' as const,
    url: 'https://developer.mozilla.org',
    note: 'Check the site for free options',
  },
  coursera: {
    name: 'Coursera free audit' as const,
    url: 'https://www.coursera.org',
    note: 'Check the site for free options',
  },
  khan: {
    name: 'Khan Academy' as const,
    url: 'https://www.khanacademy.org',
    note: 'Check the site for free options',
  },
};

export const CAREER_DETAILS: CareerDetailInfo[] = [
  {
    name: 'Software Engineering',
    overview:
      'Software engineers design, build, test, and maintain reliable software applications, web platforms, mobile tools, and backend APIs used across banking, telecommunications, health, and education.',
    responsibilities: [
      'Write clean, maintainable code for frontend interfaces or backend services',
      'Design and query relational or document databases',
      'Write automated tests, review peer code, and debug production issues',
      'Collaborate with product, design, and operations teams using version control',
    ],
    requiredSkills: [
      'HTML, CSS, and Web Fundamentals',
      'JavaScript and Programming Logic',
      'Data Structures and Algorithms',
      'Relational Databases and SQL',
      'Version Control and Collaboration',
      'Backend APIs and Testing',
    ],
    commonTools: ['Git & GitHub', 'TypeScript / JavaScript', 'Python', 'SQL / PostgreSQL', 'REST APIs'],
    entryRequirements: [
      'Degree or active study in Computer Science, Software Engineering, or equivalent project portfolio',
      'At least 1–2 practical personal or university software projects demonstrating problem-solving',
      'Comfort reading technical documentation in English',
    ],
    relatedCareers: ['Cloud Computing', 'Data Science', 'Cybersecurity'],
    dedicatedOpportunityIds: [],
    broadOpportunityIds: [
      'chevening-uk-masters-2027-28',
      'mastercard-aau-scholars-program',
      'mastercard-partner-universities',
    ],
  },
  {
    name: 'Cybersecurity',
    overview:
      'Cybersecurity specialists protect networks, applications, and organisational systems against unauthorised access, misconfiguration, and digital threats.',
    responsibilities: [
      'Monitor networks and logs for unusual or unauthorised activity',
      'Review web and server configurations against security baselines',
      'Support vulnerability assessments and incident response documentation',
      'Promote safe authentication and access-control practices across teams',
    ],
    requiredSkills: [
      'Computer Networking Fundamentals',
      'Web Security and HTTP Basics',
      'Linux and Command-Line Basics',
      'Information Security Principles',
      'Scripting for Automation (Python / Bash)',
      'Risk Assessment and Governance',
    ],
    commonTools: ['Linux CLI', 'Wireshark', 'Python / Bash', 'OWASP guidelines', 'TLS / HTTPS'],
    entryRequirements: [
      'Background in Computer Science, Information Systems, Telecommunications, or self-taught labs',
      'Solid understanding of TCP/IP networking, HTTP, and operating system permissions',
      'Strong attention to documentation and ethical handling of security findings',
    ],
    relatedCareers: ['Cloud Computing', 'Software Engineering', 'Engineering'],
    dedicatedOpportunityIds: [],
    broadOpportunityIds: [
      'chevening-uk-masters-2027-28',
      'mastercard-aau-scholars-program',
    ],
  },
  {
    name: 'Data Science',
    overview:
      'Data scientists and analysts collect, clean, explore, and model datasets to support evidence-based decisions in fintech, public health, agriculture, and research.',
    responsibilities: [
      'Clean and join structured datasets using SQL and scripting languages',
      'Perform exploratory data analysis and clear visual reporting',
      'Build and validate statistical or introductory machine learning models',
      'Communicate limitations and uncertainties alongside quantitative findings',
    ],
    requiredSkills: [
      'Probability and Statistics',
      'Linear Algebra and Calculus Foundations',
      'Python Programming for Data Analysis',
      'SQL and Data Querying',
      'Data Visualisation',
      'Applied Machine Learning Basics',
    ],
    commonTools: ['Python', 'SQL', 'Jupyter Notebooks', 'Spreadsheets', 'Statistical packages'],
    entryRequirements: [
      'Undergraduate or graduate coursework in Statistics, Computer Science, Economics, Engineering, or related quantitative fields',
      'Ability to clean messy data and explain charts clearly to non-technical stakeholders',
    ],
    relatedCareers: ['Software Engineering', 'Business and Finance', 'Cloud Computing'],
    dedicatedOpportunityIds: [],
    broadOpportunityIds: [
      'chevening-uk-masters-2027-28',
      'mastercard-aau-scholars-program',
      'mastercard-partner-universities',
    ],
  },
  {
    name: 'Cloud Computing',
    overview:
      'Cloud and DevOps engineers deploy, automate, monitor, and scale servers, storage, and application pipelines reliably across distributed infrastructure.',
    responsibilities: [
      'Configure Linux servers, containers, and deployment workflows',
      'Monitor uptime, logs, backups, and network routing',
      'Automate repetitive setup tasks with shell and scripting tools',
      'Manage access permissions and environment configuration safely',
    ],
    requiredSkills: [
      'Internet Protocols and Networking',
      'Operating Systems and Linux Fundamentals',
      'Web Services and APIs',
      'Containers and Automation Scripting',
      'Cloud Architecture Principles',
      'Security and Access Management',
    ],
    commonTools: ['Linux', 'Docker', 'Git', 'CI/CD pipelines', 'DNS & HTTP'],
    entryRequirements: [
      'Foundation in Computer Science, Software Engineering, or IT infrastructure',
      'Practical familiarity with Linux command line, networking concepts, and scripting',
    ],
    relatedCareers: ['Software Engineering', 'Cybersecurity', 'Engineering'],
    dedicatedOpportunityIds: [],
    broadOpportunityIds: [
      'chevening-uk-masters-2027-28',
      'mastercard-aau-scholars-program',
      'mastercard-partner-universities',
    ],
  },
  {
    name: 'Business and Finance',
    overview:
      'Business, economics, and finance professionals analyse financial statements, evaluate investment or policy trade-offs, manage budgets, and support fintech or organisational strategy.',
    responsibilities: [
      'Prepare financial models, budget forecasts, and performance summaries',
      'Analyse operational data and market trends for decision-makers',
      'Support banking, fintech, or development-programme reporting and compliance',
      'Draft clear memos and presentations for leadership teams',
    ],
    requiredSkills: [
      'Microeconomics and Macroeconomics',
      'Financial Accounting Basics',
      'Spreadsheet Modelling and Quantitative Analysis',
      'Statistics for Business Decisions',
      'Corporate Finance Principles',
      'SQL and Business Data Literacy',
    ],
    commonTools: ['Spreadsheets (Excel / Sheets)', 'SQL', 'Financial statements', 'Data charts'],
    entryRequirements: [
      'Degree or study in Accounting, Finance, Economics, Management, or Business Administration',
      'Strong numeracy, spreadsheet accuracy, and structured written communication',
    ],
    relatedCareers: ['Data Science', 'Software Engineering', 'Engineering'],
    dedicatedOpportunityIds: ['sciences-po-mastercard-ethiopia-2027'],
    broadOpportunityIds: [
      'chevening-uk-masters-2027-28',
      'mastercard-aau-scholars-program',
      'mastercard-partner-universities',
    ],
  },
  {
    name: 'Engineering',
    overview:
      'Engineering pathways span civil, soil and water, environmental, electrical, mechanical, and aviation systems—turning maths, physics, and design principles into resilient infrastructure.',
    responsibilities: [
      'Apply physics, hydrology, materials, or systems design to real technical problems',
      'Collect field or laboratory measurements and document technical findings',
      'Prepare specifications, schedules, and safety or environmental checks',
      'Collaborate across multidisciplinary research or construction teams',
    ],
    requiredSkills: [
      'Calculus and Differential Equations',
      'Physics and Mechanics Foundations',
      'Engineering Statistics and Data Analysis',
      'Technical Computing and Scripting',
      'Project Planning and Systems Design',
      'Research Methods and Technical Writing',
    ],
    commonTools: ['Technical computing scripts', 'CAD / modelling tools', 'Spreadsheets', 'Lab & field instruments'],
    entryRequirements: [
      'BSc or MSc study in Civil, Water, Environmental, Electrical, Mechanical, or Aerospace Engineering',
      'Strong quantitative foundation and clear research or project documentation',
    ],
    relatedCareers: ['Cloud Computing', 'Data Science', 'Business and Finance'],
    dedicatedOpportunityIds: [
      'daad-phd-soil-water-jkuat-2027',
      'daad-msc-environmental-health-jimma-2027',
    ],
    broadOpportunityIds: [
      'chevening-uk-masters-2027-28',
      'mastercard-aau-scholars-program',
      'mastercard-partner-universities',
    ],
  },
];

export const LEARNING_HUB_GROUPS: LearningSkillGroup[] = [
  {
    id: 'programming',
    title: 'Programming',
    summary:
      'Core programming logic, problem solving, data structures, and relational databases for software and engineering roles.',
    skillsCovered: [
      'JavaScript and Python basics',
      'Data structures and algorithms',
      'Relational databases and SQL',
    ],
    platforms: [
      LEARNING_PLATFORMS.freeCodeCamp,
      LEARNING_PLATFORMS.khan,
      LEARNING_PLATFORMS.coursera,
    ],
  },
  {
    id: 'web-development',
    title: 'Web Development',
    summary:
      'Open standards for building accessible websites, responsive layouts, browser APIs, and backend HTTP services.',
    skillsCovered: [
      'HTML and semantic structure',
      'CSS layouts and accessibility',
      'HTTP, REST APIs, and JavaScript',
    ],
    platforms: [
      LEARNING_PLATFORMS.mdn,
      LEARNING_PLATFORMS.freeCodeCamp,
      LEARNING_PLATFORMS.coursera,
    ],
  },
  {
    id: 'data',
    title: 'Data',
    summary:
      'Querying databases, cleaning datasets, data visualisation, and foundational machine learning concepts.',
    skillsCovered: [
      'SQL querying and spreadsheets',
      'Python data analysis',
      'Data visualisation and modelling',
    ],
    platforms: [
      LEARNING_PLATFORMS.freeCodeCamp,
      LEARNING_PLATFORMS.coursera,
      LEARNING_PLATFORMS.khan,
    ],
  },
  {
    id: 'cybersecurity-basics',
    title: 'Cybersecurity basics',
    summary:
      'Networking protocols, web security hygiene, Linux fundamentals, and risk-management principles.',
    skillsCovered: [
      'Computer networking and TCP/IP',
      'Web security and HTTP headers',
      'Information security principles',
    ],
    platforms: [
      LEARNING_PLATFORMS.khan,
      LEARNING_PLATFORMS.mdn,
      LEARNING_PLATFORMS.freeCodeCamp,
      LEARNING_PLATFORMS.coursera,
    ],
  },
  {
    id: 'maths',
    title: 'Maths',
    summary:
      'Quantitative foundations needed across engineering, data science, computer science, and economics.',
    skillsCovered: [
      'Probability and statistics',
      'Linear algebra and calculus',
      'Physics and engineering maths',
    ],
    platforms: [LEARNING_PLATFORMS.khan, LEARNING_PLATFORMS.coursera],
  },
  {
    id: 'business',
    title: 'Business',
    summary:
      'Microeconomics, macroeconomics, financial accounting, corporate finance, and quantitative business decisions.',
    skillsCovered: [
      'Micro and macroeconomics',
      'Financial accounting basics',
      'Corporate finance and spreadsheet analysis',
    ],
    platforms: [LEARNING_PLATFORMS.khan, LEARNING_PLATFORMS.coursera],
  },
];
