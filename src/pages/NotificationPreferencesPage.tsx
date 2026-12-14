import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, MailWarning } from 'lucide-react';
import {
  NotificationFrequency,
  NotificationPreferences,
  OpportunityCategory,
  PageRoute,
} from '../types';

interface NotificationPreferencesPageProps {
  preferences: NotificationPreferences;
  isCloudMode?: boolean;
  onSavePreferences: (next: NotificationPreferences) => void;
  onNavigate: (page: PageRoute) => void;
}

const ALL_CATEGORIES: OpportunityCategory[] = [
  'Internships',
  'Scholarships',
  'Jobs',
  'Research',
  'Training',
  'Competitions',
];

const FREQUENCIES: NotificationFrequency[] = ['Immediately', 'Daily', 'Weekly'];

export function NotificationPreferencesPage({
  preferences,
  isCloudMode = false,
  onSavePreferences,
  onNavigate,
}: NotificationPreferencesPageProps) {
  const [draft, setDraft] = useState<NotificationPreferences>(preferences);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(preferences);
  }, [preferences]);

  const toggleCategory = (cat: OpportunityCategory) => {
    setSavedNotice(false);
    setDraft((prev) => {
      const exists = prev.categories.includes(cat);
      return {
        ...prev,
        categories: exists
          ? prev.categories.filter((c) => c !== cat)
          : [...prev.categories, cat],
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences(draft);
    setSavedNotice(true);
  };

  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-6 max-w-[760px]">
      <button
        type="button"
        onClick={() => onNavigate('notifications')}
        className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 -ml-3 rounded-[10px] text-[14px] font-heading font-semibold text-[#214C3A] hover:bg-[#E6EEE7]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Notifications</span>
      </button>

      <div>
        <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
          {isCloudMode
            ? 'Preferences synced to your account'
            : 'Local preferences (signed out)'}
        </p>
        <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
          Notification preferences
        </h1>
        <p className="mt-1.5 text-[15px] text-[#737B74]">
          Choose which alert types and categories trigger in-app notifications.{' '}
          {isCloudMode
            ? 'Saved to your account profile so paused or opted-out alerts stay off.'
            : 'Saved locally in this browser while signed out.'}
        </p>
      </div>

      {/* Honest Email Readiness Banner */}
      <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-4 sm:p-5 flex items-start gap-3">
        <MailWarning className="w-5 h-5 text-[#D47A58] shrink-0 mt-0.5" />
        <div className="min-w-0 space-y-1">
          <p className="font-heading text-[14px] font-bold text-[#252B27]">
            Email sending is not active yet
          </p>
          <p className="text-[13px] text-[#737B74] leading-relaxed">
            In-app alerts work now. External emails require two missing settings before they can
            be sent: a provider API key (e.g.{' '}
            <code className="text-[12px] font-mono bg-[#F7F5EF] px-1.5 py-0.5 rounded">
              RESEND_API_KEY
            </code>
            ) and a verified sender domain / from address (
            <code className="text-[12px] font-mono bg-[#F7F5EF] px-1.5 py-0.5 rounded">
              ALERT_FROM_EMAIL
            </code>
            ). You can still save your opt-in choice below in advance.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-7 space-y-6"
      >
        {/* Pause all notifications */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#E6E5DD]">
          <div>
            <h2 className="font-heading text-[17px] font-bold text-[#252B27]">
              Pause all notifications
            </h2>
            <p className="mt-1 text-[13px] text-[#737B74]">
              Stop generating any new deadline reminders, saved-search matches, or future email
              alerts.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.pauseAll}
            onClick={() => {
              setSavedNotice(false);
              setDraft((prev) => ({ ...prev, pauseAll: !prev.pauseAll }));
            }}
            className={`min-h-[40px] px-4 py-2 rounded-[10px] font-heading text-[13px] font-semibold border transition-colors shrink-0 ${
              draft.pauseAll
                ? 'bg-[#F6E9E2] border-[#C44D4D]/40 text-[#C44D4D]'
                : 'bg-[#E6EEE7] border-[#214C3A]/25 text-[#214C3A]'
            }`}
          >
            {draft.pauseAll ? 'Paused' : 'Active'}
          </button>
        </div>

        {/* Categories to follow */}
        <div className="space-y-3">
          <h2 className="font-heading text-[17px] font-bold text-[#252B27]">
            Categories to follow
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ALL_CATEGORIES.map((cat) => {
              const checked = draft.categories.includes(cat);
              return (
                <label
                  key={cat}
                  className={`min-h-[46px] px-4 py-2.5 rounded-[10px] border flex items-center gap-3 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[#E6EEE7] border-[#214C3A]/30 text-[#214C3A]'
                      : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(cat)}
                    className="w-4 h-4 accent-[#214C3A]"
                  />
                  <span className="text-[14px] font-medium">{cat}</span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Frequency */}
        <div className="space-y-3 pt-4 border-t border-[#E6E5DD]">
          <h2 className="font-heading text-[17px] font-bold text-[#252B27]">Alert frequency</h2>
          <div className="flex flex-wrap gap-2.5">
            {FREQUENCIES.map((freq) => {
              const active = draft.frequency === freq;
              return (
                <button
                  key={freq}
                  type="button"
                  onClick={() => {
                    setSavedNotice(false);
                    setDraft((prev) => ({ ...prev, frequency: freq }));
                  }}
                  className={`min-h-[42px] px-4 py-2 rounded-[10px] border font-heading text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#214C3A] border-[#214C3A] text-white'
                      : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27] hover:bg-white'
                  }`}
                >
                  {freq}
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-type opt-ins */}
        <div className="pt-4 border-t border-[#E6E5DD] space-y-4">
          <h2 className="font-heading text-[17px] font-bold text-[#252B27]">Alert types</h2>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-heading text-[15px] font-bold text-[#252B27]">
                Deadline reminders (7, 3, and 1 days before)
              </h3>
              <p className="mt-0.5 text-[13px] text-[#737B74]">
                Generate alerts when a saved or tracked listing with a confirmed deadline enters a
                7-day, 3-day, or 1-day window.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={draft.deadlineRemindersEnabled}
                onChange={(e) => {
                  setSavedNotice(false);
                  setDraft((prev) => ({
                    ...prev,
                    deadlineRemindersEnabled: e.target.checked,
                  }));
                }}
                className="w-5 h-5 accent-[#214C3A]"
              />
              <span className="text-[14px] font-medium text-[#252B27]">Enabled</span>
            </label>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-heading text-[15px] font-bold text-[#252B27]">
                Saved-search &amp; new-listing alerts
              </h3>
              <p className="mt-0.5 text-[13px] text-[#737B74]">
                Generate alerts when a verified opportunity matches one of your saved searches.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={draft.savedSearchAlertsEnabled}
                onChange={(e) => {
                  setSavedNotice(false);
                  setDraft((prev) => ({
                    ...prev,
                    savedSearchAlertsEnabled: e.target.checked,
                  }));
                }}
                className="w-5 h-5 accent-[#214C3A]"
              />
              <span className="text-[14px] font-medium text-[#252B27]">Enabled</span>
            </label>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-heading text-[15px] font-bold text-[#252B27]">
                Email alerts (inactive until provider is configured)
              </h3>
              <p className="mt-0.5 text-[13px] text-[#737B74]">
                Opt in for future email delivery once{' '}
                <code className="text-[12px] font-mono bg-[#F7F5EF] px-1 rounded">
                  RESEND_API_KEY
                </code>{' '}
                and{' '}
                <code className="text-[12px] font-mono bg-[#F7F5EF] px-1 rounded">
                  ALERT_FROM_EMAIL
                </code>{' '}
                are set. Currently inactive — no emails are sent.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 min-h-[44px] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={draft.emailAlertsOptIn}
                onChange={(e) => {
                  setSavedNotice(false);
                  setDraft((prev) => ({
                    ...prev,
                    emailAlertsOptIn: e.target.checked,
                  }));
                }}
                className="w-5 h-5 accent-[#214C3A]"
              />
              <span className="text-[14px] font-medium text-[#252B27]">Opt in</span>
            </label>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6E5DD] flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
          >
            Save preferences
          </button>

          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#287A52]">
              <CheckCircle2 className="w-4 h-4" />
              <span>{isCloudMode ? 'Preferences saved to account' : 'Preferences saved locally'}</span>
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
