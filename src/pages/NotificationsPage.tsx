import { Bell, Bookmark, Check, Clock, Settings, Trash2 } from 'lucide-react';
import { LocalNotification, PageRoute } from '../types';

interface NotificationsPageProps {
  notifications: LocalNotification[];
  notificationsPaused: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearNotifications: () => void;
  onOpenOpportunity: (opportunityId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function NotificationsPage({
  notifications,
  notificationsPaused,
  onMarkRead,
  onMarkAllRead,
  onClearNotifications,
  onOpenOpportunity,
  onNavigate,
}: NotificationsPageProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-6 max-w-[920px]">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
            Alerts &amp; Reminders (Local Demo)
          </p>
          <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
            Notifications ({unreadCount} unread)
          </h1>
          <p className="mt-1.5 text-[15px] text-[#737B74]">
            Real local notifications triggered when you save a search or set a deadline reminder
            in your Application Tracker. No simulated counts or external emails in this build.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('saved_searches')}
            className="min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Bookmark className="w-4 h-4 text-[#214C3A]" />
            <span>Saved searches</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('notification_preferences')}
            className="min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Settings className="w-4 h-4 text-[#214C3A]" />
            <span>Preferences</span>
          </button>
        </div>
      </div>

      {notificationsPaused && (
        <div className="bg-[#F6E9E2] border border-[#D47A58]/35 rounded-[14px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[14px] font-medium text-[#252B27]">
            Notifications are currently paused in your preferences.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('notification_preferences')}
            className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-white border border-[#E6E5DD] text-[#214C3A] font-heading text-[13px] font-semibold self-start sm:self-auto"
          >
            Resume in Preferences
          </button>
        </div>
      )}

      {notifications.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
            className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#214C3A] disabled:opacity-50 text-white font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Mark all as read</span>
          </button>
          <button
            type="button"
            onClick={onClearNotifications}
            className="min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[#C44D4D] hover:bg-[#F6E9E2] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear all</span>
          </button>
        </div>
      )}

      {notifications.length > 0 ? (
        <ul className="space-y-3">
          {notifications.map((item) => (
            <li
              key={item.id}
              className={`rounded-[14px] border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                item.read
                  ? 'bg-white border-[#E6E5DD]'
                  : 'bg-[#E6EEE7]/65 border-[#214C3A]/30'
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[12px] font-heading font-bold ${
                      item.type === 'deadline_reminder' ? 'text-[#B7791F]' : 'text-[#214C3A]'
                    }`}
                  >
                    {item.type === 'deadline_reminder' ? (
                      <Clock className="w-3.5 h-3.5" />
                    ) : (
                      <Bell className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {item.type === 'deadline_reminder'
                        ? 'Deadline reminder'
                        : 'Saved search alert'}
                    </span>
                  </span>
                  <span className="text-[12px] text-[#737B74]">{item.createdAt}</span>
                  {!item.read && (
                    <span className="px-2 py-0.5 rounded-[6px] bg-[#214C3A] text-white text-[11px] font-heading font-bold">
                      Unread
                    </span>
                  )}
                </div>

                <h2 className="font-heading text-[16px] font-bold text-[#252B27]">{item.title}</h2>
                <p className="text-[14px] text-[#737B74] leading-relaxed">{item.message}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {item.opportunityId && (
                  <button
                    type="button"
                    onClick={() => onOpenOpportunity(item.opportunityId!)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-white border border-[#E6E5DD] hover:border-[#214C3A] text-[#214C3A] font-heading text-[13px] font-semibold"
                  >
                    Open listing
                  </button>
                )}
                {item.savedSearchId && (
                  <button
                    type="button"
                    onClick={() => onNavigate('saved_searches')}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-[10px] bg-white border border-[#E6E5DD] hover:border-[#214C3A] text-[#214C3A] font-heading text-[13px] font-semibold"
                  >
                    View saved search
                  </button>
                )}
                {!item.read && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(item.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[#252B27] font-heading text-[13px] font-semibold"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-8 text-center space-y-3">
          <Bell className="w-8 h-8 text-[#737B74] mx-auto" />
          <h2 className="font-heading text-[19px] font-bold text-[#252B27]">
            No notifications yet
          </h2>
          <p className="text-[14px] text-[#737B74] max-w-[480px] mx-auto">
            Notifications appear here only when triggered by your own actions — such as saving a
            search on Explore or setting a deadline reminder on a tracked listing.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#214C3A] text-white font-heading text-[14px] font-semibold"
            >
              Explore &amp; save a search
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracker')}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[#252B27] font-heading text-[14px] font-semibold"
            >
              Open Application Tracker
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
