import React, { useState } from 'react';
import {
  Plus,
  RotateCcw,
  CheckCircle2,
  Edit3,
  ShieldAlert,
  RefreshCw,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  AdminStatus,
  Arrangement,
  AvailabilityStatus,
  ChangeHistoryEntry,
  DataSourceInfo,
  IssueReport,
  Opportunity,
  OpportunityCategory,
  PageRoute,
  UserRole,
  VerificationChecklist,
  VerificationStatus,
} from '../types';
import { computeDeadlineInfo } from '../data/opportunities';
import { BACKEND_STATUS_MESSAGES, getBackendStatus } from '../lib/backendStatus';
import {
  AdminOpportunityCreateInput,
  AdminOpportunityUpdateInput,
  validateAndNormaliseDeadlineIso,
} from '../lib/adminService';

interface AdminPageProps {
  opportunities: Opportunity[];
  reports: IssueReport[];
  dataSource?: DataSourceInfo;
  isSupabaseSignedIn?: boolean;
  userRole?: UserRole;
  onSaveOpportunities: (next: Opportunity[]) => void;
  onAdminUpdateOpportunity: (
    oppId: string,
    input: AdminOpportunityUpdateInput,
    localNextOpportunities: Opportunity[]
  ) => Promise<{ ok: boolean; message: string }>;
  onAdminCreateOpportunity: (
    input: AdminOpportunityCreateInput,
    localNewOpp: Opportunity
  ) => Promise<{ ok: boolean; message: string }>;
  onAdminRecheckOpportunity: (
    oppId: string,
    summary: string,
    localNextOpportunities: Opportunity[]
  ) => Promise<{ ok: boolean; message: string }>;
  onResetOpportunities: () => void | Promise<void>;
  onClearReport: (reportId: string) => void;
  onNavigate: (page: PageRoute) => void;
}

function getTodayFormatted(): { isoDate: string; displayDate: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const displayDate = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return { isoDate: `${year}-${month}-${day}`, displayDate };
}

const ADMIN_STATUSES: AdminStatus[] = [
  'Draft',
  'Verification pending',
  'Verified',
  'Published',
  'Updated',
  'Expired',
  'Closed',
  'Rejected',
];

const CATEGORIES: OpportunityCategory[] = [
  'Scholarships',
  'Internships',
  'Jobs',
  'Research',
  'Training',
  'Competitions',
];

const ARRANGEMENTS: Arrangement[] = ['On-site', 'Hybrid', 'Remote', 'Check official site'];

const DEFAULT_CHECKLIST: VerificationChecklist = {
  officialUrlChecked: false,
  deadlineConfirmed: false,
  fundingVerified: false,
  eligibilityConfirmed: false,
};

export function AdminPage({
  opportunities,
  reports,
  dataSource,
  isSupabaseSignedIn = false,
  userRole = 'student',
  onSaveOpportunities,
  onAdminUpdateOpportunity,
  onAdminCreateOpportunity,
  onAdminRecheckOpportunity,
  onResetOpportunities,
  onClearReport,
  onNavigate,
}: AdminPageProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [lastRecheckedId, setLastRecheckedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Create/Edit form state
  const [formTitle, setFormTitle] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formCategory, setFormCategory] = useState<OpportunityCategory>('Scholarships');
  const [formCountry, setFormCountry] = useState('Ethiopia');
  const [formLocation, setFormLocation] = useState('Addis Ababa, Ethiopia');
  const [formArrangement, setFormArrangement] = useState<Arrangement>('On-site');
  const [formLevel, setFormLevel] = useState("Master's");
  const [formFunding, setFormFunding] = useState('Check official site');
  const [formEligibility, setFormEligibility] = useState('Check official site');
  const [formDeadlineDisplay, setFormDeadlineDisplay] = useState('Check official site');
  const [formDeadlineIso, setFormDeadlineIso] = useState('');
  const [originalDeadlineIso, setOriginalDeadlineIso] = useState<string | null>(null);
  const [originalDeadlineDisplay, setOriginalDeadlineDisplay] = useState('');
  const [confirmClearDeadline, setConfirmClearDeadline] = useState(false);
  const [formOfficialUrl, setFormOfficialUrl] = useState('https://');
  const [formDescription, setFormDescription] = useState('');
  const [formAdminStatus, setFormAdminStatus] = useState<AdminStatus>('Draft');
  const [formChecklist, setFormChecklist] = useState<VerificationChecklist>(DEFAULT_CHECKLIST);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const backendStatus = getBackendStatus();
  const isLiveSupabase = backendStatus.connected && dataSource?.source === 'supabase';
  const isLiveAdmin = isLiveSupabase && isSupabaseSignedIn && userRole === 'admin';

  const openCreateForm = () => {
    setEditingId(null);
    setFormTitle('');
    setFormOrg('');
    setFormCategory('Scholarships');
    setFormCountry('Ethiopia');
    setFormLocation('Addis Ababa, Ethiopia');
    setFormArrangement('On-site');
    setFormLevel("Master's");
    setFormFunding('Check official site');
    setFormEligibility('Check official site');
    setFormDeadlineDisplay('Check official site');
    setFormDeadlineIso('');
    setOriginalDeadlineIso(null);
    setOriginalDeadlineDisplay('');
    setConfirmClearDeadline(false);
    setFormOfficialUrl('https://');
    setFormDescription('');
    setFormAdminStatus('Draft');
    setFormChecklist(DEFAULT_CHECKLIST);
    setFormError(null);
    setShowCreateForm(true);
  };

  const openEditForm = (opp: Opportunity) => {
    setEditingId(opp.id);
    setFormTitle(opp.title);
    setFormOrg(opp.org);
    setFormCategory(opp.category);
    setFormCountry(opp.country);
    setFormLocation(opp.location);
    setFormArrangement(opp.arrangement);
    setFormLevel(opp.level);
    setFormFunding(opp.funding);
    setFormEligibility(opp.eligibleNationalities);
    setFormDeadlineDisplay(opp.deadlineDisplay);
    setFormDeadlineIso(opp.deadlineIso || '');
    setOriginalDeadlineIso(opp.deadlineIso);
    setOriginalDeadlineDisplay(opp.deadlineDisplay);
    setConfirmClearDeadline(false);
    setFormOfficialUrl(opp.officialUrl);
    setFormDescription(opp.description);
    setFormAdminStatus(opp.adminStatus);
    setFormChecklist(opp.verificationChecklist || DEFAULT_CHECKLIST);
    setFormError(null);
    setShowCreateForm(true);
  };

  const isClearingExistingDeadline =
    Boolean(editingId) && Boolean(originalDeadlineIso) && formDeadlineIso.trim() === '';

  const handleClearDeadlineInput = () => {
    setFormDeadlineIso('');
    setFormDeadlineDisplay('Check official site');
    setConfirmClearDeadline(false);
    setFormError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionFeedback(null);

    if (!formTitle.trim() || !formOrg.trim()) {
      setFormError('Title and organisation are required.');
      return;
    }

    const parsedDeadline = validateAndNormaliseDeadlineIso(formDeadlineIso);
    if (!parsedDeadline.ok) {
      setFormError(parsedDeadline.error);
      return;
    }

    if (isClearingExistingDeadline && !confirmClearDeadline) {
      setFormError(
        'Please confirm clearing the existing deadline to NULL before saving, or restore a valid date.'
      );
      return;
    }

    const allChecked =
      formChecklist.officialUrlChecked &&
      formChecklist.deadlineConfirmed &&
      formChecklist.fundingVerified &&
      formChecklist.eligibilityConfirmed;

    const verificationStatus: VerificationStatus =
      allChecked || formAdminStatus === 'Verified' || formAdminStatus === 'Published'
        ? 'Verified'
        : 'Verification pending';

    const nextDeadlineIso = parsedDeadline.iso;
    const availabilityStatus: AvailabilityStatus =
      formAdminStatus === 'Closed' || formAdminStatus === 'Expired'
        ? 'Closed'
        : nextDeadlineIso
          ? 'Open'
          : 'Check official site';

    const { isoDate, displayDate } = getTodayFormatted();
    const nextDeadlineDisplay =
      nextDeadlineIso === null
        ? formDeadlineDisplay.trim() || 'Check official site'
        : formDeadlineDisplay.trim() ||
          new Date(nextDeadlineIso).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });

    setIsSubmitting(true);

    try {
      if (editingId) {
        const existing = opportunities.find((o) => o.id === editingId);
        const changeNotes: string[] = [];
        if (existing) {
          if (nextDeadlineIso !== existing.deadlineIso) {
            changeNotes.push(
              `${displayDate} — Deadline changed from ${existing.deadlineIso || 'unconfirmed'} to ${nextDeadlineIso || 'NULL (cleared)'}`
            );
          }
          if (formAdminStatus !== existing.adminStatus) {
            changeNotes.push(
              `${displayDate} — Status changed from ${existing.adminStatus} to ${formAdminStatus}`
            );
          }
        }

        const updatedLocal = opportunities.map((o) => {
          if (o.id !== editingId) return o;
          const existingHistory = o.changeHistory || [];
          const newEntries: ChangeHistoryEntry[] = changeNotes.map((summary, idx) => ({
            id: `hist-${Date.now()}-${idx}`,
            date: displayDate,
            summary,
          }));

          return {
            ...o,
            title: formTitle.trim(),
            org: formOrg.trim(),
            category: formCategory,
            country: formCountry.trim() || 'Check official site',
            location: formLocation.trim() || 'Check official site',
            arrangement: formArrangement,
            level: formLevel.trim() || 'Check official site',
            funding: formFunding.trim() || 'Check official site',
            eligibleNationalities: formEligibility.trim() || 'Check official site',
            deadlineDisplay: nextDeadlineDisplay,
            deadlineIso: nextDeadlineIso,
            officialUrl: formOfficialUrl.trim() || 'https://',
            sourceUrl: formOfficialUrl.trim() || 'https://',
            description: formDescription.trim() || 'Check official site for full description.',
            adminStatus: formAdminStatus,
            verificationStatus,
            availabilityStatus,
            lastVerifiedDate:
              verificationStatus === 'Verified' ? isoDate : o.lastVerifiedDate,
            verificationChecklist: formChecklist,
            changeHistory: [...newEntries, ...existingHistory],
          };
        });

        const res = await onAdminUpdateOpportunity(
          editingId,
          {
            title: formTitle.trim(),
            orgName: formOrg.trim(),
            category: formCategory,
            adminStatus: formAdminStatus,
            deadlineIsoRaw: nextDeadlineIso || '',
            clearDeadlineConfirmed: confirmClearDeadline,
            hadExistingDeadline: Boolean(originalDeadlineIso),
            funding: formFunding.trim() || 'Check official site',
            eligibility: formEligibility.trim() || 'Check official site',
            officialUrl: formOfficialUrl.trim(),
            sourceUrl: formOfficialUrl.trim(),
            markVerifiedNow: verificationStatus === 'Verified',
            changeNote: changeNotes.join(' | ') || `${displayDate} — Updated in Admin`,
          },
          updatedLocal
        );

        if (!res.ok) {
          setFormError(res.message);
          setActionFeedback(res);
          return;
        }

        setActionFeedback(res);
        setShowCreateForm(false);
        setEditingId(null);
      } else {
        const newOpp: Opportunity = {
          id: `custom-${Date.now()}`,
          title: formTitle.trim(),
          category: formCategory,
          org: formOrg.trim(),
          description: formDescription.trim() || 'Check official site for full details.',
          country: formCountry.trim() || 'Ethiopia',
          location: formLocation.trim() || 'Check official site',
          arrangement: formArrangement,
          eligibleNationalities: formEligibility.trim() || 'Check official site',
          fields: ['Engineering'],
          level: formLevel.trim() || "Master's",
          studyLevels: ["Master's"],
          skills: ['Research'],
          funding: formFunding.trim() || 'Check official site',
          fundingType: formFunding.toLowerCase().includes('fully funded')
            ? 'Fully funded'
            : 'Check official site',
          experienceRequirement: 'Check official site',
          duration: 'Check official site',
          deadlineIso: nextDeadlineIso,
          deadlineDisplay: nextDeadlineDisplay,
          officialUrl: formOfficialUrl.trim() || 'https://',
          sourceUrl: formOfficialUrl.trim() || 'https://',
          publishedDate: isoDate,
          discoveredDate: isoDate,
          lastVerifiedDate:
            verificationStatus === 'Verified' ? isoDate : 'Check official site',
          verificationStatus,
          availabilityStatus,
          adminStatus: formAdminStatus,
          eligibilitySummary: [
            formEligibility.trim() ||
              'Verify full eligibility criteria directly on the official host page.',
          ],
          requiredDocuments: ['Check official site'],
          applicationSteps: [
            'Visit the official website to review requirements and submit directly.',
          ],
          verificationChecklist: formChecklist,
          changeHistory: [
            {
              id: `hist-${Date.now()}-create`,
              date: displayDate,
              summary: `${displayDate} — Created in Admin (${formAdminStatus}, deadline: ${nextDeadlineDisplay})`,
            },
          ],
        };

        const res = await onAdminCreateOpportunity(
          {
            title: formTitle.trim(),
            orgName: formOrg.trim(),
            category: formCategory,
            adminStatus: formAdminStatus,
            deadlineIsoRaw: nextDeadlineIso || '',
            funding: formFunding.trim() || 'Check official site',
            eligibility: formEligibility.trim() || 'Check official site',
            officialUrl: formOfficialUrl.trim(),
            sourceUrl: formOfficialUrl.trim(),
            markVerifiedNow: verificationStatus === 'Verified',
            changeNote: `${displayDate} — Created in Admin (${formAdminStatus})`,
          },
          newOpp
        );

        if (!res.ok) {
          setFormError(res.message);
          setActionFeedback(res);
          return;
        }

        setActionFeedback(res);
        setShowCreateForm(false);
        setEditingId(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickSetStatus = async (opp: Opportunity, nextStatus: AdminStatus) => {
    setBusyId(opp.id);
    setActionFeedback(null);
    const { isoDate, displayDate } = getTodayFormatted();
    const summary = `${displayDate} — Admin status updated from ${opp.adminStatus} to ${nextStatus}`;

    const updated = opportunities.map((o) => {
      if (o.id !== opp.id) return o;
      const isVerified = nextStatus === 'Verified' || nextStatus === 'Published';
      const isClosed = nextStatus === 'Closed' || nextStatus === 'Expired';
      const entry: ChangeHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: displayDate,
        summary,
      };
      return {
        ...o,
        adminStatus: nextStatus,
        verificationStatus: isVerified
          ? ('Verified' as VerificationStatus)
          : nextStatus === 'Verification pending'
            ? ('Verification pending' as VerificationStatus)
            : o.verificationStatus,
        availabilityStatus: isClosed
          ? ('Closed' as const)
          : o.deadlineIso
            ? ('Open' as const)
            : ('Check official site' as const),
        lastVerifiedDate: isVerified ? isoDate : o.lastVerifiedDate,
        changeHistory: [entry, ...(o.changeHistory || [])],
      };
    });

    try {
      const res = await onAdminUpdateOpportunity(
        opp.id,
        {
          adminStatus: nextStatus,
          deadlineIsoRaw: opp.deadlineIso || '',
          markVerifiedNow: nextStatus === 'Verified' || nextStatus === 'Published',
          changeNote: summary,
        },
        updated
      );
      setActionFeedback(res);
    } finally {
      setBusyId(null);
    }
  };

  const handleRecheck = async (opp: Opportunity) => {
    setBusyId(opp.id);
    setActionFeedback(null);
    const { isoDate, displayDate } = getTodayFormatted();
    const dl = computeDeadlineInfo(opp);
    let summary = `${displayDate} — Rechecked, deadline confirmed ${opp.deadlineDisplay}`;
    if (dl.isClosed) {
      summary = `${displayDate} — Rechecked, confirmed Closed / Historical (${opp.deadlineDisplay})`;
    } else if (dl.isUnconfirmed) {
      summary = `${displayDate} — Rechecked, deadline remains unconfirmed (${opp.deadlineDisplay})`;
    }

    const updated = opportunities.map((o) => {
      if (o.id !== opp.id) return o;
      const entry: ChangeHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: displayDate,
        summary,
      };
      return {
        ...o,
        lastVerifiedDate: isoDate,
        changeHistory: [entry, ...(o.changeHistory || [])],
      };
    });

    try {
      const res = await onAdminRecheckOpportunity(opp.id, summary, updated);
      setActionFeedback(res);
      if (res.ok) {
        setLastRecheckedId(opp.id);
      }
    } finally {
      setBusyId(null);
    }
  };

  const toggleChecklistItem = (id: string, key: keyof VerificationChecklist) => {
    const updated = opportunities.map((o) => {
      if (o.id !== id) return o;
      const current = o.verificationChecklist || DEFAULT_CHECKLIST;
      return {
        ...o,
        verificationChecklist: {
          ...current,
          [key]: !current[key],
        },
      };
    });
    onSaveOpportunities(updated);
  };

  const statusLabel = isLiveSupabase
    ? BACKEND_STATUS_MESSAGES.connected
    : BACKEND_STATUS_MESSAGES.demo;
  const dataSourceNote = isLiveSupabase
    ? `Data source: Supabase (${dataSource.orgCount} organisations, ${dataSource.oppCount} opportunities)`
    : 'Data source: local demo data';

  return (
    <div className="pt-6 sm:pt-8 pb-24 space-y-6">
      {/* Admin Sub-Navigation */}
      <nav aria-label="Admin sections" className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate('admin')}
          aria-current="page"
          className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#214C3A] text-white font-heading text-[13px] font-semibold"
        >
          Listings &amp; Verification
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin_sources')}
          className="min-h-[42px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#252B27] font-heading text-[13px] font-semibold"
        >
          Sources (Phase 6)
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admin_review')}
          className="min-h-[42px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#252B27] font-heading text-[13px] font-semibold"
        >
          Review Queue (Phase 7)
        </button>
      </nav>

      {/* Backend Connection & Write Mode Banners */}
      <div className="space-y-2.5">
        <div
          role="status"
          className={`rounded-[14px] border px-4 py-3 text-[13px] font-medium flex flex-wrap items-center justify-between gap-2 ${
            isLiveSupabase
              ? 'bg-[#E6EEE7] border-[#287A52]/25 text-[#214C3A]'
              : 'bg-white border-[#E6E5DD] text-[#252B27]'
          }`}
        >
          <span>{statusLabel}</span>
          <span className="text-[12px] font-heading font-semibold tabular-nums">
            {dataSourceNote}
          </span>
        </div>

        <div
          role="status"
          className={`rounded-[14px] border px-4 py-3 text-[13px] font-medium ${
            isLiveAdmin
              ? 'bg-[#E6EEE7] border-[#287A52]/25 text-[#214C3A]'
              : 'bg-[#F6E9E2]/70 border-[#D47A58]/40 text-[#252B27]'
          }`}
        >
          {isLiveAdmin ? (
            <span>
              <strong>Live Supabase Admin mode</strong> (<code>profiles.role = &apos;admin&apos;</code>) — edits to deadlines, statuses, and verification refresh directly from Supabase.
            </span>
          ) : (
            <span>
              <strong>Demo/local mode</strong> — changes are not saved to the live database; sign in as an admin (<code>profiles.role=admin</code>) to write to Supabase.
              {isSupabaseSignedIn && (
                <> Signed-in account role: <strong>{userRole}</strong> (database admin writes will be rejected).</>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Real Action Result Feedback */}
      {actionFeedback && (
        <div
          role={actionFeedback.ok ? 'status' : 'alert'}
          className={`rounded-[14px] border px-4 py-3 text-[13px] font-medium flex items-start justify-between gap-3 ${
            actionFeedback.ok
              ? 'bg-[#E6EEE7] border-[#287A52]/30 text-[#214C3A]'
              : 'bg-[#F6E9E2] border-[#C44D4D]/40 text-[#8B2626]'
          }`}
        >
          <div className="flex items-start gap-2">
            {actionFeedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#287A52]" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C44D4D]" />
            )}
            <span>{actionFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Dismiss message"
            className="p-0.5 rounded hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-[#F6E9E2] border border-[#E6E5DD] rounded-[18px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[13px] font-heading font-bold text-[#9E4E30]">
            Admin Verification Workspace
          </p>
          <h1 className="mt-1 font-heading text-[26px] sm:text-[32px] font-extrabold text-[#252B27]">
            Opportunity verification &amp; publishing
          </h1>
          <p className="mt-1 text-[14px] text-[#252B27]/80">
            {isLiveAdmin
              ? 'Edit deadlines and statuses directly in Supabase, recheck listings, and confirm saved database values.'
              : 'Create, edit, verify, publish, or close listings locally in Demo mode, or sign in as a Supabase admin to save to the database.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>New listing</span>
          </button>
          <button
            type="button"
            onClick={() => onResetOpportunities()}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isLiveSupabase ? 'Refresh from backend' : 'Reset defaults'}</span>
          </button>
        </div>
      </div>

      {/* Create / Edit Form */}
      {showCreateForm && (
        <form
          onSubmit={handleFormSubmit}
          className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#E6E5DD] pb-4">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              {editingId ? 'Edit opportunity' : 'Create new opportunity'}
            </h2>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-[14px] font-heading font-semibold text-[#737B74] hover:text-[#252B27] min-h-[36px]"
            >
              Cancel
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-[12px] border border-[#C44D4D]/40 bg-[#F6E9E2] px-4 py-3 text-[13px] font-medium text-[#8B2626] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#C44D4D]" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="adm-title" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Title *
              </label>
              <input
                id="adm-title"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-org" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Organisation *
              </label>
              <input
                id="adm-org"
                required
                value={formOrg}
                onChange={(e) => setFormOrg(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-cat" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Category
              </label>
              <select
                id="adm-cat"
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as OpportunityCategory)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adm-status" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Workflow Status
              </label>
              <select
                id="adm-status"
                value={formAdminStatus}
                onChange={(e) => setFormAdminStatus(e.target.value as AdminStatus)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white"
              >
                {ADMIN_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adm-country" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Country
              </label>
              <input
                id="adm-country"
                value={formCountry}
                onChange={(e) => setFormCountry(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-location" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Location
              </label>
              <input
                id="adm-location"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-arrangement" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Arrangement
              </label>
              <select
                id="adm-arrangement"
                value={formArrangement}
                onChange={(e) => setFormArrangement(e.target.value as Arrangement)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white"
              >
                {ARRANGEMENTS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="adm-level" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Level
              </label>
              <input
                id="adm-level"
                value={formLevel}
                onChange={(e) => setFormLevel(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-funding" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Funding coverage
              </label>
              <input
                id="adm-funding"
                value={formFunding}
                onChange={(e) => setFormFunding(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-eligibility" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Eligibility summary
              </label>
              <input
                id="adm-eligibility"
                value={formEligibility}
                onChange={(e) => setFormEligibility(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-url" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Official URL
              </label>
              <input
                id="adm-url"
                value={formOfficialUrl}
                onChange={(e) => setFormOfficialUrl(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div>
              <label htmlFor="adm-dl-display" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Deadline display text
              </label>
              <input
                id="adm-dl-display"
                value={formDeadlineDisplay}
                onChange={(e) => setFormDeadlineDisplay(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <label htmlFor="adm-dl-iso" className="block text-[13px] font-medium text-[#252B27]">
                  Deadline ISO date (optional, e.g. 2026-12-28 or 2026-12-28T23:59:00Z)
                </label>
                {formDeadlineIso.trim() !== '' && (
                  <button
                    type="button"
                    onClick={handleClearDeadlineInput}
                    className="text-[12px] font-heading font-semibold text-[#9E4E30] hover:underline"
                  >
                    Clear deadline (set NULL)
                  </button>
                )}
              </div>
              <input
                id="adm-dl-iso"
                value={formDeadlineIso}
                onChange={(e) => {
                  setFormDeadlineIso(e.target.value);
                  if (e.target.value.trim() !== '') {
                    setConfirmClearDeadline(false);
                  }
                }}
                placeholder="Leave blank if unconfirmed (NULL)"
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />

              {isClearingExistingDeadline && (
                <div className="mt-2.5 rounded-[12px] border border-[#D47A58]/50 bg-[#F6E9E2] p-3.5 space-y-2">
                  <p className="text-[13px] font-medium text-[#252B27]">
                    This opportunity currently has a saved deadline (<strong>{originalDeadlineDisplay}</strong>). Clearing it sets <code>deadline = NULL</code> in Supabase.
                  </p>
                  <label className="flex items-center gap-2.5 text-[13px] font-semibold text-[#252B27] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmClearDeadline}
                      onChange={(e) => setConfirmClearDeadline(e.target.checked)}
                      className="w-4 h-4 accent-[#214C3A]"
                    />
                    <span>I confirm clearing this deadline to NULL (unconfirmed)</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="adm-desc" className="block text-[13px] font-medium text-[#252B27] mb-1">
              Description
            </label>
            <textarea
              id="adm-desc"
              rows={3}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
            />
          </div>

          {/* Verification Checklist */}
          <fieldset className="bg-[#F7F5EF] border border-[#E6E5DD] rounded-[14px] p-4 space-y-2.5">
            <legend className="font-heading text-[14px] font-bold text-[#252B27] px-1">
              Verification checklist
            </legend>
            {(
              [
                ['officialUrlChecked', 'Official URL verified directly on host domain'],
                ['deadlineConfirmed', 'Confirmed deadline date & timezone checked'],
                ['fundingVerified', 'Exact funding coverage confirmed'],
                ['eligibilityConfirmed', 'Ethiopian / regional eligibility confirmed'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 text-[14px] text-[#252B27] min-h-[36px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formChecklist[key]}
                  onChange={() =>
                    setFormChecklist((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className="w-4 h-4 accent-[#214C3A]"
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] font-heading text-[14px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] disabled:opacity-60 text-white font-heading text-[14px] font-semibold"
            >
              {isSubmitting
                ? 'Saving...'
                : editingId
                  ? isLiveAdmin
                    ? 'Save to Supabase'
                    : 'Save changes'
                  : isLiveAdmin
                    ? 'Create in Supabase'
                    : 'Create listing'}
            </button>
          </div>
        </form>
      )}

      {/* Listings Table / Cards */}
      <section className="space-y-4">
        <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
          All managed listings ({opportunities.length})
        </h2>

        <div className="space-y-4">
          {opportunities.map((opp) => {
            const checklist = opp.verificationChecklist || DEFAULT_CHECKLIST;
            const checkCount = Object.values(checklist).filter(Boolean).length;
            const isBusy = busyId === opp.id;

            return (
              <article
                key={opp.id}
                className="bg-white border border-[#E6E5DD] rounded-[14px] p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#737B74]">
                      <span className="font-semibold text-[#214C3A]">{opp.adminStatus}</span>
                      <span aria-hidden="true">·</span>
                      <span>{opp.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{opp.verificationStatus}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{checkCount}/4 checks complete</span>
                    </div>
                    <h3 className="mt-1 font-heading text-[17px] font-bold text-[#252B27]">
                      {opp.title}
                    </h3>
                    <p className="text-[13px] text-[#737B74]">
                      {opp.org} · Deadline: {opp.deadlineDisplay} · Last verified:{' '}
                      <span className="font-medium text-[#252B27] tabular-nums">
                        {opp.lastVerifiedDate}
                      </span>
                    </p>
                    {lastRecheckedId === opp.id && (
                      <p className="mt-1 text-[12px] font-medium text-[#287A52]">
                        Rechecked today — last verified date and Change history updated.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Change status for ${opp.title}`}
                      value={opp.adminStatus}
                      disabled={isBusy}
                      onChange={(e) => quickSetStatus(opp, e.target.value as AdminStatus)}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] text-[13px] font-medium text-[#252B27]"
                    >
                      {ADMIN_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleRecheck(opp)}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#214C3A] font-heading text-[13px] font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Recheck</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => quickSetStatus(opp, 'Published')}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] font-heading text-[13px] font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verify &amp; Publish</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => quickSetStatus(opp, 'Closed')}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] text-[#C44D4D] font-heading text-[13px] font-semibold disabled:opacity-60"
                    >
                      Close
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditForm(opp)}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                {/* Inline Verification Checklist */}
                <div className="pt-3 border-t border-[#E6E5DD] space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[13px]">
                    {(
                      [
                        ['officialUrlChecked', 'Official URL'],
                        ['deadlineConfirmed', 'Deadline confirmed'],
                        ['fundingVerified', 'Funding verified'],
                        ['eligibilityConfirmed', 'Eligibility verified'],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex items-center gap-2 p-2 rounded-[10px] bg-[#F7F5EF] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checklist[key]}
                          onChange={() => toggleChecklistItem(opp.id, key)}
                          className="w-4 h-4 accent-[#214C3A]"
                        />
                        <span className="text-[#252B27]">{label}</span>
                      </label>
                    ))}
                  </div>
                  {isLiveAdmin && (
                    <p className="text-[11px] text-[#737B74]">
                      Checklist ticks are scratch notes on this device; use Edit, Recheck, Verify &amp; Publish, or Close to save to Supabase.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Flagged Reports */}
      <section className="bg-white border border-[#E6E5DD] rounded-[14px] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[#D47A58]" />
          <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
            Submitted inaccuracy reports ({reports.length})
          </h2>
        </div>

        {reports.length > 0 ? (
          <ul className="divide-y divide-[#E6E5DD]">
            {reports.map((rep) => (
              <li key={rep.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-heading text-[14px] font-bold text-[#252B27]">
                    {rep.opportunityTitle} — {rep.reason}
                  </p>
                  <p className="text-[13px] text-[#737B74] mt-0.5">{rep.details}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onClearReport(rep.id)}
                  className="min-h-[38px] px-3 rounded-[10px] border border-[#E6E5DD] text-[13px] font-heading font-semibold text-[#214C3A] self-start sm:self-center"
                >
                  Mark resolved
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-[#737B74]">No pending reports submitted in this browser.</p>
        )}
      </section>
    </div>
  );
}
