import { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, AlertCircle } from 'lucide-react';
import { Opportunity, TrackedApplication } from '../types';
import {
  computeDeadlineInfo,
  getCurrentDateLongLabel,
  getCurrentIsoDate,
} from '../data/opportunities';

interface CalendarPageProps {
  opportunities: Opportunity[];
  savedIds: string[];
  tracker: TrackedApplication[];
  onOpenDetail: (id: string) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarPage({
  opportunities,
  savedIds,
  tracker,
  onOpenDetail,
}: CalendarPageProps) {
  const todayIso = getCurrentIsoDate();
  const [viewYear, setViewYear] = useState(() => new Date().getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getUTCMonth());

  const visibleOpportunities = useMemo(
    () => opportunities.filter((o) => o.adminStatus !== 'Draft' && o.adminStatus !== 'Rejected'),
    [opportunities]
  );

  const trackedIds = useMemo(
    () => new Set([...savedIds, ...tracker.map((t) => t.opportunityId)]),
    [savedIds, tracker]
  );

  const confirmedEventsByDate = useMemo(() => {
    const map: Record<
      string,
      { opp: Opportunity; isClosed: boolean; badgeText: string; isTracked: boolean }[]
    > = {};
    for (const opp of visibleOpportunities) {
      if (!opp.deadlineIso) continue;
      const d = new Date(opp.deadlineIso);
      if (Number.isNaN(d.getTime())) continue;
      // Extract calendar date (matches YYYY-MM-DD of real deadlines cleanly)
      const dateKey = opp.deadlineIso.slice(0, 10);
      const dl = computeDeadlineInfo(opp);
      if (!map[dateKey]) map[dateKey] = [];
      map[dateKey].push({
        opp,
        isClosed: dl.isClosed,
        badgeText: dl.badgeText,
        isTracked: trackedIds.has(opp.id),
      });
    }
    return map;
  }, [visibleOpportunities, trackedIds]);

  const unconfirmedListings = useMemo(
    () => visibleOpportunities.filter((opp) => !opp.deadlineIso),
    [visibleOpportunities]
  );

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayJs = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
  const leadingEmptyDays = (firstDayJs + 6) % 7; // Monday-first grid

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const currentMonthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const eventsThisMonth = Object.entries(confirmedEventsByDate)
    .filter(([key]) => key.startsWith(currentMonthPrefix))
    .sort(([a], [b]) => a.localeCompare(b));

  const allConfirmedSorted = Object.entries(confirmedEventsByDate).sort(([a], [b]) =>
    a.localeCompare(b)
  );

  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-8">
      <div className="max-w-[760px]">
        <div className="inline-flex items-center gap-2 text-[13px] font-heading font-semibold text-[#214C3A]">
          <CalendarIcon className="w-4 h-4" />
          <span>Opportunity Calendar</span>
        </div>
        <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
          Confirmed application deadlines
        </h1>
        <p className="mt-2 text-[15px] text-[#737B74]">
          Only verified or explicitly confirmed deadlines are placed on calendar dates. Today:{' '}
          {getCurrentDateLongLabel()}. Programmes without a listed or confirmed date sit in the
          separate panel beside the calendar.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar */}
        <section className="lg:col-span-8 bg-white border border-[#E6E5DD] rounded-[18px] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] hover:bg-[#E6EEE7] text-[#252B27]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewYear(now.getUTCFullYear());
                  setViewMonth(now.getUTCMonth());
                }}
                className="min-h-[42px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[13px] font-heading font-semibold text-[#214C3A]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="min-w-[42px] min-h-[42px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] hover:bg-[#E6EEE7] text-[#252B27]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] font-heading font-bold text-[#737B74]">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="min-h-[68px] sm:min-h-[82px] rounded-[10px] bg-[#F7F5EF]/50"
              />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
                dayNum
              ).padStart(2, '0')}`;
              const dayEvents = confirmedEventsByDate[dateKey] || [];
              const isReferenceToday = dateKey === todayIso;

              return (
                <div
                  key={dateKey}
                  className={`min-h-[68px] sm:min-h-[82px] rounded-[10px] border p-1.5 flex flex-col gap-1 ${
                    isReferenceToday
                      ? 'border-[#214C3A] bg-[#E6EEE7]/50'
                      : dayEvents.length > 0
                        ? 'border-[#D47A58]/50 bg-[#F6E9E2]/45'
                        : 'border-[#E6E5DD] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[12px] font-heading font-bold tabular-nums ${
                        isReferenceToday ? 'text-[#214C3A]' : 'text-[#252B27]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {isReferenceToday && (
                      <span className="hidden sm:inline text-[10px] font-heading font-bold text-[#214C3A]">
                        Today
                      </span>
                    )}
                  </div>

                  {dayEvents.map(({ opp, isClosed }) => (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => onOpenDetail(opp.id)}
                      title={`${opp.title} — ${opp.deadlineDisplay}`}
                      className={`text-left px-1.5 py-1 rounded-[6px] text-[10px] sm:text-[11px] font-heading font-semibold leading-tight truncate ${
                        isClosed
                          ? 'bg-white border border-[#C44D4D]/40 text-[#C44D4D]'
                          : 'bg-[#214C3A] text-white'
                      }`}
                    >
                      {opp.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Events listed clearly for the viewed month */}
          <div className="pt-4 border-t border-[#E6E5DD] space-y-3">
            <h3 className="font-heading text-[16px] font-bold text-[#252B27]">
              Deadlines in {MONTH_NAMES[viewMonth]} {viewYear}
            </h3>
            {eventsThisMonth.length > 0 ? (
              <ul className="space-y-2.5">
                {eventsThisMonth.map(([dateKey, items]) =>
                  items.map(({ opp, isClosed, badgeText, isTracked }) => (
                    <li
                      key={`${dateKey}-${opp.id}`}
                      className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] font-heading font-bold">
                          <span className={isClosed ? 'text-[#C44D4D]' : 'text-[#B7791F]'}>
                            {isClosed ? 'Closed / Historical (Past)' : badgeText}
                          </span>
                          {isTracked && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-[#E6EEE7] text-[#214C3A]">
                              In Tracker
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-heading text-[15px] font-bold text-[#252B27]">
                          {opp.title}
                        </p>
                        <p className="text-[13px] text-[#737B74]">{opp.deadlineDisplay}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(opp.id)}
                        className="min-h-[40px] px-3.5 py-2 rounded-[10px] bg-white border border-[#E6E5DD] hover:border-[#214C3A] text-[#214C3A] font-heading text-[13px] font-semibold shrink-0 self-start sm:self-auto"
                      >
                        View details
                      </button>
                    </li>
                  ))
                )}
              </ul>
            ) : (
              <p className="text-[14px] text-[#737B74]">
                No confirmed deadlines in {MONTH_NAMES[viewMonth]} {viewYear}. Jump to Oct 2026,
                Nov 2026, or Dec 2026 using the controls above or list below.
              </p>
            )}
          </div>
        </section>

        {/* Side Column: No confirmed date + All Confirmed Dates Quick Jump */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="bg-white border border-[#E6E5DD] rounded-[18px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#B7791F]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <h2 className="font-heading text-[17px] font-bold text-[#252B27]">
                No listed or confirmed date
              </h2>
            </div>
            <p className="text-[13px] text-[#737B74] leading-relaxed">
              These programmes either do not list a closing date or have no confirmed closing date
              yet, so they are never placed on a guess date on the calendar.
            </p>
            <ul className="space-y-3 pt-1">
              {unconfirmedListings.map((opp) => (
                <li
                  key={opp.id}
                  className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[10px] p-3.5 space-y-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDetail(opp.id)}
                    className="text-left font-heading text-[14px] font-bold text-[#252B27] hover:text-[#214C3A]"
                  >
                    {opp.title}
                  </button>
                  <p className="text-[12px] text-[#737B74]">{opp.deadlineDisplay}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-[#E6E5DD] rounded-[18px] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#214C3A] shrink-0" />
              <h2 className="font-heading text-[17px] font-bold text-[#252B27]">
                All dated listings ({allConfirmedSorted.length})
              </h2>
            </div>
            <ul className="space-y-2.5">
              {allConfirmedSorted.map(([dateKey, items]) =>
                items.map(({ opp, isClosed, badgeText }) => {
                  const [yStr, mStr] = dateKey.split('-');
                  return (
                    <li
                      key={`all-${dateKey}-${opp.id}`}
                      className="border-b border-[#E6E5DD] last:border-b-0 pb-2.5 last:pb-0 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(opp.id)}
                          className="text-left font-heading text-[13px] font-bold text-[#252B27] hover:text-[#214C3A]"
                        >
                          {opp.title}
                        </button>
                        <p className="text-[12px] text-[#737B74]">
                          {opp.deadlineDisplay} ·{' '}
                          <span className={isClosed ? 'text-[#C44D4D]' : 'text-[#287A52]'}>
                            {isClosed ? 'Closed / Past' : badgeText}
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setViewYear(Number(yStr));
                          setViewMonth(Number(mStr) - 1);
                        }}
                        className="text-[12px] font-heading font-semibold text-[#214C3A] hover:underline shrink-0"
                      >
                        Show month
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
