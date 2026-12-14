import React, { useState } from 'react';
import {
  Search,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  Compass,
  Briefcase,
  GraduationCap,
  Microscope,
  BookOpen,
  Award,
  Building2,
  Download,
} from 'lucide-react';
import {
  FeedTab,
  Opportunity,
  OpportunityActivity,
  OpportunityCategory,
  PageRoute,
  StudentProfile,
} from '../types';
import { CAREER_FIELDS } from '../data/opportunities';
import { OpportunityCard } from '../components/OpportunityCard';
import { applyFeedFilterAndOrder } from '../utils/filtering';
import { hasActiveProfile } from '../utils/matching';

interface HomePageProps {
  opportunities: Opportunity[];
  savedIds: string[];
  compareIds: string[];
  profile: StudentProfile;
  activity: Record<string, OpportunityActivity>;
  onToggleSave: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onSearchSubmit: (query: string) => void;
  onNavigateCategory: (category: OpportunityCategory) => void;
  onNavigateCareer: (career: string) => void;
  onNavigateFeed: (feed: FeedTab) => void;
  onNavigate: (page: PageRoute) => void;
  onOpenReportModal: () => void;
  showInstallApp: boolean;
  onInstallClick: () => void;
  onOpenHowToUse: () => void;
}

const CATEGORIES: {
  name: OpportunityCategory;
  note: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { name: 'Internships', note: 'Verified open roles & Ethiopian employers', icon: Briefcase },
  { name: 'Scholarships', note: 'Verified global & regional awards', icon: GraduationCap },
  { name: 'Jobs', note: 'Early-career graduate pathways', icon: Building2 },
  { name: 'Research', note: 'Doctoral & laboratory fellowships', icon: Microscope },
  { name: 'Training', note: 'Technical & leadership bootcamps', icon: BookOpen },
  { name: 'Competitions', note: 'Academic & innovation challenges', icon: Award },
];

const HOME_FEED_TABS: { id: FeedTab; label: string; description: string }[] = [
  {
    id: 'latest_discoveries',
    label: 'Latest Discoveries',
    description: 'Ordered by when Internship Compass discovered and added each listing.',
  },
  {
    id: 'recently_published',
    label: 'Recently Published',
    description:
      "Ordered by the host's official publication date when confirmed (distinct from discovery date).",
  },
  {
    id: 'closing_soon',
    label: 'Closing Soon',
    description: 'Verified open programmes with confirmed upcoming deadlines.',
  },
  {
    id: 'fully_funded',
    label: 'Fully Funded',
    description: 'Only listings whose funding is confirmed as full coverage in official records.',
  },
  {
    id: 'hot_trending',
    label: 'Hot & Trending',
    description:
      "Ranked solely by recent views and saves recorded in this browser's localStorage.",
  },
  {
    id: 'closed_historical',
    label: 'Closed / Historical',
    description: 'Past-deadline programmes kept visible for reference and early preparation.',
  },
];

export function HomePage({
  opportunities,
  savedIds,
  compareIds,
  profile,
  activity,
  onToggleSave,
  onToggleCompare,
  onOpenDetail,
  onSearchSubmit,
  onNavigateCategory,
  onNavigateCareer,
  onNavigateFeed,
  onNavigate,
  onOpenReportModal,
  showInstallApp,
  onInstallClick,
  onOpenHowToUse,
}: HomePageProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [activeHomeFeed, setActiveHomeFeed] = useState<FeedTab>('latest_discoveries');

  const profileActive = hasActiveProfile(profile);

  const feedItems = applyFeedFilterAndOrder(
    opportunities,
    activeHomeFeed,
    profile,
    activity
  ).slice(0, 4);

  const activeFeedMeta =
    HOME_FEED_TABS.find((t) => t.id === activeHomeFeed) || HOME_FEED_TABS[0];

  const recommendedItems = applyFeedFilterAndOrder(
    opportunities,
    'recommended',
    profile,
    activity
  ).slice(0, 2);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(heroQuery);
  };

  return (
    <div className="space-y-16 pb-28 sm:pb-24">
      {/* 1. Editorial Hero Split */}
      <section aria-labelledby="hero-headline" className="pt-6 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-[13px] font-heading font-semibold text-[#214C3A] tracking-wide">
              Find your direction. Discover your next opportunity.
            </p>
            <h1
              id="hero-headline"
              className="mt-3 font-heading text-[34px] sm:text-[44px] md:text-[50px] font-extrabold leading-[1.12] tracking-tight text-[#252B27]"
            >
              Your next opportunity starts here.
            </h1>
            <p className="mt-4 text-[16px] sm:text-[17px] leading-relaxed text-[#252B27]/85 max-w-[640px]">
              Opportunity intelligence built for Ethiopian university students first. Explore
              verified global scholarships and follow local employers in Ethiopia — with direct
              official links and no account required to browse.
            </p>

            {/* Big Search Bar */}
            <form onSubmit={handleHeroSearch} className="mt-7">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-5 h-5 text-[#737B74] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <label htmlFor="hero-search-input" className="sr-only">
                    Search internships, scholarships, companies, or skills
                  </label>
                  <input
                    id="hero-search-input"
                    type="text"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder="Search internships, scholarships, companies, or skills..."
                    className="w-full min-h-[52px] pl-12 pr-4 py-3 rounded-[10px] bg-white border border-[#E6E5DD] text-[15px] text-[#252B27] placeholder:text-[#737B74] focus:outline-2 focus:outline-[#214C3A]"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[52px] px-6 py-3 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[15px] whitespace-nowrap shrink-0 transition-colors"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Primary & Secondary CTAs */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[14px] transition-colors"
              >
                <span>Explore Opportunities</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-[10px] bg-white hover:bg-[#F6E9E2] border border-[#E6E5DD] text-[#252B27] font-heading font-semibold text-[14px] transition-colors"
              >
                <span>Create Your Profile</span>
              </button>
              {showInstallApp && (
                <button
                  type="button"
                  onClick={onInstallClick}
                  className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-[10px] bg-[#E6EEE7] hover:bg-[#214C3A] hover:text-white border border-[#214C3A]/20 text-[#214C3A] font-heading font-semibold text-[14px] transition-colors"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Install app</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenHowToUse}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-[10px] bg-white hover:bg-[#E6EEE7] border border-[#E6E5DD] text-[#214C3A] font-heading font-semibold text-[14px] transition-colors"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>How to use</span>
              </button>
            </div>

            {/* Subtle warm terracotta editorial note — no fake numbers */}
            <div className="mt-6 pt-5 border-t border-[#E6E5DD] flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#252B27]/80">
              <span>Browse without an account</span>
              <span aria-hidden="true">·</span>
              <span>Every listing linked to its official website</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#9E4E30] font-medium">
                No unverified roles or invented deadlines
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <img
              src="/hero-student-desk.webp"
              alt="A university student preparing an application at her desk"
              width={1920}
              height={1280}
              loading="lazy"
              decoding="async"
              className="w-full aspect-[3/2] lg:aspect-auto lg:h-full object-cover rounded-[18px] border border-[#E6E5DD]"
            />
          </div>
        </div>
      </section>

      {/* 2. Categories */}
      <section aria-labelledby="categories-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 id="categories-heading" className="font-heading text-[24px] font-bold text-[#252B27]">
              Browse by category
            </h2>
            <p className="mt-1 text-[15px] text-[#737B74]">
              Jump straight to scholarships, internships, or other pathways.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onNavigateCategory(cat.name)}
                className="text-left bg-white border border-[#E6E5DD] hover:border-[#214C3A] rounded-[14px] p-5 min-h-[84px] flex items-start gap-4 transition-colors"
              >
                <div className="w-10 h-10 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-heading text-[16px] font-bold text-[#252B27] block">
                    {cat.name}
                  </span>
                  <span className="text-[13px] text-[#737B74] mt-0.5 block">{cat.note}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Opportunity Feeds (Latest Discoveries, Recently Published, Closing Soon, Fully Funded, Hot & Trending, Closed) */}
      <section aria-labelledby="feeds-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 id="feeds-heading" className="font-heading text-[24px] font-bold text-[#252B27]">
              Opportunity feeds
            </h2>
            <p className="mt-1 text-[15px] text-[#737B74]">{activeFeedMeta.description}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateFeed(activeHomeFeed)}
            className="inline-flex items-center gap-1.5 text-[14px] font-heading font-semibold text-[#214C3A] hover:underline min-h-[44px] shrink-0"
          >
            <span>Open feed in Explore</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Feed Tabs */}
        <div role="tablist" aria-label="Home opportunity feeds" className="flex flex-wrap gap-2">
          {HOME_FEED_TABS.map((tab) => {
            const selected = activeHomeFeed === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveHomeFeed(tab.id)}
                className={`min-h-[42px] px-3.5 py-2 rounded-[10px] font-heading text-[13px] font-semibold transition-colors whitespace-nowrap ${
                  selected
                    ? 'bg-[#214C3A] text-white'
                    : 'bg-white border border-[#E6E5DD] text-[#252B27] hover:bg-[#E6EEE7]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {feedItems.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {feedItems.map((opp) => (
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
          <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 text-center">
            <p className="font-heading text-[16px] font-bold text-[#252B27]">
              No recent views or saves recorded in this browser yet
            </p>
            <p className="mt-1 text-[14px] text-[#737B74]">
              Hot &amp; Trending uses only real views and saves stored locally in this browser.
              Browse opportunities and open or save a listing to see your activity here.
            </p>
          </div>
        )}
      </section>

      {/* 4. Recommended for You (Friendly prompt, NOT a registration wall) */}
      <section aria-labelledby="recommended-heading">
        <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#E6E5DD]">
            <div className="max-w-[640px]">
              <h2
                id="recommended-heading"
                className="font-heading text-[22px] sm:text-[24px] font-bold text-[#252B27]"
              >
                Recommended for you
              </h2>
              <p className="mt-1.5 text-[15px] text-[#737B74]">
                {profileActive
                  ? 'Evaluated through our eligibility gate first, then ordered by weighted match across academic field (25%), interests (20%), location (15%), skills (15%), funding/preferences (15%), and freshness (10%).'
                  : 'Create your profile to get matches. You can still browse every opportunity freely without an account.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#F6E9E2] hover:bg-[#D47A58]/20 text-[#252B27] font-heading font-semibold text-[14px] whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{profileActive ? 'Update Preferences' : 'Create your profile to get matches'}</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {recommendedItems.map((opp) => (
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
        </div>
      </section>

      {/* 5. How It Works (3 steps) */}
      <section aria-labelledby="how-it-works-heading">
        <div className="mb-6">
          <h2 id="how-it-works-heading" className="font-heading text-[24px] font-bold text-[#252B27]">
            How Internship Compass works
          </h2>
          <p className="mt-1 text-[15px] text-[#737B74]">
            A clear path from exploration to official application.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01. Tell us about yourself',
              text: 'Optionally share your Ethiopian university, degree level, and target fields. No sign-up wall blocks your browsing.',
            },
            {
              step: '02. Discover opportunities that fit',
              text: 'Filter real scholarships by deadline, funding coverage, and eligibility, or follow Ethiopian employers for internship alerts.',
            },
            {
              step: '03. Prepare and apply',
              text: 'Track required documents and deadlines in your personal tracker, then apply directly on the official host website.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 flex flex-col justify-between"
            >
              <div>
                <h3 className="font-heading text-[18px] font-bold text-[#214C3A]">{item.step}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#737B74]">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Career Exploration Cards -> Linked to Skill Gap Analyser */}
      <section aria-labelledby="career-exploration-heading">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2
              id="career-exploration-heading"
              className="font-heading text-[24px] font-bold text-[#252B27]"
            >
              Career exploration
            </h2>
            <p className="mt-1 text-[15px] text-[#737B74]">
              Pick a career track to review foundational skills, tick what you already know, and
              find free learning resources.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate('learning_hub')}
              className="inline-flex items-center gap-1.5 text-[14px] font-heading font-semibold text-[#214C3A] hover:underline min-h-[44px]"
            >
              <span>Learning Hub</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('careers')}
              className="inline-flex items-center gap-1.5 text-[14px] font-heading font-semibold text-[#214C3A] hover:underline min-h-[44px]"
            >
              <span>Open Skill Gap Analyser</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CAREER_FIELDS.map((field) => (
            <button
              key={field.title}
              type="button"
              onClick={() => onNavigateCareer(field.title)}
              className="text-left bg-white border border-[#E6E5DD] hover:border-[#214C3A] rounded-[14px] p-5 transition-colors flex flex-col justify-between min-h-[124px]"
            >
              <div>
                <h3 className="font-heading text-[17px] font-bold text-[#252B27]">{field.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#737B74]">{field.summary}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-heading font-semibold text-[#214C3A]">
                <span>Explore {field.title} guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 7. Trust & Transparency */}
      <section aria-labelledby="trust-heading">
        <div className="bg-[#F6E9E2] border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 md:p-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 max-w-[760px]">
              <h2 id="trust-heading" className="font-heading text-[24px] font-bold text-[#252B27]">
                Built on verification and honest boundaries
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#252B27]/85">
                Students deserve reliable facts, not fabricated deadlines or padded listings. Here
                is how every opportunity on Internship Compass is handled:
              </p>
            </div>

            <figure className="lg:col-span-5">
              <img
                src="/students-campus.webp"
                alt="Two students studying together on campus"
                width={1920}
                height={1280}
                loading="lazy"
                decoding="async"
                className="w-full aspect-[3/2] object-cover rounded-[18px] border border-[#E6E5DD]"
              />
              <figcaption className="mt-2.5 text-[13px] text-[#737B74]">
                Students preparing together — find your direction, together.
              </figcaption>
            </figure>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-5">
              <ExternalLink className="w-5 h-5 text-[#214C3A]" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-[16px] font-bold text-[#252B27]">
                Linked to original sources
              </h3>
              <p className="mt-1.5 text-[14px] text-[#737B74]">
                Every opportunity links directly to its official host website. Compass never
                collects or submits applications on your behalf.
              </p>
            </div>

            <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-5">
              <ShieldCheck className="w-5 h-5 text-[#214C3A]" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-[16px] font-bold text-[#252B27]">
                Verification visible
              </h3>
              <p className="mt-1.5 text-[14px] text-[#737B74]">
                Dates, verification status, and past/closed intakes are displayed clearly. If a
                deadline is unconfirmed, it is marked Verification pending.
              </p>
            </div>

            <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-5">
              <CheckCircle2 className="w-5 h-5 text-[#D47A58]" aria-hidden="true" />
              <h3 className="mt-3 font-heading text-[16px] font-bold text-[#252B27]">
                Report incorrect info
              </h3>
              <p className="mt-1.5 text-[14px] text-[#737B74]">
                Spot a changed deadline or broken link? Flag it immediately so listings stay
                trustworthy for Ethiopian students.
              </p>
              <button
                type="button"
                onClick={onOpenReportModal}
                className="mt-3 inline-flex items-center text-[13px] font-heading font-semibold text-[#214C3A] hover:underline min-h-[36px]"
              >
                Report an issue
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section aria-labelledby="final-cta-heading">
        <div className="bg-[#214C3A] text-white rounded-[18px] p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-[600px]">
            <div className="flex items-center gap-2 text-[#E6EEE7] text-[13px] font-heading font-semibold">
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Internship Compass</span>
            </div>
            <h2
              id="final-cta-heading"
              className="mt-2 font-heading text-[24px] sm:text-[28px] font-bold leading-snug"
            >
              Ready to plan your next step?
            </h2>
            <p className="mt-2 text-[15px] text-white/85">
              Compare verified scholarships closing soon, explore open internships, follow Ethiopian
              employers, and organise your deadlines in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="min-h-[46px] px-5 py-2.5 rounded-[10px] bg-white hover:bg-[#F7F5EF] text-[#214C3A] font-heading font-semibold text-[14px] whitespace-nowrap transition-colors"
            >
              Explore Opportunities
            </button>
            <button
              type="button"
              onClick={() => onNavigate('internships')}
              className="min-h-[46px] px-5 py-2.5 rounded-[10px] border border-white/35 hover:bg-white/10 text-white font-heading font-semibold text-[14px] whitespace-nowrap transition-colors"
            >
              Follow Employers
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
