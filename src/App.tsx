import { useEffect, useState } from 'react';
import {
  DataSourceInfo,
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
  OrganisationToFollow,
  PageRoute,
  ReminderLeadTime,
  ReviewItemStatus,
  ReviewQueueItem,
  SavedSearch,
  SourceRegistryItem,
  StudentProfile,
  TrackedApplication,
  TrackerStatus,
  UserRole,
  VaultDocumentItem,
} from './types';
import {
  clearProfileStorage,
  DEFAULT_PROFILE,
  loadActivity,
  loadCareerCheckedSkills,
  loadCompareIds,
  loadDemoUser,
  loadDiscoveryQueue,
  loadDismissedAlertKeys,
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
  loadUserDeviceNotes,
  resetOpportunitiesToDefault,
  saveActivity,
  saveCareerCheckedSkills,
  saveCompareIds,
  saveDemoUser,
  saveDiscoveryQueue,
  saveDismissedAlertKeys,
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
  saveUserDeviceNotes,
} from './utils/storage';
import {
  computeDeadlineInfo,
  getCurrentDateLabel,
  getCurrentIsoDate,
  ORGANISATIONS_TO_FOLLOW,
} from './data/opportunities';
import { INITIAL_REVIEW_QUEUE, INITIAL_SOURCE_REGISTRY } from './data/adminWorkflowData';
import { getSessionWithFallback } from './lib/authService';
import {
  adminCreateOpportunityInDb,
  adminCreateReviewQueueItemInDb,
  adminCreateSourceInDb,
  adminDecideReviewQueueItemInDb,
  adminLoadReviewQueueFromDb,
  adminLoadSourcesFromDb,
  adminRecheckOpportunityInDb,
  adminSyncBaselineSourcesInDb,
  adminUpdateOpportunityInDb,
  adminUpdateSourceInDb,
  AdminOpportunityCreateInput,
  AdminOpportunityUpdateInput,
  evaluateReviewItemCompleteness,
} from './lib/adminService';
import { loadPublicCatalog } from './lib/dataService';
import { loadCloudDocuments } from './lib/documentVaultService';
import { supabase } from './lib/supabaseClient';
import {
  fetchSignedInUserRole,
  loadUserSyncedData,
  syncApplication,
  syncClearNotifications,
  syncCreateNotificationIdempotent,
  syncCreateSavedSearch,
  syncDeleteSavedSearch,
  syncDocumentChecklist,
  syncMarkAllNotificationsRead,
  syncMarkNotificationRead,
  syncNotificationPreferences,
  syncProfileAndFollowedOrgs,
  syncRemoveApplication,
  syncSavedOpportunity,
} from './lib/userSyncService';
import { buildNotificationDedupeKey, generatePendingAlerts } from './utils/alertEngine';
import { DEFAULT_FILTERS, filterAndSortOpportunities } from './utils/filtering';
import { usePWAInstall } from './hooks/usePWAInstall';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ReportModal } from './components/ReportModal';
import { CompareBar } from './components/CompareBar';
import { InstallInstructionsModal } from './components/InstallInstructionsModal';
import { HowToUseModal } from './components/HowToUseModal';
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
  const [organisations, setOrganisations] = useState<OrganisationToFollow[]>(
    () => ORGANISATIONS_TO_FOLLOW
  );
  const [dataSource, setDataSource] = useState<DataSourceInfo>(() => ({
    source: 'local',
    orgCount: ORGANISATIONS_TO_FOLLOW.length,
    oppCount: loadOpportunities().length,
  }));
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [userSyncLoaded, setUserSyncLoaded] = useState<boolean>(() => !supabase);
  const [syncBanner, setSyncBanner] = useState<{
    tone: 'success' | 'warning';
    message: string;
  } | null>(null);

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
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [howToUseOpen, setHowToUseOpen] = useState(false);

  const { isInstalled, isIOS, triggerInstall } = usePWAInstall();

  const isSupabaseSignedIn = Boolean(supabase && supabaseUserId);

  const showSyncResult = (ok: boolean, successLabel = 'Synced') => {
    if (ok) {
      setSyncBanner({ tone: 'success', message: successLabel });
    } else {
      setSyncBanner({
        tone: 'warning',
        message: 'Saved on this device. Could not sync yet.',
      });
    }
  };

  useEffect(() => {
    if (!syncBanner || syncBanner.tone !== 'success') return;
    const timer = window.setTimeout(() => {
      setSyncBanner((curr) => (curr?.tone === 'success' ? null : curr));
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [syncBanner]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [currentPage, selectedOpportunityId]);

  useEffect(() => {
    if (currentPage !== 'home') return;
    try {
      const seenKey = 'ic_how_to_use_seen_v1';
      if (window.localStorage.getItem(seenKey) === '1') return;
      const timer = window.setTimeout(() => {
        try {
          if (window.localStorage.getItem(seenKey) === '1') return;
          window.localStorage.setItem(seenKey, '1');
          setHowToUseOpen(true);
        } catch {
          setHowToUseOpen(true);
        }
      }, 800);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, [currentPage]);

  const handleCloseHowToUse = () => {
    try {
      window.localStorage.setItem('ic_how_to_use_seen_v1', '1');
    } catch {
      // Ignore storage failures in private browsing.
    }
    setHowToUseOpen(false);
  };

  const handleInstallClick = async () => {
    const outcome = await triggerInstall();
    if (outcome === 'unavailable') {
      setInstallModalOpen(true);
    }
  };

  // Initial load: fetch public catalog from Supabase (with silent local fallback) and hydrate active Supabase session
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const [catalog, sessionRes] = await Promise.all([
        loadPublicCatalog(),
        getSessionWithFallback(),
      ]);
      if (cancelled) return;

      setOpportunities(catalog.opportunities);
      setOrganisations(catalog.organisations);
      setDataSource(catalog.dataSource);

      if (sessionRes.mode === 'supabase') {
        setDemoUser(sessionRes.user);
        saveDemoUser(sessionRes.user);

        if (sessionRes.user?.id) {
          setSupabaseUserId(sessionRes.user.id);
          const [syncRes, docsRes] = await Promise.all([
            loadUserSyncedData(
              {
                id: sessionRes.user.id,
                email: sessionRes.user.email,
                name: sessionRes.user.name,
                university: sessionRes.user.university,
              },
              catalog.opportunities,
              catalog.organisations
            ),
            loadCloudDocuments(sessionRes.user.id),
          ]);
          if (cancelled) return;
          let resolvedRole: UserRole = 'student';
          if (syncRes.ok && syncRes.data) {
            const deviceNotes = loadUserDeviceNotes(sessionRes.user.id);
            resolvedRole = syncRes.data.userRole;
            setProfile(syncRes.data.profile);
            setFollowedOrgIds(syncRes.data.followedOrgIds);
            setSavedIds(syncRes.data.savedIds);
            setTracker(
              syncRes.data.tracker.map((entry) => ({
                ...entry,
                notes: deviceNotes[entry.opportunityId] ?? entry.notes,
              }))
            );
            setSavedSearches(syncRes.data.savedSearches);
            setNotifications(syncRes.data.notifications);
            setNotificationPrefs(syncRes.data.notificationPrefs);
          } else {
            resolvedRole = await fetchSignedInUserRole(sessionRes.user.id);
            setSyncBanner({
              tone: 'warning',
              message: 'Could not load saved account data. Showing device copy.',
            });
          }
          setUserRole(resolvedRole);

          if (resolvedRole === 'admin') {
            const liveSourcesRes = await adminLoadSourcesFromDb();
            if (!cancelled && liveSourcesRes.ok && liveSourcesRes.data) {
              setSources(liveSourcesRes.data);
              const liveQueueRes = await adminLoadReviewQueueFromDb(liveSourcesRes.data);
              if (!cancelled && liveQueueRes.ok && liveQueueRes.data) {
                setReviewQueue(liveQueueRes.data);
              }
            }
          }

          if (docsRes.ok && docsRes.data) {
            setDocumentVault(docsRes.data);
          }
        } else {
          setSupabaseUserId(null);
          setUserRole('student');
        }
      }

      if (!cancelled) {
        setUserSyncLoaded(true);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  // Evaluate real deadline reminders (7/3/1 days) and saved-search matches with deduplication
  useEffect(() => {
    if (!userSyncLoaded) return;
    if (notificationPrefs.pauseAll) return;

    const scope = isSupabaseSignedIn && supabaseUserId ? supabaseUserId : 'local';
    const dismissedKeys = new Set(loadDismissedAlertKeys(scope));

    const fresh = generatePendingAlerts({
      opportunities,
      savedIds,
      tracker,
      savedSearches,
      profile,
      activity,
      preferences: notificationPrefs,
      existingNotifications: notifications,
      dismissedDedupeKeys: dismissedKeys,
    });
    if (fresh.length === 0) return;

    if (isSupabaseSignedIn && supabaseUserId) {
      let cancelled = false;
      (async () => {
        const created: LocalNotification[] = [];
        let anyFailed = false;
        for (const item of fresh) {
          const res = await syncCreateNotificationIdempotent(supabaseUserId, item);
          if (res.ok && res.data) {
            created.push({
              ...item,
              dbId: res.data.dbId,
              read: res.data.read,
            });
          } else {
            anyFailed = true;
            created.push(item);
          }
        }
        if (cancelled) return;
        setNotifications((prev) => {
          const ids = new Set(prev.map((n) => n.id));
          const keys = new Set(prev.map((n) => buildNotificationDedupeKey(n)));
          const unique = created.filter(
            (c) => !ids.has(c.id) && !keys.has(buildNotificationDedupeKey(c))
          );
          if (unique.length === 0) return prev;
          return [...unique, ...prev];
        });
        if (anyFailed) {
          showSyncResult(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }

    const next = [...fresh, ...notifications];
    setNotifications(next);
    saveNotifications(next);
  }, [
    userSyncLoaded,
    isSupabaseSignedIn,
    supabaseUserId,
    savedIds,
    tracker,
    savedSearches,
    profile,
    activity,
    opportunities,
    notifications,
    notificationPrefs,
  ]);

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
    const exists = savedIds.includes(id);
    const nextSavedIds = exists ? savedIds.filter((item) => item !== id) : [...savedIds, id];
    setSavedIds(nextSavedIds);

    let createdTrackerEntry: TrackedApplication | null = null;
    if (!exists) {
      recordOpportunityActivity(id, 'save');
      if (!tracker.some((t) => t.opportunityId === id)) {
        createdTrackerEntry = {
          opportunityId: id,
          status: 'Saved',
          notes: '',
          updatedAt: getCurrentDateLabel(),
          documentChecklist: {},
          reminderLeadTime: 'none',
          history: [
            {
              id: `th-${id}-${Date.now()}`,
              date: getCurrentDateLabel(),
              summary: `${getCurrentDateLabel()} — Added to tracker (Saved)`,
            },
          ],
        };
        const nextTracker = [...tracker, createdTrackerEntry];
        setTracker(nextTracker);
        if (!isSupabaseSignedIn) saveTracker(nextTracker);
      }
    }

    if (!isSupabaseSignedIn) {
      saveSavedIds(nextSavedIds);
      return;
    }

    const opp = opportunities.find((o) => o.id === id);
    if (!opp?.dbId || !supabaseUserId) {
      showSyncResult(false);
      return;
    }

    (async () => {
      const res = await syncSavedOpportunity(supabaseUserId, opp.dbId!, !exists);
      if (!res.ok) {
        showSyncResult(false);
        return;
      }
      if (createdTrackerEntry) {
        const appRes = await syncApplication(supabaseUserId, opp.dbId!, createdTrackerEntry);
        showSyncResult(appRes.ok);
        return;
      }
      showSyncResult(true);
    })();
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
    const nextFollowed = followedOrgIds.includes(orgId)
      ? followedOrgIds.filter((id) => id !== orgId)
      : [...followedOrgIds, orgId];
    setFollowedOrgIds(nextFollowed);

    if (!isSupabaseSignedIn || !supabaseUserId || !demoUser) {
      saveFollowedOrgs(nextFollowed);
      return;
    }

    const followedNames = organisations
      .filter((o) => nextFollowed.includes(o.id))
      .map((o) => o.name);

    syncProfileAndFollowedOrgs(
      { id: supabaseUserId, email: demoUser.email },
      profile,
      followedNames
    ).then((res) => showSyncResult(res.ok));
  };

  const handleSetTrackerStatus = (opportunityId: string, status: TrackerStatus) => {
    const wasSaved = savedIds.includes(opportunityId);
    const nextSavedIds = wasSaved ? savedIds : [...savedIds, opportunityId];
    if (!wasSaved) {
      setSavedIds(nextSavedIds);
      if (!isSupabaseSignedIn) saveSavedIds(nextSavedIds);
    }

    const existing = tracker.find((t) => t.opportunityId === opportunityId);
    const updatedEntry: TrackedApplication = existing
      ? {
          ...existing,
          status,
          updatedAt: getCurrentDateLabel(),
          history:
            existing.status === status
              ? existing.history || []
              : [
                  {
                    id: `th-${opportunityId}-${Date.now()}-${Math.random()
                      .toString(36)
                      .slice(2, 6)}`,
                    date: getCurrentDateLabel(),
                    summary: `${getCurrentDateLabel()} — Status changed from ${existing.status} to ${status}`,
                  },
                  ...(existing.history || []),
                ],
        }
      : {
          opportunityId,
          status,
          notes: '',
          updatedAt: getCurrentDateLabel(),
          documentChecklist: {},
          reminderLeadTime: 'none',
          history: [
            {
              id: `th-${opportunityId}-${Date.now()}`,
              date: getCurrentDateLabel(),
              summary: `${getCurrentDateLabel()} — Added to tracker (${status})`,
            },
          ],
        };

    const nextTracker = existing
      ? tracker.map((t) => (t.opportunityId === opportunityId ? updatedEntry : t))
      : [...tracker, updatedEntry];
    setTracker(nextTracker);

    if (!isSupabaseSignedIn) {
      saveTracker(nextTracker);
      return;
    }

    const opp = opportunities.find((o) => o.id === opportunityId);
    if (!opp?.dbId || !supabaseUserId) {
      showSyncResult(false);
      return;
    }

    (async () => {
      if (!wasSaved) {
        const saveRes = await syncSavedOpportunity(supabaseUserId, opp.dbId!, true);
        if (!saveRes.ok) {
          showSyncResult(false);
          return;
        }
      }
      const res = await syncApplication(supabaseUserId, opp.dbId!, updatedEntry);
      showSyncResult(res.ok);
    })();
  };

  const handleUpdateTrackerNotes = (opportunityId: string, notes: string) => {
    const exists = tracker.some((t) => t.opportunityId === opportunityId);
    const createdEntry: TrackedApplication = {
      opportunityId,
      status: 'Saved',
      notes,
      updatedAt: getCurrentDateLabel(),
      documentChecklist: {},
      reminderLeadTime: 'none',
      history: [
        {
          id: `th-${opportunityId}-${Date.now()}`,
          date: getCurrentDateLabel(),
          summary: `${getCurrentDateLabel()} — Added to tracker (Saved)`,
        },
      ],
    };
    const next: TrackedApplication[] = exists
      ? tracker.map((t) =>
          t.opportunityId === opportunityId
            ? { ...t, notes, updatedAt: getCurrentDateLabel() }
            : t
        )
      : [...tracker, createdEntry];
    setTracker(next);

    if (!isSupabaseSignedIn) {
      saveTracker(next);
      return;
    }

    // applications table in supabase/schema.sql has no notes column — keep notes in per-user device storage
    if (supabaseUserId) {
      const notesMap: Record<string, string> = {};
      for (const item of next) {
        if (item.notes) notesMap[item.opportunityId] = item.notes;
      }
      saveUserDeviceNotes(supabaseUserId, notesMap);
      if (!exists) {
        const opp = opportunities.find((o) => o.id === opportunityId);
        if (opp?.dbId) {
          syncApplication(supabaseUserId, opp.dbId, createdEntry);
        }
      }
    }
    setSyncBanner({
      tone: 'warning',
      message: 'Notes saved on this device.',
    });
  };

  const handleToggleTrackedDocument = (opportunityId: string, docName: string) => {
    const wasSaved = savedIds.includes(opportunityId);
    const nextSavedIds = wasSaved ? savedIds : [...savedIds, opportunityId];
    if (!wasSaved) {
      setSavedIds(nextSavedIds);
      if (!isSupabaseSignedIn) saveSavedIds(nextSavedIds);
    }

    const existing = tracker.find((t) => t.opportunityId === opportunityId);
    const nextDocs: Record<string, boolean> = existing
      ? {
          ...(existing.documentChecklist || {}),
          [docName]: !existing.documentChecklist?.[docName],
        }
      : { [docName]: true };

    const updatedEntry: TrackedApplication = existing
      ? {
          ...existing,
          updatedAt: getCurrentDateLabel(),
          documentChecklist: nextDocs,
        }
      : {
          opportunityId,
          status: 'Saved',
          notes: '',
          updatedAt: getCurrentDateLabel(),
          documentChecklist: nextDocs,
          reminderLeadTime: 'none',
          history: [
            {
              id: `th-${opportunityId}-${Date.now()}`,
              date: getCurrentDateLabel(),
              summary: `${getCurrentDateLabel()} — Added to tracker (Saved)`,
            },
          ],
        };

    const nextTracker = existing
      ? tracker.map((t) => (t.opportunityId === opportunityId ? updatedEntry : t))
      : [...tracker, updatedEntry];
    setTracker(nextTracker);

    if (!isSupabaseSignedIn) {
      saveTracker(nextTracker);
      return;
    }

    const opp = opportunities.find((o) => o.id === opportunityId);
    if (!opp?.dbId || !supabaseUserId) {
      showSyncResult(false);
      return;
    }

    (async () => {
      if (!existing) {
        if (!wasSaved) await syncSavedOpportunity(supabaseUserId, opp.dbId!, true);
        await syncApplication(supabaseUserId, opp.dbId!, updatedEntry);
      }
      const res = await syncDocumentChecklist(supabaseUserId, opp.dbId!, nextDocs);
      showSyncResult(res.ok);
    })();
  };

  const handleSetReminderLeadTime = (opportunityId: string, leadTime: ReminderLeadTime) => {
    const existing = tracker.find((t) => t.opportunityId === opportunityId);
    const label =
      leadTime === 'none'
        ? 'Cleared deadline reminder'
        : `Set deadline reminder (${leadTime.replace('d', ' days')} before deadline)`;

    const updatedEntry: TrackedApplication = existing
      ? {
          ...existing,
          reminderLeadTime: leadTime,
          updatedAt: getCurrentDateLabel(),
          history: [
            {
              id: `th-${opportunityId}-rem-${Date.now()}`,
              date: getCurrentDateLabel(),
              summary: `${getCurrentDateLabel()} — ${label}`,
            },
            ...(existing.history || []),
          ],
        }
      : {
          opportunityId,
          status: 'Saved',
          notes: '',
          updatedAt: getCurrentDateLabel(),
          documentChecklist: {},
          reminderLeadTime: leadTime,
          history: [
            {
              id: `th-${opportunityId}-rem-${Date.now()}`,
              date: getCurrentDateLabel(),
              summary: `${getCurrentDateLabel()} — Added to tracker & ${label.toLowerCase()}`,
            },
          ],
        };

    const nextTracker = existing
      ? tracker.map((t) => (t.opportunityId === opportunityId ? updatedEntry : t))
      : [...tracker, updatedEntry];
    setTracker(nextTracker);

    if (!isSupabaseSignedIn) {
      saveTracker(nextTracker);
      return;
    }

    const opp = opportunities.find((o) => o.id === opportunityId);
    if (!opp?.dbId || !supabaseUserId) {
      showSyncResult(false);
      return;
    }

    syncApplication(supabaseUserId, opp.dbId, updatedEntry).then((res) =>
      showSyncResult(res.ok)
    );
  };

  const handleRemoveFromTracker = (opportunityId: string) => {
    const nextSavedIds = savedIds.filter((id) => id !== opportunityId);
    const nextTracker = tracker.filter((t) => t.opportunityId !== opportunityId);
    setSavedIds(nextSavedIds);
    setTracker(nextTracker);

    if (!isSupabaseSignedIn) {
      saveSavedIds(nextSavedIds);
      saveTracker(nextTracker);
      return;
    }

    const opp = opportunities.find((o) => o.id === opportunityId);
    if (!opp?.dbId || !supabaseUserId) {
      showSyncResult(false);
      return;
    }

    syncRemoveApplication(supabaseUserId, opp.dbId).then((res) => showSyncResult(res.ok));
  };

  const handleSaveSearch = (searchFilters: ExploreFilters, customName?: string) => {
    const cleanName =
      customName && customName.trim()
        ? customName.trim()
        : formatSavedSearchSummary(searchFilters);
    const localTempId = `srch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newSearch: SavedSearch = {
      id: localTempId,
      name: cleanName,
      filters: { ...searchFilters },
      createdAt: getCurrentDateLabel(),
    };
    const nextSearches = [newSearch, ...savedSearches];
    setSavedSearches(nextSearches);

    let newNotif: LocalNotification | null = null;
    if (!notificationPrefs.pauseAll && notificationPrefs.savedSearchAlertsEnabled) {
      const matchCount = filterAndSortOpportunities(
        opportunities,
        searchFilters,
        profile,
        activity
      ).length;
      newNotif = {
        id: `notif-srch-${newSearch.id}`,
        dedupeKey: `srch-created:${newSearch.id}`,
        title: `Saved search created: ${cleanName}`,
        message: `${
          matchCount === 1 ? '1 verified listing matches' : `${matchCount} verified listings match`
        } your saved filter set right now.`,
        createdAt: getCurrentDateLabel(),
        read: false,
        type: 'saved_search',
        savedSearchId: newSearch.id,
      };
      const nextNotifs = [newNotif, ...notifications];
      setNotifications(nextNotifs);
      if (!isSupabaseSignedIn) saveNotifications(nextNotifs);
    }

    if (!isSupabaseSignedIn) {
      saveSavedSearches(nextSearches);
      return;
    }

    if (!supabaseUserId) {
      showSyncResult(false);
      return;
    }

    (async () => {
      const searchRes = await syncCreateSavedSearch(supabaseUserId, searchFilters);
      if (searchRes.ok && searchRes.data?.dbId) {
        setSavedSearches((prev) =>
          prev.map((s) => (s.id === localTempId ? { ...s, dbId: searchRes.data!.dbId } : s))
        );
      }

      let notifOk = true;
      if (newNotif) {
        const notifWithDbSearch = searchRes.ok && searchRes.data?.dbId
          ? { ...newNotif, dbSavedSearchId: searchRes.data.dbId }
          : newNotif;
        const notifRes = await syncCreateNotificationIdempotent(supabaseUserId, notifWithDbSearch);
        notifOk = notifRes.ok;
        if (notifRes.ok && notifRes.data) {
          setNotifications((prev) =>
            prev.map((n) =>
              n.id === newNotif!.id
                ? { ...n, dbId: notifRes.data!.dbId, read: notifRes.data!.read }
                : n
            )
          );
        }
      }

      showSyncResult(searchRes.ok && notifOk);
    })();
  };

  const handleApplySavedSearch = (search: SavedSearch) => {
    setFilters({ ...search.filters });
    setCurrentPage('explore');
  };

  const handleDeleteSavedSearch = (id: string) => {
    const target = savedSearches.find((s) => s.id === id);
    const next = savedSearches.filter((s) => s.id !== id);
    setSavedSearches(next);

    if (!isSupabaseSignedIn) {
      saveSavedSearches(next);
      return;
    }

    if (!supabaseUserId || !target) {
      showSyncResult(false);
      return;
    }

    syncDeleteSavedSearch(supabaseUserId, target).then((res) => showSyncResult(res.ok));
  };

  const handleMarkNotificationRead = (id: string) => {
    const target = notifications.find((n) => n.id === id);
    const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    setNotifications(next);

    if (!isSupabaseSignedIn) {
      saveNotifications(next);
      return;
    }

    if (!supabaseUserId || !target) return;
    syncMarkNotificationRead(supabaseUserId, target).then((res) => {
      if (!res.ok) showSyncResult(false);
    });
  };

  const handleMarkAllNotificationsRead = () => {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);

    if (!isSupabaseSignedIn) {
      saveNotifications(next);
      return;
    }

    if (!supabaseUserId) return;
    syncMarkAllNotificationsRead(supabaseUserId).then((res) => {
      if (!res.ok) showSyncResult(false);
    });
  };

  const handleClearNotifications = () => {
    const scope = isSupabaseSignedIn && supabaseUserId ? supabaseUserId : 'local';
    const currentKeys = notifications.map((n) => buildNotificationDedupeKey(n));
    const prevDismissed = loadDismissedAlertKeys(scope);
    saveDismissedAlertKeys(Array.from(new Set([...prevDismissed, ...currentKeys])), scope);
    setNotifications([]);

    if (!isSupabaseSignedIn) {
      saveNotifications([]);
      return;
    }

    if (!supabaseUserId) return;
    syncClearNotifications(supabaseUserId).then((res) => showSyncResult(res.ok));
  };

  const handleRefreshAlerts = async (): Promise<{ createdCount: number; message: string }> => {
    if (notificationPrefs.pauseAll) {
      return {
        createdCount: 0,
        message: 'Notifications are paused in your preferences — no alerts generated.',
      };
    }

    const fresh = generatePendingAlerts({
      opportunities,
      savedIds,
      tracker,
      savedSearches,
      profile,
      activity,
      preferences: notificationPrefs,
      existingNotifications: notifications,
    });

    if (fresh.length === 0) {
      return {
        createdCount: 0,
        message: 'All matching deadlines and saved searches are already up to date (no repeats).',
      };
    }

    const scope = isSupabaseSignedIn && supabaseUserId ? supabaseUserId : 'local';
    const dismissed = new Set(loadDismissedAlertKeys(scope));
    for (const item of fresh) {
      dismissed.delete(buildNotificationDedupeKey(item));
    }
    saveDismissedAlertKeys(Array.from(dismissed), scope);

    if (isSupabaseSignedIn && supabaseUserId) {
      const created: LocalNotification[] = [];
      let insertedCount = 0;
      let anyFailed = false;
      for (const item of fresh) {
        const res = await syncCreateNotificationIdempotent(supabaseUserId, item);
        if (res.ok && res.data) {
          if (res.data.inserted) insertedCount += 1;
          created.push({
            ...item,
            dbId: res.data.dbId,
            read: res.data.read,
          });
        } else {
          anyFailed = true;
          created.push(item);
        }
      }
      setNotifications((prev) => {
        const ids = new Set(prev.map((n) => n.id));
        const keys = new Set(prev.map((n) => buildNotificationDedupeKey(n)));
        const unique = created.filter(
          (c) => !ids.has(c.id) && !keys.has(buildNotificationDedupeKey(c))
        );
        return unique.length > 0 ? [...unique, ...prev] : prev;
      });
      if (anyFailed) showSyncResult(false);
      return {
        createdCount: insertedCount,
        message:
          insertedCount > 0
            ? `Checked live listings: ${insertedCount} new ${insertedCount === 1 ? 'alert' : 'alerts'} saved.`
            : 'All matching alerts already exist in your account (no repeats created).',
      };
    }

    const next = [...fresh, ...notifications];
    setNotifications(next);
    saveNotifications(next);
    return {
      createdCount: fresh.length,
      message: `Checked live listings locally: ${fresh.length} new ${fresh.length === 1 ? 'alert' : 'alerts'} created.`,
    };
  };

  const handleSaveNotificationPrefs = (next: NotificationPreferences) => {
    setNotificationPrefs(next);

    if (!isSupabaseSignedIn || !supabaseUserId || !demoUser) {
      saveNotificationPrefs(next);
      return;
    }

    syncNotificationPreferences({ id: supabaseUserId, email: demoUser.email }, next).then((res) =>
      showSyncResult(res.ok)
    );
  };

  const handleSaveDocuments = (next: VaultDocumentItem[]) => {
    setDocumentVault(next);
    saveDocumentVault(next);
  };

  const handleSaveProfile = (nextProfile: StudentProfile) => {
    setProfile(nextProfile);

    if (!isSupabaseSignedIn || !supabaseUserId || !demoUser) {
      saveProfile(nextProfile);
      return;
    }

    const followedNames = organisations
      .filter((o) => followedOrgIds.includes(o.id))
      .map((o) => o.name);

    syncProfileAndFollowedOrgs(
      { id: supabaseUserId, email: demoUser.email },
      nextProfile,
      followedNames
    ).then((res) => showSyncResult(res.ok));
  };

  const handleClearProfile = () => {
    if (!isSupabaseSignedIn || !supabaseUserId || !demoUser) {
      const reset = clearProfileStorage();
      setProfile(reset);
      return;
    }

    setProfile(DEFAULT_PROFILE);
    const followedNames = organisations
      .filter((o) => followedOrgIds.includes(o.id))
      .map((o) => o.name);

    syncProfileAndFollowedOrgs(
      { id: supabaseUserId, email: demoUser.email },
      DEFAULT_PROFILE,
      followedNames
    ).then((res) => showSyncResult(res.ok));
  };

  const refreshCatalogFromBackend = async () => {
    const catalog = await loadPublicCatalog();
    setOpportunities(catalog.opportunities);
    setOrganisations(catalog.organisations);
    setDataSource(catalog.dataSource);
    return catalog;
  };

  const handleAdminUpdateOpportunity = async (
    oppId: string,
    input: AdminOpportunityUpdateInput,
    localNextOpportunities: Opportunity[]
  ): Promise<{ ok: boolean; message: string }> => {
    if (!isSupabaseSignedIn) {
      setOpportunities(localNextOpportunities);
      saveOpportunities(localNextOpportunities);
      return {
        ok: true,
        message: 'Demo/local mode — updated in this browser only (not saved to Supabase).',
      };
    }

    const target = opportunities.find((o) => o.id === oppId);
    const res = await adminUpdateOpportunityInDb(target?.dbId, input);
    if (!res.ok) {
      return {
        ok: false,
        message: res.error || 'Database write rejected.',
      };
    }

    await refreshCatalogFromBackend();
    return {
      ok: true,
      message: res.error
        ? res.error
        : 'Opportunity updated in Supabase and refreshed from backend.',
    };
  };

  const handleAdminCreateOpportunity = async (
    input: AdminOpportunityCreateInput,
    localNewOpp: Opportunity
  ): Promise<{ ok: boolean; message: string }> => {
    if (!isSupabaseSignedIn) {
      const next = [localNewOpp, ...opportunities];
      setOpportunities(next);
      saveOpportunities(next);
      return {
        ok: true,
        message: 'Demo/local mode — created in this browser only (not saved to Supabase).',
      };
    }

    const res = await adminCreateOpportunityInDb(input);
    if (!res.ok) {
      return {
        ok: false,
        message: res.error || 'Could not create opportunity in Supabase.',
      };
    }

    await refreshCatalogFromBackend();
    return {
      ok: true,
      message: 'Opportunity created in Supabase and refreshed from backend.',
    };
  };

  const handleAdminRecheckOpportunity = async (
    oppId: string,
    summary: string,
    localNextOpportunities: Opportunity[]
  ): Promise<{ ok: boolean; message: string }> => {
    if (!isSupabaseSignedIn) {
      setOpportunities(localNextOpportunities);
      saveOpportunities(localNextOpportunities);
      return {
        ok: true,
        message: 'Demo/local mode — recheck recorded in this browser only.',
      };
    }

    const target = opportunities.find((o) => o.id === oppId);
    const res = await adminRecheckOpportunityInDb(target?.dbId, summary);
    if (!res.ok) {
      return {
        ok: false,
        message: res.error || 'Recheck failed in Supabase.',
      };
    }

    await refreshCatalogFromBackend();
    return {
      ok: true,
      message: 'Recheck timestamp and change history saved to Supabase.',
    };
  };

  const handleSaveOpportunities = (next: Opportunity[]) => {
    setOpportunities(next);
    saveOpportunities(next);
  };

  const handleResetOpportunities = async () => {
    if (isSupabaseSignedIn) {
      await refreshCatalogFromBackend();
      return;
    }
    const defaults = resetOpportunitiesToDefault();
    setOpportunities(defaults);
  };

  const handleRunSourceCheck = async (
    sourceId: string,
    result: DiscoveryCheckResult,
    checkedAtLabel: string
  ): Promise<{ ok: boolean; message: string }> => {
    const target = sources.find((s) => s.id === sourceId);

    if (isSupabaseSignedIn) {
      if (userRole !== 'admin') {
        return {
          ok: false,
          message:
            "Permission denied by database security (requires profiles.role = 'admin'). No changes were saved.",
        };
      }
      const nextHealth =
        result === 'Change found — sent to review' ? 'needs_attention' : 'healthy';
      const dbRes = await adminUpdateSourceInDb(target?.dbId, {
        last_checked_at: new Date().toISOString(),
        health: nextHealth,
      });
      if (!dbRes.ok) {
        return {
          ok: false,
          message: dbRes.error || 'Database write rejected for source check.',
        };
      }
      const reloaded = await adminLoadSourcesFromDb();
      if (reloaded.ok && reloaded.data) {
        setSources(reloaded.data);
      }
      const logEntry: DiscoveryCheckLog = {
        id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sourceId,
        sourceName: target?.name || sourceId,
        checkedAt: checkedAtLabel,
        result,
      };
      setDiscoveryQueue((prev) => [logEntry, ...prev].slice(0, 50));
      return {
        ok: true,
        message: 'Source check saved to Supabase.',
      };
    }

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

    return {
      ok: true,
      message: 'Demo/local mode — check recorded in this browser only.',
    };
  };

  const handleAdminCreateSource = async (input: {
    name: string;
    organisation: string;
    reliability: SourceRegistryItem['reliability'];
    officialUrl: string;
    frequency: string;
  }): Promise<{ ok: boolean; message: string }> => {
    if (!isSupabaseSignedIn) {
      return {
        ok: false,
        message: 'Sign in as an admin (profiles.role=admin) to create sources in Supabase.',
      };
    }

    const res = await adminCreateSourceInDb(input);
    if (!res.ok) {
      return { ok: false, message: res.error || 'Could not create source in Supabase.' };
    }
    const reloaded = await adminLoadSourcesFromDb();
    if (reloaded.ok && reloaded.data) {
      setSources(reloaded.data);
    }
    return { ok: true, message: 'Source created in Supabase.' };
  };

  const handleAdminUpdateSource = async (
    sourceDbId: string | undefined,
    patch: {
      organisation?: string;
      reliability?: SourceRegistryItem['reliability'];
      official_url?: string | null;
      frequency?: string;
      health?: 'not_checked' | 'healthy' | 'needs_attention' | 'inactive';
    }
  ): Promise<{ ok: boolean; message: string }> => {
    if (!isSupabaseSignedIn) {
      return {
        ok: false,
        message: 'Sign in as an admin (profiles.role=admin) to update sources in Supabase.',
      };
    }

    const res = await adminUpdateSourceInDb(sourceDbId, patch);
    if (!res.ok) {
      return { ok: false, message: res.error || 'Could not update source in Supabase.' };
    }
    const reloaded = await adminLoadSourcesFromDb();
    if (reloaded.ok && reloaded.data) {
      setSources(reloaded.data);
    }
    return {
      ok: true,
      message:
        patch.health === 'inactive'
          ? 'Source deactivated in Supabase.'
          : 'Source updated in Supabase.',
    };
  };

  const handleAdminSyncBaselineSources = async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!isSupabaseSignedIn) {
      return {
        ok: false,
        message: 'Sign in as an admin (profiles.role=admin) to sync sources to Supabase.',
      };
    }

    const res = await adminSyncBaselineSourcesInDb(INITIAL_SOURCE_REGISTRY);
    if (!res.ok) {
      return { ok: false, message: res.error || 'Could not sync sources to Supabase.' };
    }
    if (res.data) {
      setSources(res.data);
    }
    return {
      ok: true,
      message: `Synced ${res.data?.length ?? 0} sources in Supabase.`,
    };
  };

  const handleResetSources = async () => {
    if (isSupabaseSignedIn && userRole === 'admin') {
      const reloaded = await adminLoadSourcesFromDb();
      if (reloaded.ok && reloaded.data) {
        setSources(reloaded.data);
      }
      setDiscoveryQueue([]);
      return;
    }
    setSources(INITIAL_SOURCE_REGISTRY);
    saveSources(INITIAL_SOURCE_REGISTRY);
    setDiscoveryQueue([]);
    saveDiscoveryQueue([]);
  };

  const handleDecideReviewItem = async (
    itemId: string,
    decision: 'approved' | 'rejected' | 'ready_for_review'
  ): Promise<{ ok: boolean; message: string }> => {
    const target = reviewQueue.find((item) => item.id === itemId);
    if (!target) {
      return { ok: false, message: 'Queue item not found.' };
    }

    if (isSupabaseSignedIn) {
      if (userRole !== 'admin') {
        // Attempt RLS-protected write or fail cleanly — never fake success for non-admin
        const res = await adminDecideReviewQueueItemInDb(target, decision, opportunities);
        return {
          ok: false,
          message:
            res.error ||
            "Permission denied by database security (profiles.role = 'admin' required). No changes were saved.",
        };
      }

      const res = await adminDecideReviewQueueItemInDb(target, decision, opportunities);
      if (!res.ok) {
        return {
          ok: false,
          message: res.error || 'Could not update review_queue in Supabase.',
        };
      }

      const [reloadedQueue] = await Promise.all([
        adminLoadReviewQueueFromDb(sources),
        res.data?.outcome === 'created-live' ? refreshCatalogFromBackend() : Promise.resolve(null),
      ]);
      if (reloadedQueue.ok && reloadedQueue.data) {
        setReviewQueue(reloadedQueue.data);
      }

      return {
        ok: true,
        message: res.data?.message || 'Updated review_queue in Supabase.',
      };
    }

    // Signed-out / local demo mode
    const completeness = evaluateReviewItemCompleteness(target);
    let nextStatus: ReviewItemStatus = 'Ready for review';
    let reviewNote: string | undefined;
    let message = 'Demo/local mode — updated locally in this browser.';

    if (decision === 'rejected') {
      nextStatus = 'Rejected';
      message = 'Demo/local mode — marked rejected locally in this browser.';
    } else if (decision === 'approved') {
      if (completeness.completeVerified) {
        nextStatus = 'Approved';
        message =
          'Demo/local mode — marked Approved locally (all critical fields verified).';
      } else {
        nextStatus = 'Approved — manual entry required';
        reviewNote =
          'Approved for manual entry — incomplete verified fields, so no live opportunity was auto-created.';
        message = `Demo/local mode — ${reviewNote}`;
      }
    }

    const updated = reviewQueue.map((item) =>
      item.id === itemId ? { ...item, status: nextStatus, reviewNote } : item
    );
    setReviewQueue(updated);
    saveReviewQueue(updated);
    return { ok: true, message };
  };

  const handleAdminCreateReviewItem = async (input: {
    sourceDbId: string;
    sourceName: string;
    type: 'Scholarships' | 'Internships';
    title: string;
    organisation: string;
    deadline: string;
    eligibility: string;
    funding: string;
    officialUrl: string;
    evidence?: string;
  }): Promise<{ ok: boolean; message: string }> => {
    if (!isSupabaseSignedIn) {
      return {
        ok: false,
        message: 'Sign in as an admin (profiles.role=admin) to queue items in Supabase.',
      };
    }
    const res = await adminCreateReviewQueueItemInDb(input);
    if (!res.ok) {
      return {
        ok: false,
        message: res.error || 'Could not insert into review_queue in Supabase.',
      };
    }
    const reloaded = await adminLoadReviewQueueFromDb(sources);
    if (reloaded.ok && reloaded.data) {
      setReviewQueue(reloaded.data);
    }
    return { ok: true, message: 'Candidate added to Supabase review_queue.' };
  };

  const handleUpdateReviewStatus = (itemId: string, nextStatus: ReviewItemStatus) => {
    const updated = reviewQueue.map((item) =>
      item.id === itemId ? { ...item, status: nextStatus } : item
    );
    setReviewQueue(updated);
    saveReviewQueue(updated);
  };

  const handleResetReviewQueue = async () => {
    if (isSupabaseSignedIn && userRole === 'admin') {
      const reloaded = await adminLoadReviewQueueFromDb(sources);
      if (reloaded.ok && reloaded.data) {
        setReviewQueue(reloaded.data);
      }
      return;
    }
    setReviewQueue(INITIAL_REVIEW_QUEUE);
    saveReviewQueue(INITIAL_REVIEW_QUEUE);
  };

  const handleLogin = (user: DemoUser) => {
    setDemoUser(user);
    saveDemoUser(user);
    setSyncBanner(null);

    const uid = user.id;
    if (supabase && uid) {
      setSupabaseUserId(uid);
      setUserSyncLoaded(false);

      Promise.all([
        loadUserSyncedData(
          {
            id: uid,
            email: user.email,
            name: user.name,
            university: user.university,
          },
          opportunities,
          organisations
        ),
        loadCloudDocuments(uid),
      ]).then(async ([syncRes, docsRes]) => {
        let resolvedRole: UserRole = 'student';
        if (syncRes.ok && syncRes.data) {
          const deviceNotes = loadUserDeviceNotes(uid);
          resolvedRole = syncRes.data.userRole;
          setProfile(syncRes.data.profile);
          setFollowedOrgIds(syncRes.data.followedOrgIds);
          setSavedIds(syncRes.data.savedIds);
          setTracker(
            syncRes.data.tracker.map((entry) => ({
              ...entry,
              notes: deviceNotes[entry.opportunityId] ?? entry.notes,
            }))
          );
          setSavedSearches(syncRes.data.savedSearches);
          setNotifications(syncRes.data.notifications);
          setNotificationPrefs(syncRes.data.notificationPrefs);
        } else {
          resolvedRole = await fetchSignedInUserRole(uid);
          setSyncBanner({
            tone: 'warning',
            message: 'Could not load saved account data. Showing device copy.',
          });
        }
        setUserRole(resolvedRole);

        if (resolvedRole === 'admin') {
          const liveSourcesRes = await adminLoadSourcesFromDb();
          if (liveSourcesRes.ok && liveSourcesRes.data) {
            setSources(liveSourcesRes.data);
            const liveQueueRes = await adminLoadReviewQueueFromDb(liveSourcesRes.data);
            if (liveQueueRes.ok && liveQueueRes.data) {
              setReviewQueue(liveQueueRes.data);
            }
          }
        }

        if (docsRes.ok && docsRes.data) {
          setDocumentVault(docsRes.data);
        }
        setUserSyncLoaded(true);
      });
    }
  };

  const handleLogout = () => {
    setSupabaseUserId(null);
    setUserRole('student');
    setDemoUser(null);
    saveDemoUser(null);
    setSyncBanner(null);
    // Restore untouched signed-out localStorage state
    setSavedIds(loadSavedIds());
    setTracker(loadTracker());
    setFollowedOrgIds(loadFollowedOrgs());
    setProfile(loadProfile());
    setSavedSearches(loadSavedSearches());
    setNotifications(loadNotifications());
    setNotificationPrefs(loadNotificationPrefs());
    setDocumentVault(loadDocumentVault());
    setSources(loadSources());
    setReviewQueue(loadReviewQueue());
    setUserSyncLoaded(true);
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
      createdAt: getCurrentIsoDate(),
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
        {syncBanner && (
          <div
            role="status"
            aria-live="polite"
            className={`mt-4 rounded-[12px] border px-4 py-2.5 text-[13px] font-medium flex items-center justify-between gap-3 ${
              syncBanner.tone === 'success'
                ? 'bg-[#E6EEE7] border-[#287A52]/25 text-[#214C3A]'
                : 'bg-[#F6E9E2] border-[#D47A58]/40 text-[#9E4E30]'
            }`}
          >
            <span>{syncBanner.message}</span>
            <button
              type="button"
              onClick={() => setSyncBanner(null)}
              className="text-[12px] font-heading font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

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
            showInstallApp={!isInstalled}
            onInstallClick={handleInstallClick}
            onOpenHowToUse={() => setHowToUseOpen(true)}
          />
        )}

        {(currentPage === 'explore' ||
          currentPage === 'scholarships' ||
          currentPage === 'internships') && (
          <ExplorePage
            mode={currentPage}
            opportunities={opportunities}
            organisations={organisations}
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
            organisations={organisations}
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
            organisations={organisations}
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
            organisations={organisations}
            onSaveProfile={handleSaveProfile}
            onClearProfile={handleClearProfile}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'tracker' && (
          <TrackerPage
            opportunities={opportunities}
            organisations={organisations}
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
            isCloudMode={isSupabaseSignedIn}
            isBackendConfigured={Boolean(supabase)}
            onMarkRead={handleMarkNotificationRead}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onClearNotifications={handleClearNotifications}
            onRefreshAlerts={handleRefreshAlerts}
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
            isCloudMode={isSupabaseSignedIn}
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
            onSetDocuments={setDocumentVault}
            onNavigate={navigate}
            isCloudMode={isSupabaseSignedIn}
            isBackendConfigured={Boolean(supabase)}
            userId={supabaseUserId}
          />
        )}

        {currentPage === 'student_experiences' && (
          <StudentExperiencesPage onNavigate={navigate} />
        )}

        {currentPage === 'admin' && (
          <AdminPage
            opportunities={opportunities}
            reports={reports}
            dataSource={dataSource}
            isSupabaseSignedIn={isSupabaseSignedIn}
            userRole={userRole}
            onSaveOpportunities={handleSaveOpportunities}
            onAdminUpdateOpportunity={handleAdminUpdateOpportunity}
            onAdminCreateOpportunity={handleAdminCreateOpportunity}
            onAdminRecheckOpportunity={handleAdminRecheckOpportunity}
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
            dataSource={dataSource}
            isSupabaseSignedIn={isSupabaseSignedIn}
            userRole={userRole}
            onRunSourceCheck={handleRunSourceCheck}
            onAdminCreateSource={handleAdminCreateSource}
            onAdminUpdateSource={handleAdminUpdateSource}
            onAdminSyncBaselineSources={handleAdminSyncBaselineSources}
            onResetSources={handleResetSources}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'admin_review' && (
          <AdminReviewQueuePage
            reviewQueue={reviewQueue}
            sources={sources}
            dataSource={dataSource}
            isSupabaseSignedIn={isSupabaseSignedIn}
            userRole={userRole}
            onDecideReviewItem={handleDecideReviewItem}
            onAdminCreateReviewItem={handleAdminCreateReviewItem}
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
          showInstallApp={!isInstalled}
          onInstallClick={handleInstallClick}
          onOpenHowToUse={() => setHowToUseOpen(true)}
        />
      )}
      {currentPage === 'detail' && (
        <div className="hidden lg:block">
          <Footer
            onNavigate={navigate}
            onOpenReportModal={() => handleOpenReport()}
            hasCompareBar={showFloatingCompareBar}
            showInstallApp={!isInstalled}
            onInstallClick={handleInstallClick}
            onOpenHowToUse={() => setHowToUseOpen(true)}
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

      <InstallInstructionsModal
        isOpen={installModalOpen}
        isIOS={isIOS}
        onClose={() => setInstallModalOpen(false)}
      />

      <HowToUseModal isOpen={howToUseOpen} onClose={handleCloseHowToUse} />
    </div>
  );
}
