import { Scale, X } from 'lucide-react';
import { Opportunity } from '../types';

interface CompareBarProps {
  compareIds: string[];
  opportunities: Opportunity[];
  hideOnMobile?: boolean;
  onOpenCompare: () => void;
  onClearCompare: () => void;
}

export function CompareBar({
  compareIds,
  opportunities,
  hideOnMobile = false,
  onOpenCompare,
  onClearCompare,
}: CompareBarProps) {
  if (compareIds.length === 0) return null;

  const selectedNames = compareIds
    .map((id) => opportunities.find((o) => o.id === id)?.title)
    .filter(Boolean);

  return (
    <div
      role="region"
      aria-label="Scholarship comparison bar"
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-36px)] max-w-[760px] bg-[#214C3A] text-white rounded-[14px] px-4 py-3 shadow-sm border border-[#193C2E] ${
        hideOnMobile ? 'hidden lg:flex' : 'flex'
      } flex-wrap items-center justify-between gap-3`}
    >
      <div className="min-w-0 flex-1 flex items-center gap-2.5">
        <Scale className="w-5 h-5 shrink-0 text-[#E6EEE7]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-heading text-[14px] font-bold tabular-nums">
            {compareIds.length} of 3 scholarships selected
          </p>
          <p className="text-[12px] text-[#E6EEE7] truncate">{selectedNames.join(' · ')}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onClearCompare}
          className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-white/25 text-white hover:bg-white/10 font-heading text-[13px] font-semibold inline-flex items-center gap-1"
        >
          <X className="w-3.5 h-3.5" />
          <span>Clear</span>
        </button>
        <button
          type="button"
          onClick={onOpenCompare}
          className="min-h-[40px] px-4 py-1.5 rounded-[10px] bg-white hover:bg-[#F7F5EF] text-[#214C3A] font-heading text-[13px] font-bold whitespace-nowrap"
        >
          Compare ({compareIds.length})
        </button>
      </div>
    </div>
  );
}
