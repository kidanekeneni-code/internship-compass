import {
  LocalNotification,
  NotificationPreferences,
  Opportunity,
  OpportunityActivity,
  SavedSearch,
  StudentProfile,
  TrackedApplication,
} from '../types';
import { computeDeadlineInfo, getCurrentDateLabel } from '../data/opportunities';
import { filterAndSortOpportunities } from './filtering';

export type DeadlineBucket = '7d' | '3d' | '1d';

function resolveDeadlineBucket(
  daysLeft: number,
  explicitLead?: TrackedApplication['reminderLeadTime'],
  wasExplicitlyCleared?: boolean
): DeadlineBucket | null {
  if (wasExplicitlyCleared && (!explicitLead || explicitLead === 'none')) {
    return null;
  }

  let maxDays = 7;
  if (explicitLead === '1d') maxDays = 1;
  else if (explicitLead === '3d') maxDays = 3;
  else if (explicitLead === '7d') maxDays = 7;

  if (daysLeft > maxDays) return null;
  if (daysLeft <= 1) return '1d';
  if (daysLeft <= 3) return '3d';
  if (daysLeft <= 7) return '7d';
  return null;
}

function isCategoryEnabled(
  prefs: NotificationPreferences,
  opp: Opportunity
): boolean {
  if (!prefs.categories || prefs.categories.length === 0) return false;
  return prefs.categories.includes(opp.category);
}

export function buildNotificationDedupeKey(notif: LocalNotification): string {
  if (notif.dedupeKey && notif.dedupeKey.trim()) return notif.dedupeKey.trim();
  return `${notif.type}::${notif.title}::${notif.message}`;
}

export interface AlertEvaluationInput {
  opportunities: Opportunity[];
  savedIds: string[];
  tracker: TrackedApplication[];
  savedSearches: SavedSearch[];
  profile: StudentProfile;
  activity: Record<string, OpportunityActivity>;
  preferences: NotificationPreferences;
  existingNotifications: LocalNotification[];
  dismissedDedupeKeys?: Set<string>;
}

export function generatePendingAlerts(input: AlertEvaluationInput): LocalNotification[] {
  const {
    opportunities,
    savedIds,
    tracker,
    savedSearches,
    profile,
    activity,
    preferences,
    existingNotifications,
    dismissedDedupeKeys,
  } = input;

  if (preferences.pauseAll) {
    return [];
  }

  const oppById = new Map<string, Opportunity>();
  for (const opp of opportunities) {
    oppById.set(opp.id, opp);
  }

  const existingKeys = new Set<string>();
  const existingIds = new Set<string>();
  for (const existing of existingNotifications) {
    existingIds.add(existing.id);
    existingKeys.add(buildNotificationDedupeKey(existing));
    existingKeys.add(`${existing.title}::${existing.message}`);
  }

  const candidates: LocalNotification[] = [];
  const candidateKeys = new Set<string>();

  const pushIfUnique = (item: LocalNotification) => {
    const key = buildNotificationDedupeKey(item);
    if (existingIds.has(item.id)) return;
    if (existingKeys.has(key)) return;
    if (existingKeys.has(`${item.title}::${item.message}`)) return;
    if (dismissedDedupeKeys?.has(key)) return;
    if (candidateKeys.has(key)) return;
    candidateKeys.add(key);
    candidates.push(item);
  };

  // 1. Deadline reminders (7 / 3 / 1 days before a real deadline for saved or tracked opportunities)
  if (preferences.deadlineRemindersEnabled) {
    const trackerByOppId = new Map<string, TrackedApplication>();
    for (const entry of tracker) {
      trackerByOppId.set(entry.opportunityId, entry);
    }

    const watchedOppIds = new Set<string>([...savedIds, ...tracker.map((t) => t.opportunityId)]);

    for (const oppId of watchedOppIds) {
      const opp = oppById.get(oppId);
      if (!opp || !opp.deadlineIso) continue;
      if (!isCategoryEnabled(preferences, opp)) continue;

      const dl = computeDeadlineInfo(opp);
      if (dl.isClosed || dl.isUnconfirmed || dl.daysLeft === null) continue;

      const tracked = trackerByOppId.get(oppId);
      const latestReminderHistory = (tracked?.history || []).find((h) =>
        /deadline reminder/i.test(h.summary)
      );
      const wasExplicitlyCleared =
        tracked?.reminderLeadTime === 'none' &&
        Boolean(latestReminderHistory && /Cleared deadline reminder/i.test(latestReminderHistory.summary));

      const bucket = resolveDeadlineBucket(
        dl.daysLeft,
        tracked?.reminderLeadTime,
        wasExplicitlyCleared
      );
      if (!bucket) continue;

      const bucketDays = bucket === '1d' ? 1 : bucket === '3d' ? 3 : 7;
      const dedupeKey = `dl:${opp.id}:${bucket}:${opp.deadlineIso}`;
      const statusLabel = tracked ? `Status: ${tracked.status}` : 'Saved listing';

      pushIfUnique({
        id: `notif-${dedupeKey}`,
        dedupeKey,
        title: `Deadline reminder (${bucketDays}-day window): ${opp.title}`,
        message: `${dl.badgeText} (${opp.deadlineDisplay}) — ${statusLabel}.`,
        createdAt: getCurrentDateLabel(),
        read: false,
        type: 'deadline_reminder',
        opportunityId: opp.id,
        dbOpportunityId: opp.dbId,
      });
    }
  }

  // 2. Saved-search / new-listing alerts when a real opportunity matches a saved search
  if (preferences.savedSearchAlertsEnabled) {
    for (const search of savedSearches) {
      const matches = filterAndSortOpportunities(opportunities, search.filters, profile, activity);
      const searchKey = search.dbId || search.id;

      for (const opp of matches) {
        if (!isCategoryEnabled(preferences, opp)) continue;
        const dl = computeDeadlineInfo(opp);
        if (dl.isClosed) continue;

        const dedupeKey = `srch:${searchKey}:opp:${opp.id}`;
        const deadlineText = opp.deadlineIso
          ? `Deadline: ${opp.deadlineDisplay}.`
          : opp.deadlineDisplay;

        pushIfUnique({
          id: `notif-${dedupeKey}`,
          dedupeKey,
          title: `Saved search match: ${opp.title}`,
          message: `Matches "${search.name}" — ${opp.org} (${opp.category}). ${deadlineText}`,
          createdAt: getCurrentDateLabel(),
          read: false,
          type: 'saved_search',
          opportunityId: opp.id,
          dbOpportunityId: opp.dbId,
          savedSearchId: search.id,
          dbSavedSearchId: search.dbId,
        });
      }
    }
  }

  return candidates;
}
