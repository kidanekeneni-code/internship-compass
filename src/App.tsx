import { useEffect, useState } from 'react';
import {
  DemoUser,
  DiscoveryCheckLog,
  DiscoveryCheckResult,
  ExploreFilters,
  FeedTab,
  IssueReport,
  LocalNotification,
  NotificationPreferences,
  Opportunity,
  OpportunityActivity,
  OpportunityCategory,
  PageRoute,
  ReminderLeadTime,
  ReviewItemStatus,
  ReviewQueueItem,
  SavedSearch,
  SourceRegistryItem,
  StudentProfile,
  TrackedApplication,
  TrackerStatus,
  VaultDocumentItem,
} from './types';
import {
  clearProfileStorage,
  loadActivity,
  loadCareerCheckedSkills,
  loadCompareIds,
  loadDemoUser,
  loadDiscoveryQueue,
  loadDocumentVault,
  loadFollowedOrgs,
  loadNotificationPrefs,
  loadNotifications,
  loadOpportunities,
  loadProfile,
  loadReports,
  loadReviewQueue,
  loadSavedIds,
  loadSavedSearches,
  loadSources,
  loadTracker,
  resetOpportunitiesToDefault,
  saveActivity,
  saveCareerCheckedSkills,
  saveCompareIds,
  saveDemoUser,
  saveDiscoveryQueue,
  saveDocumentVault,
  saveFollowedOrgs,
  saveNotificationPrefs,
  saveNotifications,
  saveOpportunities,
  saveProfile,
  saveReports,
  saveReviewQueue,
  saveSavedIds,
  saveSavedSearches,
  saveSources,
  saveTracker,
} from './utils/storage';
import { computeDeadlineInfo, REFERENCE_DATE_LABEL } from './data/opportunities';
import { INITIAL_REVIEW_QUEUE, INITIAL_SOURCE_REGISTRY } from './data/adminWorkflowData';
import { getSessionWithFallback } from './lib/authService';
import { DEFAULT_FILTERS, filterAndSortOpportunities } from './utils/filtering';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ReportModal } from './components/ReportModal';
import { CompareBar } from './components/CompareBar';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage';
import { ComparePage } from './pages/ComparePage';
import { CareersPage } from './pages/CareersPage';
import { CareerDetailPage } from './pages/CareerDetailPage';
import { LearningHubPage } from './pages/LearningHubPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { TrackerPage } from './pages/TrackerPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SavedSearchesPage, formatSavedSearchSummary } from './pages/SavedSearchesPage';
import { NotificationPreferencesPage } from './pages/NotificationPreferencesPage';
import { CvBuilderPage } from './pages/CvBuilderPage';
import { CalendarPage } from './pages/CalendarPage';
import { DocumentVaultPage } from './pages/DocumentVaultPage';
import { StudentExperiencesPage } from './pages/StudentExperiencesPage';
import { AdminPage } from './pages/AdminPage';
import { AdminSourcesPage } from './pages/AdminSourcesPage';
import { AdminReviewQueuePage } from './pages/AdminReviewQueuePage';
import { AuthPage } from './pages/AuthPage';

function leadTimeToDays(leadTime: ReminderLeadTime): number | null {
  if (leadTime === '7d') return 7;
  if (leadTime === '3d') return 3;
  if (leadTime === '1d') return 1;
  return null;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [previousListPage, setPreviousListPage] = useState<PageRoute>('explore');
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string | null>(null);
  const [selectedCareer, setSelectedCareer] = useState<string>('Software Engineering');

  const [opportunities, setOpportunities] = useState<Opportunity[]>(() => loadOpportunities());
  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedIds());
  const [compareIds, setCompareIds] = useState<string[]>(() => loadCompareIds());
  const [followedOrgIds, setFollowedOrgIds] = useState<string[]>(() => loadFollowedOrgs());
  const [tracker, setTracker] = useState<TrackedApplication[]>(() => loadTracker());
  const [profile, setProfile] = useState<StudentProfile>(() => loadProfile());
  const [demoUser, setDemoUser] = useState<DemoUser | null>(() => loadDemoUser());
  const [reports, setReports] = useState<IssueReport[]>(() => loadReports());
  const [activity, setActivity] = useState<Record<string, OpportunityActivity>>(() =>
    loadActivity()
  );
  const [careerCheckedSkills, setCareerCheckedSkills] = useState<string[]>(() =>
    loadCareerCheckedSkills()
  );
  const [sources, setSources] = useState<SourceRegistryItem[]>(() => loadSources());
  const [discoveryQueue, setDiscoveryQueue] = useState<DiscoveryCheckLog[]>(() =>
    loadDiscoveryQueue()
  );
  const [reviewQueue, setReviewQueue] = useState<ReviewQueueItem[]>(() => loadReviewQueue());
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>(() => loadSavedSearches());
  const [notifications, setNotifications] = useState<LocalNotification[]>(() =>
    loadNotifications()
  );
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(() =>
    loadNotificationPrefs()
  );
  const [documentVault, setDocumentVault] = useState<VaultDocumentItem[]>(() =>
    loadDocumentVault()
  );

  const [filters, setFilters] = useState<ExploreFilters>(DEFAULT_FILTERS);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportInitialId, setReportInitialId] = useState<string | undefined>(undefined);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentPage, selectedOpportunityId]);

  useEffect(() => {
    let cancelled = false;
    getSessionWithFallback().then((res) => {
      if (!cancelled && res.mode === 'supabase') {
        setDemoUser(res.user);
        saveDemoUser(res.user);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Evaluate real local deadline reminders when tracker or preferences update
  useEffect(() => {
    if (notificationPrefs.pauseAll || !notificationPrefs.deadlineRemindersEnabled) return;

    const candidates: LocalNotification[] = [];
    for (const entry of tracker) {
      const lead = entry.reminderLeadTime || 'none';
      const threshold = leadTimeToDays(lead);
      if (threshold === null) continue;
      const opp = opportunities.find((o) => o.id === entry.opportunityId);
      if (!opp || !opp.deadlineIso) continue;
      const dl = computeDeadlineInfo(opp);
      if (dl.isClosed || dl.isUnconfirmed || dl.daysLeft === null) continue;
      if (dl.daysLeft <= threshold) {
        const dedupId = `notif-dl-${opp.id}-${lead}`;
        candidates.push({
          id: dedupId,
          title: `Deadline reminder: ${opp.title}`,
          message: `${dl.badgeText} (${opp.deadlineDisplay}) — within your ${threshold}-day reminder window.`,
          createdAt: REFERENCE_DATE_LABEL,
          read: false,
          type: 'deadline_reminder',
          opportunityId: opp.id,
        });
      }
    }

    if (candidates.length === 0) return;

    setNotifications((prev) => {
      const existingIds = new Set(prev.map((n) => n.id));
      const fresh = candidates.filter((c) => !existingIds.has(c.id));
      if (fresh.length === 0) return prev;
      const next = [...fresh, ...prev];
      saveNotifications(next);
      return next;
    });
  }, [tracker, opportunities, notificationPrefs.pauseAll, notificationPrefs.deadlineRemindersEnabled]);

  const recordOpportunityActivity = (id: string, type: 'view' | 'save') => {
    setActivity((prev) => {
      const existing = prev[id] || { views: 0, saves: 0, lastActivityAt: 0 };
      const next: Record<string, OpportunityActivity> = {
        ...prev,
        [id]: {
          views: existing.views + (type === 'view' ? 1 : 0),
          saves: existing.saves + (type === 'save' ? 1 : 0),
          lastActivityAt: Date.now(),
        },
      };
      saveActivity(next);
      return next;
    });
  };

  const navigate = (page: PageRoute) => {
    if (page === 'scholarships') {
      setFilters({ ...DEFAULT_FILTERS, category: 'Scholarships' });
    } else if (page === 'internships') {
      setFilters({ ...DEFAULT_FILTERS, category: 'Internships' });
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

  const handleNavigateCareer = (career: string) => {
    setSelectedCareer(career);
    setCurrentPage('career_detail');
  };

  const handleNavigateFeed = (feed: FeedTab) => {
    setFilters({ ...DEFAULT_FILTERS, feed });
    setCurrentPage('explore');
  };

  const handleOpenDetail = (id: string) => {
    if (
      currentPage === 'explore' ||
      currentPage === 'scholarships' ||
      currentPage === 'internships' ||
      currentPage === 'home' ||
      currentPage === 'dashboard' ||
      currentPage === 'tracker' ||
      currentPage === 'compare' ||
      currentPage === 'career_detail' ||
      currentPage === 'calendar' ||
      currentPage === 'notifications'
    ) {
      setPreviousListPage(currentPage);
    }
    recordOpportunityActivity(id, 'view');
    setSelectedOpportunityId(id);
    setCurrentPage('detail');
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      saveSavedIds(next);

      if (!exists) {
        recordOpportunityActivity(id, 'save');
        setTracker((prevTracker) => {
          if (prevTracker.some((t) => t.opportunityId === id)) return prevTracker;
          const nextTracker: TrackedApplication[] = [
            ...prevTracker,
            {
              opportunityId: id,
              status: 'Saved',
              notes: '',
              updatedAt: REFERENCE_DATE_LABEL,
              documentChecklist: {},
              reminderLeadTime: 'none',
              history: [
                {
                  id: `th-${id}-${Date.now()}`,
                  date: REFERENCE_DATE_LABEL,
                  summary: `${REFERENCE_DATE_LABEL} — Added to tracker (Saved)`,
                },
              ],
            },
          ];
          saveTracker(nextTracker);
          return nextTracker;
        });
      }
      return next;
    });
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        const next = prev.filter((item) => item !== id);
        saveCompareIds(next);
        return next;
      }
      if (prev.length >= 3) {
        return prev;
      }
      const next = [...prev, id];
      saveCompareIds(next);
      return next;
    });
  };

  const handleClearCompare = () => {
    setCompareIds([]);
    saveCompareIds([]);
  };

  const handleToggleCareerSkill = (skillKey: string) => {
    setCareerCheckedSkills((prev) => {
      const next = prev.includes(skillKey)
        ? prev.filter((s) => s !== skillKey)
        : [...prev, skillKey];
      saveCareerCheckedSkills(next);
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
      const existing = prev.find((t) => t.opportunityId === opportunityId);
      const next: TrackedApplication[] = existing
        ? prev.map((t) => {
            if (t.opportunityId !== opportunityId) return t;
            const prevStatus = t.status;
            const existingHistory = t.history || [];
            const updatedHistory =
              prevStatus === status
                ? existingHistory
                : [
                    {
                      id: `th-${opportunityId}-${Date.now()}-${Math.random()
                        .toString(36)
                        .slice(2, 6)}`,
                      date: REFERENCE_DATE_LABEL,
                      summary: `${REFERENCE_DATE_LABEL} — Status changed from ${prevStatus} to ${status}`,
                    },
                    ...existingHistory,
                  ];
            return {
              ...t,
              status,
              updatedAt: REFERENCE_DATE_LABEL,
              history: updatedHistory,
            };
          })
        : [
            ...prev,
            {
              opportunityId,
              status,
              notes: '',
              updatedAt: REFERENCE_DATE_LABEL,
              documentChecklist: {},
              reminderLeadTime: 'none',
              history: [
                {
                  id: `th-${opportunityId}-${Date.now()}`,
                  date: REFERENCE_DATE_LABEL,
                  summary: `${REFERENCE_DATE_LABEL} — Added to tracker (${status})`,
                },
              ],
            },
          ];
      saveTracker(next);
      return next;
    });
  };

  const handleUpdateTrackerNotes = (opportunityId: string, notes: string) => {
    setTracker((prev) => {
      const exists = prev.some((t) => t.opportunityId === opportunityId);
      const next: TrackedApplication[] = exists
        ? prev.map((t) =>
            t.opportunityId === opportunityId
              ? { ...t, notes, updatedAt: REFERENCE_DATE_LABEL }
              : t
          )
        : [
            ...prev,
            {
              opportunityId,
              status: 'Saved',
              notes,
              updatedAt: REFERENCE_DATE_LABEL,
              documentChecklist: {},
              reminderLeadTime: 'none',
              history: [
                {
                  id: `th-${opportunityId}-${Date.now()}`,
                  date: REFERENCE_DATE_LABEL,
                  summary: `${REFERENCE_DATE_LABEL} — Added to tracker (Saved)`,
                },
              ],
            },
          ];
      saveTracker(next);
      return next;
    });
  };

  const handleToggleTrackedDocument = (opportunityId: string, docName: string) => {
    setSavedIds((prev) => {
      if (prev.includes(opportunityId)) return prev;
      const next = [...prev, opportunityId];
      saveSavedIds(next);
      return next;
    });

    setTracker((prev) => {
      const existing = prev.find((t) => t.opportunityId === opportunityId);
      const next: TrackedApplication[] = existing
        ? prev.map((t) => {
            if (t.opportunityId !== opportunityId) return t;
            const currentDocs = t.documentChecklist || {};
            return {
              ...t,
              updatedAt: REFERENCE_DATE_LABEL,
              documentChecklist: {
                ...currentDocs,
                [docName]: !currentDocs[docName],
              },
            };
          })
        : [
            ...prev,
            {
              opportunityId,
              status: 'Saved',
              notes: '',
              updatedAt: REFERENCE_DATE_LABEL,
              documentChecklist: { [docName]: true },
              reminderLeadTime: 'none',
              history: [
                {
                  id: `th-${opportunityId}-${Date.now()}`,
                  date: REFERENCE_DATE_LABEL,
                  summary: `${REFERENCE_DATE_LABEL} — Added to tracker (Saved)`,
                },
              ],
            },
          ];
      saveTracker(next);
      return next;
    });
  };

  const handleSetReminderLeadTime = (opportunityId: string, leadTime: ReminderLeadTime) => {
    setTracker((prev) => {
      const existing = prev.find((t) => t.opportunityId === opportunityId);
      const label =
        leadTime === 'none'
          ? 'Cleared deadline reminder'
          : `Set deadline reminder (${leadTime.replace('d', ' days')} before deadline)`;
      const next: TrackedApplication[] = existing
        ? prev.map((t) =>
            t.opportunityId === opportunityId
              ? {
                  ...t,
                  reminderLeadTime: leadTime,
                  updatedAt: REFERENCE_DATE_LABEL,
                  history: [
                    {
                      id: `th-${opportunityId}-rem-${Date.now()}`,
                      date: REFERENCE_DATE_LABEL,
                      summary: `${REFERENCE_DATE_LABEL} — ${label}`,
                    },
                    ...(t.history || []),
                  ],
                }
              : t
          )
        : [
            ...prev,
            {
              opportunityId,
              status: 'Saved',
              notes: '',
              updatedAt: REFERENCE_DATE_LABEL,
              documentChecklist: {},
              reminderLeadTime: leadTime,
              history: [
                {
                  id: `th-${opportunityId}-rem-${Date.now()}`,
                  date: REFERENCE_DATE_LABEL,
                  summary: `${REFERENCE_DATE_LABEL} — Added to tracker & ${label.toLowerCase()}`,
                },
              ],
            },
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

  const handleSaveSearch = (searchFilters: ExploreFilters, customName?: string) => {
    const cleanName =
      customName && customName.trim()
        ? customName.trim()
        : formatSavedSearchSummary(searchFilters);
    const newSearch: SavedSearch = {
      id: `srch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      filters: { ...searchFilters },
      createdAt: REFERENCE_DATE_LABEL,
    };
    const nextSearches = [newSearch, ...savedSearches];
    setSavedSearches(nextSearches);
    saveSavedSearches(nextSearches);

    if (!notificationPrefs.pauseAll) {
      const matchCount = filterAndSortOpportunities(
        opportunities,
        searchFilters,
        profile,
        activity
      ).length;
      const newNotif: LocalNotification = {
        id: `notif-srch-${newSearch.id}`,
        title: `Saved search created: ${cleanName}`,
        message: `${
          matchCount === 1 ? '1 verified listing matches' : `${matchCount} verified listings match`
        } your saved filter set right now.`,
        createdAt: REFERENCE_DATE_LABEL,
        read: false,
        type: 'saved_search',
        savedSearchId: newSearch.id,
      };
      const nextNotifs = [newNotif, ...notifications];
      setNotifications(nextNotifs);
      saveNotifications(nextNotifs);
    }
  };

  const handleApplySavedSearch = (search: SavedSearch) => {
    setFilters({ ...search.filters });
    setCurrentPage('explore');
  };

  const handleDeleteSavedSearch = (id: string) => {
    const next = savedSearches.filter((s) => s.id !== id);
    setSavedSearches(next);
    saveSavedSearches(next);
  };

  const handleMarkNotificationRead = (id: string) => {
    const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    setNotifications(next);
    saveNotifications(next);
  };

  const handleMarkAllNotificationsRead = () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    saveNotifications(next);
  };

  const handleClearNotifications = () => {
    setNotifications([]);
    saveNotifications([]);
  };

  const handleSaveNotificationPrefs = (next: NotificationPreferences) => {
    setNotificationPrefs(next);
    saveNotificationPrefs(next);
  };

  const handleSaveDocuments = (next: VaultDocumentItem[]) => {
    setDocumentVault(next);
    saveDocumentVault(next);
  };

  const handleSaveProfile = (nextProfile: StudentProfile) => {
    setProfile(nextProfile);
    saveProfile(nextProfile);
  };

  const handleClearProfile = () => {
    const reset = clearProfileStorage();
    setProfile(reset);
  };

  const handleSaveOpportunities = (next: Opportunity[]) => {
    setOpportunities(next);
    saveOpportunities(next);
  };

  const handleResetOpportunities = () => {
    const defaults = resetOpportunitiesToDefault();
    setOpportunities(defaults);
  };

  const handleRunSourceCheck = (
    sourceId: string,
    result: DiscoveryCheckResult,
    checkedAtLabel: string
  ) => {
    const target = sources.find((s) => s.id === sourceId);
    const updatedSources = sources.map((s) =>
      s.id === sourceId
        ? {
            ...s,
            lastChecked: checkedAtLabel,
            lastChange: result,
            healthStatus:
              result === 'Change found — sent to review'
                ? ('Needs attention' as const)
                : ('Healthy' as const),
          }
        : s
    );
    setSources(updatedSources);
    saveSources(updatedSources);

    const logEntry: DiscoveryCheckLog = {
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sourceId,
      sourceName: target?.name || sourceId,
      checkedAt: checkedAtLabel,
      result,
    };
    const nextQueue = [logEntry, ...discoveryQueue].slice(0, 50);
    setDiscoveryQueue(nextQueue);
    saveDiscoveryQueue(nextQueue);
  };

  const handleResetSources = () => {
    setSources(INITIAL_SOURCE_REGISTRY);
    saveSources(INITIAL_SOURCE_REGISTRY);
    setDiscoveryQueue([]);
    saveDiscoveryQueue([]);
  };

  const handleUpdateReviewStatus = (itemId: string, nextStatus: ReviewItemStatus) => {
    const updated = reviewQueue.map((item) =>
      item.id === itemId ? { ...item, status: nextStatus } : item
    );
    setReviewQueue(updated);
    saveReviewQueue(updated);
  };

  const handleResetReviewQueue = () => {
    setReviewQueue(INITIAL_REVIEW_QUEUE);
    saveReviewQueue(INITIAL_REVIEW_QUEUE);
  };

  const handleLogin = (user: DemoUser) => {
    setDemoUser(user);
    saveDemoUser(user);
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

  const unreadNotificationCount = notifications.filter((n) => !n.read).length;

  const showFloatingCompareBar = compareIds.length > 0 && currentPage !== 'compare';

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#252B27]">
      <Header
        currentPage={currentPage}
        onNavigate={navigate}
        demoUser={demoUser}
        savedCount={trackedCount}
        compareCount={compareIds.length}
        unreadNotificationCount={unreadNotificationCount}
      />

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-[18px] md:px-[40px]">
        {currentPage === 'home' && (
          <HomePage
            opportunities={opportunities}
            savedIds={savedIds}
            compareIds={compareIds}
            profile={profile}
            activity={activity}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onOpenDetail={handleOpenDetail}
            onSearchSubmit={handleHeroSearch}
            onNavigateCategory={handleNavigateCategory}
            onNavigateCareer={handleNavigateCareer}
            onNavigateFeed={handleNavigateFeed}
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
            compareIds={compareIds}
            followedOrgIds={followedOrgIds}
            savedSearches={savedSearches}
            profile={profile}
            activity={activity}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onToggleFollowOrg={handleToggleFollowOrg}
            onSaveSearch={handleSaveSearch}
            onApplySavedSearch={handleApplySavedSearch}
            onDeleteSavedSearch={handleDeleteSavedSearch}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'detail' && selectedOpportunity && (
          <OpportunityDetailPage
            opportunity={selectedOpportunity}
            allOpportunities={opportunities}
            profile={profile}
            isSaved={savedIds.includes(selectedOpportunity.id)}
            isCompared={compareIds.includes(selectedOpportunity.id)}
            compareDisabled={compareIds.length >= 3}
            compareIds={compareIds}
            hasCompareBar={showFloatingCompareBar}
            trackerStatus={
              tracker.find((t) => t.opportunityId === selectedOpportunity.id)?.status ||
              (savedIds.includes(selectedOpportunity.id) ? 'Saved' : undefined)
            }
            trackedEntry={tracker.find((t) => t.opportunityId === selectedOpportunity.id)}
            savedIds={savedIds}
            onBack={() => setCurrentPage(previousListPage)}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onSetTrackerStatus={handleSetTrackerStatus}
            onToggleTrackedDocument={handleToggleTrackedDocument}
            onOpenDetail={handleOpenDetail}
            onReportIssue={(id) => handleOpenReport(id)}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'compare' && (
          <ComparePage
            opportunities={opportunities}
            compareIds={compareIds}
            profile={profile}
            onToggleCompare={handleToggleCompare}
            onClearCompare={handleClearCompare}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'careers' && (
          <CareersPage
            selectedCareer={selectedCareer}
            onSelectCareer={setSelectedCareer}
            checkedSkills={careerCheckedSkills}
            onToggleSkill={handleToggleCareerSkill}
            onExploreField={handleNavigateField}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'career_detail' && (
          <CareerDetailPage
            careerName={selectedCareer}
            opportunities={opportunities}
            profile={profile}
            savedIds={savedIds}
            compareIds={compareIds}
            onSelectCareer={setSelectedCareer}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'learning_hub' && <LearningHubPage onNavigate={navigate} />}

        {currentPage === 'dashboard' && (
          <DashboardPage
            opportunities={opportunities}
            savedIds={savedIds}
            compareIds={compareIds}
            followedOrgIds={followedOrgIds}
            tracker={tracker}
            profile={profile}
            activity={activity}
            demoUser={demoUser}
            unreadNotificationCount={unreadNotificationCount}
            savedSearchesCount={savedSearches.length}
            vaultDocumentCount={documentVault.length}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'profile' && (
          <ProfilePage
            profile={profile}
            onSaveProfile={handleSaveProfile}
            onClearProfile={handleClearProfile}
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
            onToggleTrackedDocument={handleToggleTrackedDocument}
            onSetReminderLeadTime={handleSetReminderLeadTime}
            onRemoveFromTracker={handleRemoveFromTracker}
            onToggleFollowOrg={handleToggleFollowOrg}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'notifications' && (
          <NotificationsPage
            notifications={notifications}
            notificationsPaused={notificationPrefs.pauseAll}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onClearNotifications={handleClearNotifications}
            onOpenOpportunity={handleOpenDetail}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'saved_searches' && (
          <SavedSearchesPage
            savedSearches={savedSearches}
            opportunities={opportunities}
            profile={profile}
            activity={activity}
            onApplySavedSearch={handleApplySavedSearch}
            onDeleteSavedSearch={handleDeleteSavedSearch}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'notification_preferences' && (
          <NotificationPreferencesPage
            preferences={notificationPrefs}
            onSavePreferences={handleSaveNotificationPrefs}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'cv_builder' && (
          <CvBuilderPage profile={profile} onNavigate={navigate} />
        )}

        {currentPage === 'calendar' && (
          <CalendarPage
            opportunities={opportunities}
            savedIds={savedIds}
            tracker={tracker}
            onOpenDetail={handleOpenDetail}
          />
        )}

        {currentPage === 'document_vault' && (
          <DocumentVaultPage
            documents={documentVault}
            onSaveDocuments={handleSaveDocuments}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'student_experiences' && (
          <StudentExperiencesPage onNavigate={navigate} />
        )}

        {currentPage === 'admin' && (
          <AdminPage
            opportunities={opportunities}
            reports={reports}
            onSaveOpportunities={handleSaveOpportunities}
            onResetOpportunities={handleResetOpportunities}
            onClearReport={handleClearReport}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'admin_sources' && (
          <AdminSourcesPage
            sources={sources}
            discoveryQueue={discoveryQueue}
            opportunities={opportunities}
            onRunSourceCheck={handleRunSourceCheck}
            onResetSources={handleResetSources}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'admin_review' && (
          <AdminReviewQueuePage
            reviewQueue={reviewQueue}
            onUpdateReviewStatus={handleUpdateReviewStatus}
            onResetReviewQueue={handleResetReviewQueue}
            onOpenDetail={handleOpenDetail}
            onNavigate={navigate}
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
        <Footer
          onNavigate={navigate}
          onOpenReportModal={() => handleOpenReport()}
          hasCompareBar={showFloatingCompareBar}
        />
      )}
      {currentPage === 'detail' && (
        <div className="hidden lg:block">
          <Footer
            onNavigate={navigate}
            onOpenReportModal={() => handleOpenReport()}
            hasCompareBar={showFloatingCompareBar}
          />
        </div>
      )}

      {showFloatingCompareBar && (
        <CompareBar
          compareIds={compareIds}
          opportunities={opportunities}
          hideOnMobile={currentPage === 'detail'}
          onOpenCompare={() => navigate('compare')}
          onClearCompare={handleClearCompare}
        />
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
