import { useState } from 'react';
import { Bell, Menu, X } from 'lucide-react';
import { DemoUser, PageRoute } from '../types';
import { CompassLogo } from './CompassLogo';
import { getBackendStatus } from '../lib/backendStatus';

interface HeaderProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  demoUser: DemoUser | null;
  savedCount: number;
  compareCount: number;
  unreadNotificationCount: number;
}

export function Header({
  currentPage,
  onNavigate,
  demoUser,
  savedCount,
  compareCount,
  unreadNotificationCount,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const backend = getBackendStatus();

  const navItems: { page: PageRoute; label: string }[] = [
    { page: 'explore', label: 'Explore' },
    { page: 'scholarships', label: 'Scholarships' },
    { page: 'internships', label: 'Internships' },
    { page: 'careers', label: 'Careers' },
    { page: 'compare', label: compareCount > 0 ? `Compare (${compareCount})` : 'Compare' },
    { page: 'tracker', label: savedCount > 0 ? `Tracker (${savedCount})` : 'Tracker' },
    { page: 'dashboard', label: 'Dashboard' },
  ];

  const handleNav = (page: PageRoute) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F5EF]/95 backdrop-blur-sm border-b border-[#E6E5DD]">
      <div className="max-w-[1200px] mx-auto px-[18px] md:px-[40px] h-16 flex items-center justify-between gap-4 xl:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center text-left min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#214C3A] rounded-[10px]"
          aria-label="Internship Compass Home"
        >
          <CompassLogo />
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-[13.5px] font-heading font-semibold"
        >
          {navItems.map((item) => {
            const isActive =
              currentPage === item.page ||
              (item.page === 'careers' &&
                (currentPage === 'career_detail' || currentPage === 'learning_hub'));
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => handleNav(item.page)}
                className={`whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors min-h-[44px] ${
                  isActive
                    ? 'text-[#214C3A] border-[#214C3A]'
                    : 'text-[#737B74] border-transparent hover:text-[#252B27]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Notification Bell + Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('notifications')}
            aria-label={
              unreadNotificationCount > 0
                ? `Notifications (${unreadNotificationCount} unread)`
                : 'Notifications'
            }
            className={`relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[10px] border transition-colors ${
              currentPage === 'notifications' ||
              currentPage === 'saved_searches' ||
              currentPage === 'notification_preferences'
                ? 'bg-[#E6EEE7] border-[#214C3A]/30 text-[#214C3A]'
                : 'bg-white border-[#E6E5DD] text-[#252B27] hover:bg-[#E6EEE7]'
            }`}
          >
            <Bell className="w-5 h-5" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#D47A58] text-white font-heading text-[11px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleNav(demoUser ? 'profile' : 'login')}
            className="hidden lg:inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            {demoUser ? 'My Profile' : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-[10px] border border-[#E6E5DD] bg-white text-[#252B27]"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E6E5DD] bg-white">
          <nav
            aria-label="Mobile navigation"
            className="max-w-[1200px] mx-auto px-[18px] py-4 flex flex-col gap-1"
          >
            {navItems.map((item) => {
              const isActive = currentPage === item.page;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => handleNav(item.page)}
                  className={`w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#E6EEE7] text-[#214C3A]'
                      : 'text-[#252B27] hover:bg-[#F7F5EF]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="my-2 border-t border-[#E6E5DD]" />
            <button
              type="button"
              onClick={() => handleNav('learning_hub')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Learning Hub
            </button>
            <button
              type="button"
              onClick={() => handleNav('calendar')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Opportunity Calendar
            </button>
            <button
              type="button"
              onClick={() => handleNav('cv_builder')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              CV Builder
            </button>
            <button
              type="button"
              onClick={() => handleNav('document_vault')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Document Vault
            </button>
            <button
              type="button"
              onClick={() => handleNav('notifications')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Notifications ({unreadNotificationCount} unread)
            </button>
            <button
              type="button"
              onClick={() => handleNav('saved_searches')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Saved Searches
            </button>
            <button
              type="button"
              onClick={() => handleNav('student_experiences')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Student Experiences
            </button>
            <button
              type="button"
              onClick={() => handleNav('profile')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Profile &amp; Preferences
            </button>
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className="w-full text-left px-3 py-3 min-h-[44px] rounded-[10px] font-heading text-[15px] font-semibold text-[#252B27] hover:bg-[#F7F5EF]"
            >
              Admin Workspace (Demo)
            </button>
            <button
              type="button"
              onClick={() => handleNav(demoUser ? 'dashboard' : 'login')}
              className="mt-2 w-full text-center px-4 py-3 min-h-[44px] rounded-[10px] bg-[#214C3A] text-white font-heading text-[15px] font-semibold"
            >
              {demoUser ? `Signed in: ${demoUser.name}` : (backend.connected ? 'Sign In / Register' : 'Demo Sign In / Register')}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
