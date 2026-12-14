import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Search,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';

interface HowToUseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const GUIDE_STEPS = [
  {
    title: 'Find opportunities',
    description:
      'Use Explore, search, and filters (location, type, remote/hybrid/on-site, funding coverage, deadline, and verification) to find open internships and global scholarships, or follow Ethiopian employers on the Internships page.',
    note: 'You can browse every opportunity freely without creating an account.',
    icon: Search,
  },
  {
    title: 'Check eligibility and the deadline',
    description:
      'Open any opportunity detail page to review eligibility criteria, confirmed funding coverage, required documents, and the application deadline.',
    note: 'When a host page has not published a date, Compass shows "Deadline not listed — check official page" or "Verification pending" rather than guessing.',
    icon: ShieldCheck,
  },
  {
    title: 'Save opportunities and compare scholarships',
    description:
      'Save interesting programmes to keep them close, and add up to three scholarships to the Compare bar to view deadlines, funding, degree levels, and requirements side by side.',
    note: 'Comparison works across both Explore and opportunity detail pages.',
    icon: Bookmark,
  },
  {
    title: 'Create your profile to get matches',
    description:
      'Visit Profile & Preferences to share your Ethiopian university, degree level, academic field, interests, and skills. Compass checks eligibility first and ranks matching opportunities for you.',
    note: 'The profile wizard is optional and skippable at any time.',
    icon: UserCheck,
  },
  {
    title: 'Track your applications and document checklist',
    description:
      'Move each saved listing through Saved, Preparing, Applied, Interview, Accepted, or Rejected in the Application Tracker, and tick off required documents on the detail page or in the tracker.',
    note: 'You can also view upcoming deadlines on the Opportunity Calendar.',
    icon: ClipboardList,
  },
  {
    title: 'Check alerts in the app',
    description:
      'Open Notifications to check deadline reminders (7, 3, or 1 day before confirmed deadlines) and matches for your saved searches. Manage alert types or pause reminders in Notification Preferences.',
    note: 'Important: Alerts are in-app only right now — email alert sending is not active yet.',
    icon: Bell,
  },
  {
    title: 'Sign in to sync your data and use the Document Vault',
    description:
      'Create an optional free account on Sign In / Register to sync your profile, followed organisations, saves, tracker, saved searches, and in-app notifications across devices, and upload private files (up to 10 MB) to the Document Vault.',
    note: 'Signed-out browsing stays saved locally in this browser only.',
    icon: CheckCircle2,
  },
  {
    title: 'Apply on the official link before the deadline',
    description:
      'Internship Compass never collects or submits applications on your behalf. Always open the verified official host link and complete your application directly on the host website before the deadline.',
    note: 'Spot an outdated date or broken link? Use "Report incorrect info" in the footer or on any listing.',
    icon: ExternalLink,
  },
] as const;

export function HowToUseModal({ isOpen, onClose }: HowToUseModalProps) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalSteps = GUIDE_STEPS.length;
  const currentStep = GUIDE_STEPS[stepIndex] || GUIDE_STEPS[0];
  const StepIcon = currentStep.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const progressPercent = Math.round(((stepIndex + 1) / totalSteps) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-use-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E6E5DD] rounded-[18px] w-full max-w-[560px] max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[12px] font-heading font-semibold uppercase tracking-wide text-[#214C3A]">
                Step {stepIndex + 1} of {totalSteps}
              </p>
              <h2
                id="how-to-use-modal-title"
                className="font-heading text-[20px] font-bold text-[#252B27]"
              >
                How to use Internship Compass
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF] shrink-0"
            aria-label="Close guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className="mt-4 h-2 w-full rounded-full bg-[#E6EEE7] overflow-hidden"
          role="progressbar"
          aria-valuenow={stepIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-label="Guide progress"
        >
          <div
            className="h-full bg-[#214C3A] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="mt-5 rounded-[14px] border border-[#E6E5DD] bg-[#F7F5EF] p-5">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-[10px] bg-white border border-[#E6E5DD] text-[#214C3A] flex items-center justify-center shrink-0">
              <StepIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-heading text-[18px] font-bold text-[#252B27]">
                {stepIndex + 1}. {currentStep.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#252B27]/90">
                {currentStep.description}
              </p>
            </div>
          </div>

          <div
            className={`mt-4 rounded-[10px] border px-3.5 py-2.5 text-[13px] leading-relaxed ${
              stepIndex === 5
                ? 'bg-[#F6E9E2] border-[#D47A58]/40 text-[#9E4E30] font-medium'
                : 'bg-white border-[#E6E5DD] text-[#737B74]'
            }`}
          >
            {currentStep.note}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-[10px] text-[14px] font-heading font-semibold text-[#737B74] hover:text-[#252B27] hover:bg-[#F7F5EF] transition-colors"
          >
            Skip
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              disabled={isFirst}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[#252B27] font-heading font-semibold text-[14px] disabled:opacity-45 disabled:cursor-not-allowed hover:bg-[#F7F5EF] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[14px] transition-colors"
              >
                <span>Finish</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1))}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[14px] transition-colors"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
