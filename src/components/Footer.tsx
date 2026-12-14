import { BookOpen, Download } from 'lucide-react';
import { PageRoute } from '../types';
import { CompassLogo } from './CompassLogo';
import { getBackendStatus } from '../lib/backendStatus';

interface FooterProps {
  onNavigate: (page: PageRoute) => void;
  onOpenReportModal: () => void;
  hasCompareBar?: boolean;
  showInstallApp?: boolean;
  onInstallClick?: () => void;
  onOpenHowToUse?: () => void;
}

export function Footer({
  onNavigate,
  onOpenReportModal,
  hasCompareBar = false,
  showInstallApp = false,
  onInstallClick,
  onOpenHowToUse,
}: FooterProps) {
  const backend = getBackendStatus();
  return (
    <footer
      className={`border-t border-[#E6E5DD] bg-white mt-16 ${
        hasCompareBar ? 'pb-28 sm:pb-24' : ''
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-[18px] md:px-[40px] py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <CompassLogo />
            <p className="mt-3 text-[14px] leading-relaxed text-[#737B74]">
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
            <ul className="space-y-1.5 text-[14px]">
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
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('learning_hub')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Learning Hub
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('student_experiences')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Student Experiences
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-[14px] font-bold text-[#252B27] mb-3">
              Student Tools
            </h3>
            <ul className="space-y-1.5 text-[14px]">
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
                  onClick={() => onNavigate('calendar')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Opportunity Calendar
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('cv_builder')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  CV Builder
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('document_vault')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Document Vault
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('notifications')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Notifications
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('saved_searches')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Saved Searches
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('notification_preferences')}
                  className="text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                >
                  Notification Preferences
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-[14px] font-bold text-[#252B27] mb-3">
              Workspace &amp; Verification
            </h3>
            <ul className="space-y-1.5 text-[14px]">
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
{backend.connected ? 'Sign In / Register' : 'Demo Sign In / Register'}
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
              {onOpenHowToUse && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenHowToUse}
                    className="inline-flex items-center gap-1.5 text-[#737B74] hover:text-[#214C3A] py-1 min-h-[36px] text-left"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>How to use</span>
                  </button>
                </li>
              )}
              {showInstallApp && onInstallClick && (
                <li>
                  <button
                    type="button"
                    onClick={onInstallClick}
                    className="inline-flex items-center gap-1.5 text-[#214C3A] font-medium hover:underline py-1 min-h-[36px] text-left"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Install app</span>
                  </button>
                </li>
              )}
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
          <span>{backend.connected ? 'Backend connected - data syncs when you sign in' : 'Local demo storage active · No real personal data leaves your browser'}</span>
        </div>
      </div>
    </footer>
  );
}
