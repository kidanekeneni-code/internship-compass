import React, { useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { Opportunity } from '../types';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunities: Opportunity[];
  initialOpportunityId?: string;
  onSubmitReport: (opportunityId: string, opportunityTitle: string, reason: string, details: string) => void;
}

export function ReportModal({
  isOpen,
  onClose,
  opportunities,
  initialOpportunityId,
  onSubmitReport,
}: ReportModalProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialOpportunityId || opportunities[0]?.id || 'general'
  );
  const [reason, setReason] = useState('Deadline changed or closed');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = opportunities.find((o) => o.id === selectedId);
    const title = matched ? matched.title : 'General Platform Listing';
    onSubmitReport(selectedId, title, reason, details.trim() || 'No additional details provided.');
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setDetails('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="bg-white border border-[#E6E5DD] rounded-[18px] w-full max-w-[520px] p-6 sm:p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="report-modal-title" className="font-heading text-[20px] font-bold text-[#252B27]">
              Report incorrect information
            </h2>
            <p className="mt-1 text-[14px] text-[#737B74]">
              Help keep Internship Compass accurate. Reports are logged locally on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-[10px] border border-[#E6E5DD] text-[#252B27] hover:bg-[#F7F5EF]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-6 bg-[#E6EEE7] border border-[#214C3A]/20 rounded-[14px] p-5">
            <div className="flex items-center gap-2 text-[#287A52] font-heading font-bold text-[16px]">
              <CheckCircle2 className="w-5 h-5" />
              <span>Report recorded locally</span>
            </div>
            <p className="mt-2 text-[14px] text-[#252B27]">
              Thank you for flagging this listing. You can also review and update listings directly
              inside the Demo Admin Workspace.
            </p>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="mt-4 w-full min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#214C3A] text-white font-heading font-semibold text-[14px]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="report-listing" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                Listing
              </label>
              <select
                id="report-listing"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
              >
                {opportunities.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
                <option value="general">General / Organisation to follow</option>
              </select>
            </div>

            <div>
              <label htmlFor="report-reason" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                What needs correction?
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
              >
                <option value="Deadline changed or closed">Deadline changed or closed</option>
                <option value="Broken official link">Broken official link</option>
                <option value="Eligibility mismatch">Eligibility details inaccurate</option>
                <option value="Funding details unclear">Funding details unclear</option>
                <option value="Other factual correction">Other factual correction</option>
              </select>
            </div>

            <div>
              <label htmlFor="report-details" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                Details or official source note
              </label>
              <textarea
                id="report-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Paste the official link or describe what changed..."
                className="w-full px-3 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px] text-[#252B27]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-4 py-2.5 min-h-[44px] rounded-[10px] border border-[#E6E5DD] text-[#252B27] font-heading font-semibold text-[14px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 min-h-[44px] rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading font-semibold text-[14px]"
              >
                Submit report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
