import { ArrowLeft, ArrowRight, BookOpen, Compass } from 'lucide-react';
import { CAREER_DETAILS } from '../data/careerData';
import { computeDeadlineInfo, ORGANISATIONS_TO_FOLLOW } from '../data/opportunities';
import { Opportunity, OrganisationToFollow, PageRoute, StudentProfile } from '../types';
import { OpportunityCard } from '../components/OpportunityCard';

interface CareerDetailPageProps {
  careerName: string;
  opportunities: Opportunity[];
  organisations?: OrganisationToFollow[];
  profile: StudentProfile;
  savedIds: string[];
  compareIds: string[];
  onSelectCareer: (career: string) => void;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function CareerDetailPage({
  careerName,
  opportunities,
  organisations = ORGANISATIONS_TO_FOLLOW,
  profile,
  savedIds,
  compareIds,
  onSelectCareer,
  onToggleSave,
  onToggleCompare,
  onOpenDetail,
  onNavigate,
}: CareerDetailPageProps) {
  const career =
    CAREER_DETAILS.find((c) => c.name === careerName) || CAREER_DETAILS[0];

  const visibleOpportunities = opportunities.filter(
    (o) => o.adminStatus !== 'Draft' && o.adminStatus !== 'Rejected'
  );

  const dedicatedMatches = career.dedicatedOpportunityIds
    .map((id) => visibleOpportunities.find((o) => o.id === id))
    .filter((o): o is Opportunity => Boolean(o));

  const broadMatches = career.broadOpportunityIds
    .map((id) => visibleOpportunities.find((o) => o.id === id))
    .filter((o): o is Opportunity => Boolean(o));

  const matchingOrgs = organisations.filter((org) =>
    org.fields.some((f) => f.toLowerCase() === career.name.toLowerCase())
  );

  return (
    <div className="pt-6 sm:pt-8 pb-24 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('careers')}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 -ml-3 rounded-[10px] text-[14px] font-heading font-semibold text-[#214C3A] hover:bg-[#E6EEE7]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Skill Gap Analyser</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('careers')}
            className="min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[13px] font-semibold"
          >
            Skill Gap Analyser
          </button>
          <button
            type="button"
            onClick={() => onNavigate('learning_hub')}
            className="min-h-[42px] px-3.5 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <BookOpen className="w-4 h-4" />
            <span>Learning Hub</span>
          </button>
        </div>
      </div>

      {/* Career Overview Header */}
      <header className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 max-w-[920px]">
        <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
          Career Pathway Guide
        </p>
        <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
          {career.name}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#252B27] max-w-[760px]">
          {career.overview}
        </p>
      </header>

      {/* Core Intelligence Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-3">
          <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
            Common responsibilities
          </h2>
          <ul className="space-y-2 list-disc pl-5 text-[14px] text-[#252B27] leading-relaxed">
            {career.responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-3">
          <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
            Required foundational skills
          </h2>
          <ul className="space-y-2 list-disc pl-5 text-[14px] text-[#252B27] leading-relaxed">
            {career.requiredSkills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('careers')}
              className="inline-flex items-center gap-1.5 text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
            >
              <span>Check these in the Skill Gap Analyser</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-3">
          <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
            Common tools &amp; technologies
          </h2>
          <div className="flex flex-wrap gap-2">
            {career.commonTools.map((tool) => (
              <span
                key={tool}
                className="px-3 py-1.5 rounded-[10px] bg-[#F7F5EF] border border-[#E6E5DD] text-[13px] font-medium text-[#252B27]"
              >
                {tool}
              </span>
            ))}
          </div>
        </section>

        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-3">
          <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
            Typical entry-level requirements
          </h2>
          <ul className="space-y-2 list-disc pl-5 text-[14px] text-[#252B27] leading-relaxed">
            {career.entryRequirements.map((req) => (
              <li key={req}>{req}</li>
            ))}
          </ul>
        </section>
      </div>

      {/* Matching Real Opportunities (Strict Honesty) */}
      <section className="space-y-4">
        <div>
          <h2 className="font-heading text-[22px] font-bold text-[#252B27]">
            Matching opportunities in {career.name}
          </h2>
          <p className="mt-1 text-[14px] text-[#737B74]">
            Only verified listings that specifically match {career.name} are shown below.
          </p>
        </div>

        {dedicatedMatches.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {dedicatedMatches.map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={opp}
                profile={profile}
                isSaved={savedIds.includes(opp.id)}
                isCompared={compareIds.includes(opp.id)}
                compareDisabled={compareIds.length >= 3}
                onToggleSave={onToggleSave}
                onToggleCompare={onToggleCompare}
                onOpenDetail={onOpenDetail}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-2">
            <p className="font-heading text-[17px] font-bold text-[#252B27]">
              No matching listing right now
            </p>
            <p className="text-[14px] text-[#737B74]">
              There is no open {career.name}-specific internship or single-subject scholarship in
              the verified directory right now.
            </p>
          </div>
        )}
      </section>

      {/* Programmes open to many fields */}
      {broadMatches.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              Programmes open to many fields
            </h2>
            <p className="mt-1 text-[14px] text-[#737B74]">
              These multidisciplinary scholarships are open to many fields (check closed/historical
              or verification-pending status before planning).
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {broadMatches.map((opp) => {
              const dl = computeDeadlineInfo(opp);
              return (
                <article
                  key={opp.id}
                  className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[12px] font-heading font-semibold">
                      <span className="text-[#214C3A]">Open to many fields</span>
                      <span aria-hidden="true">·</span>
                      <span className={dl.isClosed ? 'text-[#C44D4D]' : 'text-[#B7791F]'}>
                        {dl.badgeText}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-heading text-[16px] font-bold text-[#252B27]">
                      {opp.title}
                    </h3>
                    <p className="mt-1 text-[13px] text-[#737B74]">{opp.deadlineDisplay}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(opp.id)}
                    className="min-h-[40px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] hover:border-[#214C3A] text-[#214C3A] font-heading text-[13px] font-semibold self-start"
                  >
                    View details
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Ethiopian employers to watch in this field */}
      {matchingOrgs.length > 0 && (
        <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
              Ethiopian organisations in {career.name}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('internships')}
              className="text-[13px] font-heading font-semibold text-[#214C3A] hover:underline"
            >
              Follow on Internships page
            </button>
          </div>
          <p className="text-[13px] text-[#737B74]">
            {dedicatedMatches.some((o) => o.category === 'Internships')
              ? 'Follow these Ethiopian organisations on the Internships page to watch for new roles:'
              : 'No verified open internship from these employers right now — follow them on the Internships page to watch for future openings:'}
          </p>
          <div className="flex flex-wrap gap-2">
            {matchingOrgs.map((org) => (
              <span
                key={org.id}
                className="px-3 py-1.5 rounded-[10px] bg-[#F7F5EF] border border-[#E6E5DD] text-[13px] font-medium text-[#252B27]"
              >
                {org.name}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Related Career Paths */}
      <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-[#214C3A]" />
          <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
            Related career paths
          </h2>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {career.relatedCareers.map((rel) => (
            <button
              key={rel}
              type="button"
              onClick={() => onSelectCareer(rel)}
              className="min-h-[42px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] hover:bg-[#E6EEE7] hover:border-[#214C3A] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
            >
              <span>{rel}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#214C3A]" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
