import { ArrowRight, CheckSquare, Square, ExternalLink } from 'lucide-react';
import { PageRoute } from '../types';

interface CareersPageProps {
  selectedCareer: string;
  onSelectCareer: (career: string) => void;
  checkedSkills: string[];
  onToggleSkill: (skillKey: string) => void;
  onExploreField: (field: string) => void;
  onNavigate: (page: PageRoute) => void;
}

interface CareerSkillResource {
  skill: string;
  resourceName: 'freeCodeCamp' | 'MDN Web Docs' | 'Coursera free audit' | 'Khan Academy';
  resourceUrl: string;
  accessNote: string;
}

interface CareerTrack {
  name: string;
  overview: string;
  skills: CareerSkillResource[];
}

const RESOURCES = {
  freeCodeCamp: {
    name: 'freeCodeCamp' as const,
    url: 'https://www.freecodecamp.org',
    note: 'Free open curriculum — check the site for free options',
  },
  mdn: {
    name: 'MDN Web Docs' as const,
    url: 'https://developer.mozilla.org',
    note: 'Free open web documentation',
  },
  coursera: {
    name: 'Coursera free audit' as const,
    url: 'https://www.coursera.org',
    note: 'Check the site for free options',
  },
  khan: {
    name: 'Khan Academy' as const,
    url: 'https://www.khanacademy.org',
    note: 'Free open learning platform',
  },
};

export const CAREER_TRACKS: CareerTrack[] = [
  {
    name: 'Software Engineering',
    overview:
      'Design, build, test, and maintain reliable software applications, APIs, and web or mobile systems.',
    skills: [
      {
        skill: 'HTML, CSS, and Web Fundamentals',
        resourceName: RESOURCES.mdn.name,
        resourceUrl: RESOURCES.mdn.url,
        accessNote: RESOURCES.mdn.note,
      },
      {
        skill: 'JavaScript and Programming Logic',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'Data Structures and Algorithms',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Relational Databases and SQL',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'Version Control and Collaboration',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'Backend APIs and Testing',
        resourceName: RESOURCES.mdn.name,
        resourceUrl: RESOURCES.mdn.url,
        accessNote: RESOURCES.mdn.note,
      },
    ],
  },
  {
    name: 'Cybersecurity',
    overview:
      'Protect networks, applications, and organisational infrastructure through threat analysis, secure configuration, and incident response.',
    skills: [
      {
        skill: 'Computer Networking Fundamentals',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Web Security and HTTP Basics',
        resourceName: RESOURCES.mdn.name,
        resourceUrl: RESOURCES.mdn.url,
        accessNote: RESOURCES.mdn.note,
      },
      {
        skill: 'Linux and Command-Line Basics',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'Information Security Principles',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'Scripting for Automation (Python / Bash)',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'Risk Assessment and Governance',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
    ],
  },
  {
    name: 'Data Science',
    overview:
      'Collect, clean, analyse, and model structured and unstructured data to answer research and organisational questions.',
    skills: [
      {
        skill: 'Probability and Statistics',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Linear Algebra and Calculus Foundations',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Python Programming for Data Analysis',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'SQL and Data Querying',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'Data Visualisation',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'Applied Machine Learning Basics',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
    ],
  },
  {
    name: 'Cloud Computing',
    overview:
      'Deploy, automate, and scale distributed computing infrastructure, storage, and reliable cloud services.',
    skills: [
      {
        skill: 'Internet Protocols and Networking',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Operating Systems and Linux Fundamentals',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'Web Services and APIs',
        resourceName: RESOURCES.mdn.name,
        resourceUrl: RESOURCES.mdn.url,
        accessNote: RESOURCES.mdn.note,
      },
      {
        skill: 'Containers and Automation Scripting',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'Cloud Architecture Principles',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'Security and Access Management',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
    ],
  },
  {
    name: 'Business and Finance',
    overview:
      'Analyse financial performance, manage budgets, evaluate economic policy, and support strategic decisions.',
    skills: [
      {
        skill: 'Microeconomics and Macroeconomics',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Financial Accounting Basics',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Spreadsheet Modelling and Quantitative Analysis',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'Statistics for Business Decisions',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Corporate Finance Principles',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'SQL and Business Data Literacy',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
    ],
  },
  {
    name: 'Engineering',
    overview:
      'Apply mathematics, physics, and technical design across civil, water, electrical, mechanical, and environmental systems.',
    skills: [
      {
        skill: 'Calculus and Differential Equations',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Physics and Mechanics Foundations',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Engineering Statistics and Data Analysis',
        resourceName: RESOURCES.khan.name,
        resourceUrl: RESOURCES.khan.url,
        accessNote: RESOURCES.khan.note,
      },
      {
        skill: 'Technical Computing and Scripting',
        resourceName: RESOURCES.freeCodeCamp.name,
        resourceUrl: RESOURCES.freeCodeCamp.url,
        accessNote: RESOURCES.freeCodeCamp.note,
      },
      {
        skill: 'Project Planning and Systems Design',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
      {
        skill: 'Research Methods and Technical Writing',
        resourceName: RESOURCES.coursera.name,
        resourceUrl: RESOURCES.coursera.url,
        accessNote: RESOURCES.coursera.note,
      },
    ],
  },
];

export function CareersPage({
  selectedCareer,
  onSelectCareer,
  checkedSkills,
  onToggleSkill,
  onExploreField,
  onNavigate,
}: CareersPageProps) {
  const activeTrack =
    CAREER_TRACKS.find((c) => c.name === selectedCareer) || CAREER_TRACKS[0];

  const makeSkillKey = (careerName: string, skillName: string) =>
    `${careerName}::${skillName}`;

  const haveCount = activeTrack.skills.filter((s) =>
    checkedSkills.includes(makeSkillKey(activeTrack.name, s.skill))
  ).length;

  const missingSkills = activeTrack.skills.filter(
    (s) => !checkedSkills.includes(makeSkillKey(activeTrack.name, s.skill))
  );

  return (
    <div className="pt-6 sm:pt-8 pb-14 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-[760px]">
          <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
            Career Exploration &amp; Skill Gap Analyser
          </p>
          <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
            Explore careers and check your skill gaps
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-[#737B74]">
            Choose a career field below, tick the foundational skills you already have, and review
            well-known free learning platforms for the remaining skills. Your checklist saves
            locally in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('learning_hub')}
          className="min-h-[44px] px-4 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#214C3A] font-heading text-[14px] font-semibold whitespace-nowrap self-start md:self-auto"
        >
          Open Learning Hub
        </button>
      </div>

      {/* Career Selector Tabs */}
      <div
        role="tablist"
        aria-label="Choose a career path"
        className="flex flex-wrap gap-2"
      >
        {CAREER_TRACKS.map((track) => {
          const isSelected = track.name === activeTrack.name;
          return (
            <button
              key={track.name}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectCareer(track.name)}
              className={`min-h-[44px] px-4 py-2 rounded-[10px] font-heading text-[14px] font-semibold transition-colors whitespace-nowrap ${
                isSelected
                  ? 'bg-[#214C3A] text-white'
                  : 'bg-white border border-[#E6E5DD] text-[#252B27] hover:bg-[#E6EEE7]'
              }`}
            >
              {track.name}
            </button>
          );
        })}
      </div>

      {/* Active Career Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Required Skills Checklist */}
        <section className="lg:col-span-6 bg-white border border-[#E6E5DD] rounded-[18px] p-6 space-y-5">
          <div>
            <h2 className="font-heading text-[22px] font-bold text-[#252B27]">
              {activeTrack.name}
            </h2>
            <p className="mt-1.5 text-[14px] text-[#737B74] leading-relaxed">
              {activeTrack.overview}
            </p>
          </div>

          <div className="pt-3 border-t border-[#E6E5DD] flex items-center justify-between text-[14px]">
            <span className="font-heading font-bold text-[#252B27]">
              Tick the skills you already have
            </span>
            <span className="font-heading font-bold text-[#214C3A] tabular-nums">
              {haveCount}/{activeTrack.skills.length} checked
            </span>
          </div>

          <ul className="space-y-2.5">
            {activeTrack.skills.map((item) => {
              const key = makeSkillKey(activeTrack.name, item.skill);
              const checked = checkedSkills.includes(key);
              return (
                <li key={item.skill}>
                  <button
                    type="button"
                    onClick={() => onToggleSkill(key)}
                    aria-pressed={checked}
                    className={`w-full text-left min-h-[48px] px-4 py-3 rounded-[10px] border flex items-center gap-3 transition-colors ${
                      checked
                        ? 'bg-[#E6EEE7] border-[#214C3A]/30 text-[#214C3A]'
                        : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27] hover:bg-white'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-5 h-5 shrink-0 text-[#214C3A]" />
                    ) : (
                      <Square className="w-5 h-5 shrink-0 text-[#737B74]" />
                    )}
                    <span className="text-[14px] font-medium">{item.skill}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="pt-3 border-t border-[#E6E5DD] flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('career_detail')}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
            >
              <span>View {activeTrack.name} career guide</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onExploreField(activeTrack.name)}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
            >
              Explore {activeTrack.name} opportunities
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
            >
              Update Profile Skills
            </button>
          </div>
        </section>

        {/* Right: Missing Skills & Free Resources */}
        <section className="lg:col-span-6 bg-white border border-[#E6E5DD] rounded-[18px] p-6 space-y-5">
          <div>
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              Skills to build ({missingSkills.length} remaining)
            </h2>
            <p className="mt-1 text-[14px] text-[#737B74]">
              Suggested open learning homepages for each remaining skill. Always confirm current
              access terms on the destination site.
            </p>
          </div>

          {missingSkills.length === 0 ? (
            <div className="bg-[#E6EEE7] border border-[#214C3A]/20 rounded-[14px] p-5">
              <p className="font-heading text-[16px] font-bold text-[#214C3A]">
                All listed foundational skills checked
              </p>
              <p className="mt-1.5 text-[14px] text-[#252B27]">
                You have ticked all core skills listed for {activeTrack.name}. Explore verified
                opportunities or follow Ethiopian employers in this field.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {missingSkills.map((item) => (
                <li
                  key={item.skill}
                  className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-heading text-[15px] font-bold text-[#252B27]">
                      {item.skill}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#737B74]">
                      Suggested platform: <strong className="text-[#252B27]">{item.resourceName}</strong>{' '}
                      · {item.accessNote}
                    </p>
                  </div>
                  <a
                    href={item.resourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-[10px] bg-white border border-[#E6E5DD] hover:border-[#214C3A] text-[#214C3A] font-heading text-[13px] font-semibold whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <span>{item.resourceName}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
