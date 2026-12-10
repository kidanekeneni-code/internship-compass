import { useEffect, useState } from 'react';
import {
  DemoUser,
  ExploreFilters,
  IssueReport,
  Opportunity,
  OpportunityCategory,
  PageRoute,
  StudentProfile,
  TrackedApplication,
  TrackerStatus,
} from './types';
import {
  loadDemoUser,
  loadFollowedOrgs,
  loadOpportunities,
  loadProfile,
  loadReports,
  loadSavedIds,
  loadTracker,
  resetOpportunitiesToDefault,
  saveDemoUser,
  saveFollowedOrgs,
  saveOpportunities,
  saveProfile,
  saveReports,
  saveSavedIds,
  saveTracker,
} from './utils/storage';
import { DEFAULT_FILTERS } from './utils/filtering';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ReportModal } from './components/ReportModal';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { TrackerPage } from './pages/TrackerPage';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [previousListPage, setPreviousListPage] = useState<PageRoute>('explore');
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string | null>(null);

  const [opportunities, setOpportunities] = useState<Opportunity[]>(() => loadOpportunities());
  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedIds());
  const [followedOrgIds, setFollowedOrgIds] = useState<string[]>(() => loadFollowedOrgs());
  const [tracker, setTracker] = useState<TrackedApplication[]>(() => loadTracker());
  const [profile, setProfile] = useState<StudentProfile>(() => loadProfile());
  const [demoUser, setDemoUser] = useState<DemoUser | null>(() => loadDemoUser());
  const [reports, setReports] = useState<IssueReport[]>(() => loadReports());

  const [filters, setFilters] = useState<ExploreFilters>(DEFAULT_FILTERS);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportInitialId, setReportInitialId] = useState<string | undefined>(undefined);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentPage, selectedOpportunityId]);

  const navigate = (page: PageRoute) => {
    if (page === 'scholarships') {
      setFilters({ ...DEFAULT_FILTERS, category: 'Scholarships' });
    } else if (page === 'internships') {
      setFilters({ ...DEFAULT_FILTERS, category: 'Internships' });
    } else if (page === 'explore') {
      // Preserve existing filters if coming from detail/search, otherwise leave as is
    }
    setCurrentPage(page);
  };

  const handleHeroSearch = (query: string) => {
    setFilters({ ...DEFAULT_FILTERS, query });
    setCurrentPage('explore');
  };

  const handleNavigateCategory = (category: OpportunityCategory) => {
    setFilters({ ...DEFAULT_FILTERS, category });
    if (category === 'Scholarships') {
      setCurrentPage('scholarships');
    } else if (category === 'Internships') {
      setCurrentPage('internships');
    } else {
      setCurrentPage('explore');
    }
  };

  const handleNavigateField = (field: string) => {
    setFilters({ ...DEFAULT_FILTERS, field });
    setCurrentPage('explore');
  };

  const handleOpenDetail = (id: string) => {
    if (
      currentPage === 'explore' ||
      currentPage === 'scholarships' ||
      currentPage === 'internships' ||
      currentPage === 'home' ||
      currentPage === 'dashboard' ||
      currentPage === 'tracker'
    ) {
      setPreviousListPage(currentPage);
    }
    setSelectedOpportunityId(id);
    setCurrentPage('detail');
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      saveSavedIds(next);

      if (!exists) {
        // Also ensure it is present in tracker if not already tracked
        setTracker((prevTracker) => {
          if (prevTracker.some((t) => t.opportunityId === id)) return prevTracker;
          const nextTracker: TrackedApplication[] = [
            ...prevTracker,
            { opportunityId: id, status: 'Saved', notes: '', updatedAt: '2026-12-10' },
          ];
          saveTracker(nextTracker);
          return nextTracker;
        });
      }
      return next;
    });
  };

  const handleToggleFollowOrg = (orgId: string) => {
    setFollowedOrgIds((prev) => {
      const next = prev.includes(orgId)
        ? prev.filter((id) => id !== orgId)
        : [...prev, orgId];
      saveFollowedOrgs(next);
      return next;
    });
  };

  const handleSetTrackerStatus = (opportunityId: string, status: TrackerStatus) => {
    setSavedIds((prev) => {
      if (prev.includes(opportunityId)) return prev;
      const next = [...prev, opportunityId];
      saveSavedIds(next);
      return next;
    });

    setTracker((prev) => {
      const exists = prev.some((t) => t.opportunityId === opportunityId);
      const next = exists
        ? prev.map((t) =>
            t.opportunityId === opportunityId
              ? { ...t, status, updatedAt: '2026-12-10' }
              : t
          )
        : [
            ...prev,
            { opportunityId, status, notes: '', updatedAt: '2026-12-10' },
          ];
      saveTracker(next);
      return next;
    });
  };

  const handleUpdateTrackerNotes = (opportunityId: string, notes: string) => {
    setTracker((prev) => {
      const exists = prev.some((t) => t.opportunityId === opportunityId);
      const next = exists
        ? prev.map((t) =>
            t.opportunityId === opportunityId
              ? { ...t, notes, updatedAt: '2026-12-10' }
              : t
          )
        : [
            ...prev,
            { opportunityId, status: 'Saved' as TrackerStatus, notes, updatedAt: '2026-12-10' },
          ];
      saveTracker(next);
      return next;
    });
  };

  const handleRemoveFromTracker = (opportunityId: string) => {
    setSavedIds((prev) => {
      const next = prev.filter((id) => id !== opportunityId);
      saveSavedIds(next);
      return next;
    });
    setTracker((prev) => {
      const next = prev.filter((t) => t.opportunityId !== opportunityId);
      saveTracker(next);
      return next;
    });
  };

  const handleSaveProfile = (nextProfile: StudentProfile) => {
    setProfile(nextProfile);
    saveProfile(nextProfile);
  };

  const handleSaveOpportunities = (next: Opportunity[]) => {
    setOpportunities(next);
    saveOpportunities(next);
  };

  const handleResetOpportunities = () => {
    const defaults = resetOpportunitiesToDefault();
    setOpportunities(defaults);
  };

  const handleLogin = (user: DemoUser) => {
    setDemoUser(user);
    saveDemoUser(user);
    if (!profile.fullName) {
      const updated = {
        ...profile,
        fullName: user.name,
        university: profile.university || user.university,
      };
      setProfile(updated);
      saveProfile(updated);
    }
  };

  const handleLogout = () => {
    setDemoUser(null);
    saveDemoUser(null);
  };

  const handleOpenReport = (opportunityId?: string) => {
    setReportInitialId(opportunityId);
    setReportModalOpen(true);
  };

  const handleSubmitReport = (
    opportunityId: string,
    opportunityTitle: string,
    reason: string,
    details: string
  ) => {
    const newReport: IssueReport = {
      id: `rep-${Date.now()}`,
      opportunityId,
      opportunityTitle,
      reason,
      details,
      createdAt: '2026-12-10',
    };
    const next = [newReport, ...reports];
    setReports(next);
    saveReports(next);
  };

  const handleClearReport = (reportId: string) => {
    const next = reports.filter((r) => r.id !== reportId);
    setReports(next);
    saveReports(next);
  };

  const selectedOpportunity =
    opportunities.find((o) => o.id === selectedOpportunityId) || opportunities[0];

  const trackedCount = Array.from(
    new Set([...savedIds, ...tracker.map((t) => t.opportunityId)])
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#252B27]">
      <Header
        currentPage={currentPage}
        onNavigate={navigate}
        demoUser={demoUser}
        savedCount={trackedCount}
      />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-[18px] md:px-[40px]">
        {currentPage === 'home' && (
          <HomePage
            opportunities={opportunities}
            savedIds={savedIds}
            profile={profile}
            onToggleSave={handleToggleSave}
            onOpenDetail={handleOpenDetail}
            onSearchSubmit={handleHeroSearch}
            onNavigateCategory={handleNavigateCategory}
            onNavigateField={handleNavigateField}
            onNavigate={navigate}
            onOpenReportModal={() => handleOpenReport()}
          />
        )}

        {(currentPage === 'explore' ||
          currentPage === 'scholarships' ||
          currentPage === 'internships') && (
          <ExplorePage
            mode={currentPage}
            opportunities={opportunities}
            filters={filters}
            onChangeFilters={setFilters}
            savedIds={savedIds}
            followedOrgIds={followedOrgIds}
            profile={profile}
            onToggleSave={handleToggleSave}
            onToggleFollowOrg={handleToggleFollowOrg}
            onOpenDetail={handleOpenDetail}
          />
        )}

        {currentPage === 'detail' && selectedOpportunity && (
          <OpportunityDetailPage
            opportunity={selectedOpportunity}
            allOpportunities={opportunities}
            isSaved={savedIds.includes(selectedOpportunity.id)}
            trackerStatus={
              tracker.find((t) => t.opportunityId === selectedOpportunity.id)?.status ||
              (savedIds.includes(selectedOpportunity.id) ? 'Saved' : undefined)
            }
            savedIds={savedIds}
            onBack={() => setCurrentPage(previousListPage)}
            onToggleSave={handleToggleSave}
            onSetTrackerStatus={handleSetTrackerStatus}
            onOpenDetail={handleOpenDetail}
            onReportIssue={(id) => handleOpenReport(id)}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            opportunities={opportunities}
            savedIds={savedIds}
            followedOrgIds={followedOrgIds}
            tracker={tracker}
            profile={profile}
            demoUser={demoUser}
            onToggleSave={handleToggleSave}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'profile' && (
          <ProfilePage
            profile={profile}
            onSaveProfile={handleSaveProfile}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'tracker' && (
          <TrackerPage
            opportunities={opportunities}
            savedIds={savedIds}
            followedOrgIds={followedOrgIds}
            tracker={tracker}
            onSetTrackerStatus={handleSetTrackerStatus}
            onUpdateTrackerNotes={handleUpdateTrackerNotes}
            onRemoveFromTracker={handleRemoveFromTracker}
            onToggleFollowOrg={handleToggleFollowOrg}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'admin' && (
          <AdminPage
            opportunities={opportunities}
            reports={reports}
            onSaveOpportunities={handleSaveOpportunities}
            onResetOpportunities={handleResetOpportunities}
            onClearReport={handleClearReport}
          />
        )}

        {(currentPage === 'login' || currentPage === 'register') && (
          <AuthPage
            mode={currentPage}
            demoUser={demoUser}
            onLogin={handleLogin}
            onLogout={handleLogout}
            onNavigate={navigate}
          />
        )}
      </main>

      {currentPage !== 'detail' && (
        <Footer onNavigate={navigate} onOpenReportModal={() => handleOpenReport()} />
      )}
      {currentPage === 'detail' && (
        <div className="hidden lg:block">
          <Footer onNavigate={navigate} onOpenReportModal={() => handleOpenReport()} />
        </div>
      )}

      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        opportunities={opportunities}
        initialOpportunityId={reportInitialId}
        onSubmitReport={handleSubmitReport}
      />
    </div>
  );
}
