import { MessageSquare } from 'lucide-react';
import { PageRoute } from '../types';

interface StudentExperiencesPageProps {
  onNavigate: (page: PageRoute) => void;
}

export function StudentExperiencesPage({ onNavigate }: StudentExperiencesPageProps) {
  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-6 max-w-[760px]">
      <div>
        <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
          Community &amp; Stories
        </p>
        <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
          Student experiences
        </h1>
      </div>

      <section className="bg-white border border-[#E6E5DD] rounded-[18px] p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-[12px] bg-[#E6EEE7] text-[#214C3A] flex items-center justify-center mx-auto">
          <MessageSquare className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
          Coming soon — only verified student experiences will be shown here. None yet.
        </h2>
        <p className="text-[14px] text-[#737B74] max-w-[520px] mx-auto leading-relaxed">
          Internship Compass will never publish invented quotes, testimonials, or unverified alumni
          outcomes. Real Ethiopian student application stories will appear here once submitted and
          verified.
        </p>

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
          >
            Explore verified listings
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
          >
            Open Application Tracker
          </button>
        </div>
      </section>
    </div>
  );
}
