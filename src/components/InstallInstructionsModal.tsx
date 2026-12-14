import { useEffect } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';

interface InstallInstructionsModalProps {
  isOpen: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export function InstallInstructionsModal({
  isOpen,
  isIOS,
  onClose,
}: InstallInstructionsModalProps) {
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E6E5DD] rounded-[18px] w-full max-w-[520px] max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="install-modal-title"
                className="font-heading text-[20px] font-bold text-[#252B27]"
              >
                Install Internship Compass
              </h2>
              <p className="mt-1 text-[14px] text-[#737B74]">
                Add Compass to your home screen or desktop for quick access like a native app.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF] shrink-0"
            aria-label="Close install instructions"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div
            className={`rounded-[14px] border p-4 ${
              isIOS
                ? 'bg-[#E6EEE7]/60 border-[#214C3A]/30'
                : 'bg-[#F7F5EF] border-[#E6E5DD]'
            }`}
          >
            <div className="flex items-center gap-2 font-heading text-[15px] font-bold text-[#252B27]">
              <Share className="w-4 h-4 text-[#214C3A] shrink-0" aria-hidden="true" />
              <span>iPhone or iPad (Safari)</span>
            </div>
            <ol className="mt-2.5 space-y-2 text-[14px] text-[#252B27]/85 list-decimal list-inside">
              <li>
                Open this page in <strong>Safari</strong> and tap the <strong>Share</strong> icon in
                the browser bar.
              </li>
              <li>
                Scroll down the share sheet and tap{' '}
                <strong className="inline-flex items-center gap-1">
                  <PlusSquare className="w-3.5 h-3.5 inline text-[#214C3A]" aria-hidden="true" />
                  Add to Home Screen
                </strong>
                .
              </li>
              <li>
                Tap <strong>Add</strong> in the top-right corner to place Compass on your home
                screen.
              </li>
            </ol>
          </div>

          <div
            className={`rounded-[14px] border p-4 ${
              !isIOS
                ? 'bg-[#E6EEE7]/60 border-[#214C3A]/30'
                : 'bg-[#F7F5EF] border-[#E6E5DD]'
            }`}
          >
            <div className="flex items-center gap-2 font-heading text-[15px] font-bold text-[#252B27]">
              <Smartphone className="w-4 h-4 text-[#214C3A] shrink-0" aria-hidden="true" />
              <span>Android &amp; Desktop (Chrome, Edge, or other browsers)</span>
            </div>
            <ol className="mt-2.5 space-y-2 text-[14px] text-[#252B27]/85 list-decimal list-inside">
              <li>
                Open your browser menu (<strong>⋮</strong> or <strong>⋯</strong>) or look for the
                install icon in the address bar.
              </li>
              <li>
                Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </li>
              <li>
                Confirm to open Internship Compass in its own standalone window.
              </li>
            </ol>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[14px] transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
