import { ArrowLeft, BookOpen, ExternalLink } from 'lucide-react';
import { LEARNING_HUB_GROUPS } from '../data/careerData';
import { PageRoute } from '../types';

interface LearningHubPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function LearningHubPage({ onNavigate }: LearningHubPageProps) {
  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('careers')}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 -ml-3 rounded-[10px] text-[14px] font-heading font-semibold text-[#214C3A] hover:bg-[#E6EEE7]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Skill Gap Analyser</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('careers')}
          className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[13px] font-semibold"
        >
          Open Skill Gap Analyser
        </button>
      </div>

      <div className="max-w-[760px]">
        <div className="inline-flex items-center gap-2 text-[13px] font-heading font-semibold text-[#214C3A]">
          <BookOpen className="w-4 h-4" />
          <span>Learning Hub</span>
        </div>
        <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
          Free &amp; open learning platforms by skill group
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#737B74]">
          Direct links to established open educational homepages grouped by skill area. We do not
          invent specific course titles, prices, or certificates — check the destination site for
          free options and current access rules.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {LEARNING_HUB_GROUPS.map((group) => (
          <section
            key={group.id}
            className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-3">
              <h2 className="font-heading text-[20px] font-bold text-[#252B27]">{group.title}</h2>
              <p className="text-[14px] text-[#737B74] leading-relaxed">{group.summary}</p>
              <ul className="space-y-1 list-disc pl-5 text-[13.5px] text-[#252B27]">
                {group.skillsCovered.map((sk) => (
                  <li key={sk}>{sk}</li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-[#E6E5DD] space-y-2.5">
              <p className="text-[12px] font-heading font-bold uppercase tracking-wide text-[#737B74]">
                Open learning platforms
              </p>
              <ul className="space-y-2">
                {group.platforms.map((platform) => (
                  <li
                    key={`${group.id}-${platform.name}`}
                    className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-heading text-[14px] font-bold text-[#252B27]">
                        {platform.name}
                      </p>
                      <p className="text-[12px] text-[#737B74]">{platform.note}</p>
                    </div>
                    <a
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-white border border-[#E6E5DD] hover:border-[#214C3A] text-[#214C3A] font-heading text-[12px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>Visit site</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
