import { PageRoute } from '../types';
import { CompassLogo } from './CompassLogo';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onOpenReportModal: () => void;
  hasCompareBar?: boolean;
}

export function Footer({ onNavigate, onOpenReportModal, hasCompareBar = false }: FooterProps) {
  return (
    <footer
      className={`border-t border-[#E6E5DD] bg-white mt-16 ${
        hasCompareBar ? 'pb-28 sm:pb-20' : ''
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-[18px] md:px-[40px] py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <CompassLogo />
            <p className="mt-3 text-[14px] leading-relaxed text-[#737B74] max-w-[420px]">
              Find your direction. Discover your next opportunity. Built for Ethiopian university
              students seeking verified internships and global scholarships, with direct links to
              official application portals.
            </p>
            <p className="mt-3 text-[13px] text-[#737B74]">
              Browse freely without an account. Always confirm final dates and eligibility on the
              official host website.
            </p>
          </div>

          <div>
            <h3 className="font-heading text-[14px] font-bold text-[#252B27] mb-3">
              Opportunities
            </h3>
            <ul className="space-y-2 text-[14px]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Explore All
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('scholarships')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Global Scholarships
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Compare Scholarships
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('internships')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Organisations to Follow
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('careers')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Careers &amp; Skill Gap Analyser
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-[14px] font-bold text-[#252B27] mb-3">
              Student Workspace
            </h3>
            <ul className="space-y-2 text-[14px]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Application Tracker
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Student Dashboard
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Profile &amp; Preferences
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Demo Sign In / Register
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Admin Verification (Demo)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenReportModal}
                  className="text-[#D47A58] hover:text-[#252B27] py-1 min-h-[36px] text-left font-medium"
                >
                  Report incorrect info
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E6E5DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-[#737B74]">
          <span>Internship Compass · Ethiopian University Student Opportunity Directory</span>
          <span>Local demo storage active · No real personal data leaves your browser</span>
        </div>
      </div>
    </footer>
  );
}
