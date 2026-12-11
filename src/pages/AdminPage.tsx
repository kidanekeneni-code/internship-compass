import React, { useState } from 'react';
import { Plus, RotateCcw, CheckCircle2, Edit3, ShieldAlert, RefreshCw } from 'lucide-react';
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
  VerificationChecklist,
  VerificationStatus,
} from '../types';
import { computeDeadlineInfo } from '../data/opportunities';
import { BACKEND_STATUS_MESSAGES, getBackendStatus } from '../lib/backendStatus';

interface AdminPageProps {
  opportunities: Opportunity[];
  reports: IssueReport[];
  dataSource?: DataSourceInfo;
  onSaveOpportunities: (next: Opportunity[]) => void;
  onResetOpportunities: () => void;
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
  onSaveOpportunities,
  onResetOpportunities,
  onClearReport,
  onNavigate,
}: AdminPageProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [lastRecheckedId, setLastRecheckedId] = useState<string | null>(null);

  // Create/Edit form state
  const [formTitle, setFormTitle] = useState('');
  const [formOrg, setFormOrg] = useState('');
  const [formCategory, setFormCategory] = useState<OpportunityCategory>('Scholarships');
  const [formCountry, setFormCountry] = useState('Ethiopia');
  const [formLocation, setFormLocation] = useState('Addis Ababa, Ethiopia');
  const [formArrangement, setFormArrangement] = useState<Arrangement>('On-site');
  const [formLevel, setFormLevel] = useState("Master's");
  const [formFunding, setFormFunding] = useState('Check official site');
  const [formDeadlineDisplay, setFormDeadlineDisplay] = useState('Check official site');
  const [formDeadlineIso, setFormDeadlineIso] = useState('');
  const [formOfficialUrl, setFormOfficialUrl] = useState('https://');
  const [formDescription, setFormDescription] = useState('');
  const [formAdminStatus, setFormAdminStatus] = useState<AdminStatus>('Draft');
  const [formChecklist, setFormChecklist] = useState<VerificationChecklist>(DEFAULT_CHECKLIST);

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
    setFormDeadlineDisplay('Check official site');
    setFormDeadlineIso('');
    setFormOfficialUrl('https://');
    setFormDescription('');
    setFormAdminStatus('Draft');
    setFormChecklist(DEFAULT_CHECKLIST);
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
    setFormDeadlineDisplay(opp.deadlineDisplay);
    setFormDeadlineIso(opp.deadlineIso || '');
    setFormOfficialUrl(opp.officialUrl);
    setFormDescription(opp.description);
    setFormAdminStatus(opp.adminStatus);
    setFormChecklist(opp.verificationChecklist || DEFAULT_CHECKLIST);
    setShowCreateForm(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formOrg.trim()) return;

    const allChecked =
      formChecklist.officialUrlChecked &&
      formChecklist.deadlineConfirmed &&
      formChecklist.fundingVerified &&
      formChecklist.eligibilityConfirmed;

    const verificationStatus: VerificationStatus =
      allChecked || formAdminStatus === 'Verified' || formAdminStatus === 'Published'
        ? 'Verified'
        : 'Verification pending';

    const availabilityStatus: AvailabilityStatus =
      formAdminStatus === 'Closed' || formAdminStatus === 'Expired'
        ? 'Closed'
        : formDeadlineIso
          ? 'Open'
          : 'Check official site';

    const { isoDate, displayDate } = getTodayFormatted();
    const nextDeadlineDisplay = formDeadlineDisplay.trim() || 'Check official site';
    const nextDeadlineIso = formDeadlineIso.trim() || null;

    if (editingId) {
      const updated = opportunities.map((o) => {
        if (o.id !== editingId) return o;
        const existingHistory = o.changeHistory || [];
        const newEntries: ChangeHistoryEntry[] = [];

        if (nextDeadlineDisplay !== o.deadlineDisplay || nextDeadlineIso !== o.deadlineIso) {
          newEntries.push({
            id: `hist-${Date.now()}-dl`,
            date: displayDate,
            summary: `${displayDate} — Deadline changed from ${o.deadlineDisplay} to ${nextDeadlineDisplay}`,
          });
        }

        if (formAdminStatus !== o.adminStatus) {
          newEntries.push({
            id: `hist-${Date.now()}-st`,
            date: displayDate,
            summary: `${displayDate} — Status changed from ${o.adminStatus} to ${formAdminStatus}`,
          });
        }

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
          deadlineDisplay: nextDeadlineDisplay,
          deadlineIso: nextDeadlineIso,
          officialUrl: formOfficialUrl.trim() || 'https://',
          sourceUrl: formOfficialUrl.trim() || 'https://',
          description: formDescription.trim() || 'Check official site for full description.',
          adminStatus: formAdminStatus,
          verificationStatus,
          availabilityStatus,
          lastVerifiedDate:
            verificationStatus === 'Verified' ? isoDate : 'Check official site',
          verificationChecklist: formChecklist,
          changeHistory: [...newEntries, ...existingHistory],
        };
      });
      onSaveOpportunities(updated);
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
        eligibleNationalities: 'Check official site',
        fields: ['Engineering'],
        level: formLevel.trim() || "Master's",
        studyLevels: ["Master's"],
        skills: ['Research'],
        funding: formFunding.trim() || 'Check official site',
        fundingType:
          formFunding.toLowerCase().includes('fully funded') ? 'Fully funded' : 'Check official site',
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
        eligibilitySummary: ['Verify full eligibility criteria directly on the official host page.'],
        requiredDocuments: ['Check official site'],
        applicationSteps: ['Visit the official website to review requirements and submit directly.'],
        verificationChecklist: formChecklist,
        changeHistory: [
          {
            id: `hist-${Date.now()}-create`,
            date: displayDate,
            summary: `${displayDate} — Created in Admin (${formAdminStatus}, deadline: ${nextDeadlineDisplay})`,
          },
        ],
      };
      onSaveOpportunities([newOpp, ...opportunities]);
    }

    setShowCreateForm(false);
    setEditingId(null);
  };

  const quickSetStatus = (id: string, nextStatus: AdminStatus) => {
    const { isoDate, displayDate } = getTodayFormatted();
    const updated = opportunities.map((o) => {
      if (o.id !== id) return o;
      const isVerified = nextStatus === 'Verified' || nextStatus === 'Published';
      const isClosed = nextStatus === 'Closed' || nextStatus === 'Expired';
      const entry: ChangeHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: displayDate,
        summary: `${displayDate} — Admin status updated from ${o.adminStatus} to ${nextStatus}`,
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
    onSaveOpportunities(updated);
  };

  const handleRecheck = (id: string) => {
    const { isoDate, displayDate } = getTodayFormatted();
    const updated = opportunities.map((o) => {
      if (o.id !== id) return o;
      const dl = computeDeadlineInfo(o);
      let summary = `${displayDate} — Rechecked, deadline confirmed ${o.deadlineDisplay}`;
      if (dl.isClosed) {
        summary = `${displayDate} — Rechecked, confirmed Closed / Historical (${o.deadlineDisplay})`;
      } else if (dl.isUnconfirmed) {
        summary = `${displayDate} — Rechecked, deadline remains unconfirmed (${o.deadlineDisplay})`;
      }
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
    onSaveOpportunities(updated);
    setLastRecheckedId(id);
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

  return (
    <div className="pt-6 sm:pt-8 pb-24 space-y-8">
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
      {/* Backend Status Banner */}
      {(() => {
        const backendStatus = getBackendStatus();
        const isLiveSupabase = backendStatus.connected && dataSource?.source === 'supabase';
        const statusLabel = isLiveSupabase
          ? BACKEND_STATUS_MESSAGES.connected
          : BACKEND_STATUS_MESSAGES.demo;
        const dataSourceNote = isLiveSupabase
          ? `Data source: Supabase (${dataSource.orgCount} organisations, ${dataSource.oppCount} opportunities)`
          : 'Data source: local demo data';

        return (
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
        );
      })()}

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
            Create, edit, verify, publish, or close listings locally. Changes reflect immediately
            across Explore and Home.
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
            onClick={onResetOpportunities}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset defaults</span>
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

            <div>
              <label htmlFor="adm-dl-iso" className="block text-[13px] font-medium text-[#252B27] mb-1">
                Deadline ISO date (optional, e.g. 2026-12-28T23:59:00Z)
              </label>
              <input
                id="adm-dl-iso"
                value={formDeadlineIso}
                onChange={(e) => setFormDeadlineIso(e.target.value)}
                placeholder="Leave blank if unconfirmed"
                className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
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
              className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] text-white font-heading text-[14px] font-semibold"
            >
              {editingId ? 'Save changes' : 'Create listing'}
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
                      onChange={(e) => quickSetStatus(opp.id, e.target.value as AdminStatus)}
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
                      onClick={() => handleRecheck(opp.id)}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#E6EEE7] text-[#214C3A] font-heading text-[13px] font-semibold inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Recheck</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => quickSetStatus(opp.id, 'Published')}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] font-heading text-[13px] font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verify &amp; Publish</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => quickSetStatus(opp.id, 'Closed')}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] text-[#C44D4D] font-heading text-[13px] font-semibold"
                    >
                      Close
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditForm(opp)}
                      className="min-h-[40px] px-3 py-1.5 rounded-[10px] border border-[#E6E5DD] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>

                {/* Inline Verification Checklist */}
                <div className="pt-3 border-t border-[#E6E5DD] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[13px]">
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
