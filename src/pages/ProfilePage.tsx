import React, { useEffect, useState } from 'react';
import { CheckCircle2, ArrowRight, ArrowLeft, Trash2 } from 'lucide-react';
import { OrganisationToFollow, PageRoute, StudentProfile } from '../types';
import { CAREER_FIELDS, ORGANISATIONS_TO_FOLLOW } from '../data/opportunities';
import { calculateProfileCompletion, DEFAULT_PROFILE } from '../utils/storage';

interface ProfilePageProps {
  profile: StudentProfile;
  organisations?: OrganisationToFollow[];
  onSaveProfile: (next: StudentProfile) => void;
  onClearProfile: () => void;
  onNavigate: (page: PageRoute) => void;
}

const ETHIOPIAN_UNIVERSITIES = [
  'Addis Ababa University',
  'Jimma University',
  'Mekelle University',
  'University of Gondar',
  "St Mary's University",
  'Bahir Dar University',
  'Hawassa University',
  'Adama Science and Technology University (ASTU)',
  'Addis Ababa Science and Technology University (AASTU)',
  'Haramaya University',
  'Arba Minch University',
  'Other University / Graduate',
];

const SUGGESTED_SKILLS = [
  'Python',
  'JavaScript / TypeScript',
  'Data Analysis',
  'Research',
  'Policy Analysis',
  'Civil & Water Engineering',
  'Cloud Architecture',
  'Cybersecurity',
  'Financial Modelling',
  'Leadership',
];

const SUGGESTED_TECH = [
  'React',
  'Node.js',
  'SQL / PostgreSQL',
  'Docker',
  'Linux',
  'Git',
  'TensorFlow / PyTorch',
  'Excel / Financial Tools',
];

const PREFERRED_COUNTRIES = [
  'Ethiopia',
  'Kenya',
  'France',
  'United Kingdom',
  'Germany',
  'Canada',
  'USA',
  'Remote / Any',
];

const ORG_TYPES = ['Startup', 'Large company', 'NGO', 'Government'];

const STEPS = [
  { id: 0, title: 'Academic background' },
  { id: 1, title: 'Interests & skills' },
  { id: 2, title: 'Internship preferences' },
  { id: 3, title: 'Scholarship preferences' },
];

export function ProfilePage({
  profile,
  organisations = ORGANISATIONS_TO_FOLLOW,
  onSaveProfile,
  onClearProfile,
  onNavigate,
}: ProfilePageProps) {
  const [draft, setDraft] = useState<StudentProfile>({
    ...profile,
    nationality: profile.nationality || 'Ethiopian',
  });
  const [step, setStep] = useState(0);
  const [customSkill, setCustomSkill] = useState('');
  const [customTech, setCustomTech] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  useEffect(() => {
    setDraft({
      ...profile,
      nationality: profile.nationality || 'Ethiopian',
    });
  }, [profile]);

  const completion = calculateProfileCompletion(draft);

  const persist = (updated: StudentProfile) => {
    const withFlag: StudentProfile = { ...updated, hasSavedProfile: true };
    setDraft(withFlag);
    onSaveProfile(withFlag);
    setClearedNotice(false);
  };

  const toggleArrayValue = (key: keyof StudentProfile, value: string) => {
    const current = (draft[key] as string[]) || [];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    const updated = { ...draft, [key]: next };
    if (draft.hasSavedProfile) {
      persist(updated);
    } else {
      setDraft(updated);
      setClearedNotice(false);
    }
  };

  const updateField = <K extends keyof StudentProfile>(key: K, value: StudentProfile[K]) => {
    const updated = { ...draft, [key]: value };
    if (draft.hasSavedProfile) {
      persist(updated);
    } else {
      setDraft(updated);
      setClearedNotice(false);
    }
  };

  const addSkill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customSkill.trim();
    if (!cleaned) return;
    if (!draft.skills.includes(cleaned)) {
      updateField('skills', [...draft.skills, cleaned]);
    }
    setCustomSkill('');
  };

  const addTech = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTech.trim();
    if (!cleaned) return;
    if (!draft.preferredTechnologies.includes(cleaned)) {
      updateField('preferredTechnologies', [...draft.preferredTechnologies, cleaned]);
    }
    setCustomTech('');
  };

  const handleSaveContinue = () => {
    persist(draft);
    setStep((prev) => prev + 1);
  };

  const handleSaveFinish = () => {
    persist(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3500);
  };

  const handleConfirmClearProfile = () => {
    onClearProfile();
    setDraft(DEFAULT_PROFILE);
    setConfirmingClear(false);
    setSavedNotice(false);
    setClearedNotice(true);
    setStep(0);
  };

  return (
    <div className="pt-6 sm:pt-8 pb-24 max-w-[820px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-[28px] sm:text-[32px] font-extrabold text-[#252B27]">
            Your student profile &amp; preferences
          </h1>
          <p className="mt-1 text-[15px] text-[#737B74]">
            Saved locally in your browser and editable any time. Skip any step and keep browsing
            freely.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
          {(draft.hasSavedProfile || profile.hasSavedProfile) && !confirmingClear && (
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F6E9E2] text-[#C44D4D] font-heading text-[14px] font-semibold whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear profile</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold whitespace-nowrap"
          >
            Skip &amp; browse opportunities
          </button>
        </div>
      </div>

      {confirmingClear && (
        <div
          role="alertdialog"
          aria-labelledby="clear-profile-title"
          className="bg-[#F6E9E2] border border-[#C44D4D]/35 rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 id="clear-profile-title" className="font-heading text-[16px] font-bold text-[#252B27]">
              Clear your saved profile?
            </h2>
            <p className="mt-1 text-[14px] text-[#252B27]/85">
              This removes your saved preferences from this browser and hides match percentages until
              you save a profile again.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[#252B27] font-heading text-[14px] font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmClearProfile}
              className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#C44D4D] hover:bg-[#a93c3c] text-white font-heading text-[14px] font-semibold"
            >
              Confirm clear
            </button>
          </div>
        </div>
      )}

      {clearedNotice && (
        <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-4 text-[14px] text-[#252B27] flex flex-wrap items-center justify-between gap-3">
          <span>
            Profile cleared. Match percentages are hidden and listings now show &ldquo;Create your
            profile to get matches&rdquo;.
          </span>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="font-heading font-semibold text-[#214C3A] underline"
          >
            Browse opportunities
          </button>
        </div>
      )}

      {/* Completion bar + step tabs */}
      <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-5">
        <div className="flex items-center justify-between text-[14px] font-heading font-bold">
          <span className="text-[#252B27]">Profile completion</span>
          <span className="text-[#214C3A] tabular-nums">{completion}%</span>
        </div>
        <div className="mt-2.5 h-2 w-full rounded-full bg-[#F7F5EF] overflow-hidden border border-[#E6E5DD]">
          <div className="h-full bg-[#214C3A] transition-all" style={{ width: `${completion}%` }} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-[10px] font-heading text-[13px] font-semibold transition-colors ${
                step === s.id
                  ? 'bg-[#214C3A] text-white'
                  : 'bg-[#F7F5EF] text-[#252B27] hover:bg-[#E6EEE7]'
              }`}
            >
              {s.id + 1}. {s.title}
            </button>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 space-y-6">
        {/* Step 1: Academic Background */}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              1. Academic background
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Full name (optional)
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={draft.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="e.g. Selamawit Tadesse"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="prof-uni" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  University
                </label>
                <select
                  id="prof-uni"
                  value={draft.university}
                  onChange={(e) => updateField('university', e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select university...</option>
                  {ETHIOPIAN_UNIVERSITIES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prof-dept" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Department
                </label>
                <input
                  id="prof-dept"
                  type="text"
                  value={draft.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  placeholder="e.g. Computer Science, Civil Engineering"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="prof-year" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Academic year
                </label>
                <select
                  id="prof-year"
                  value={draft.academicYear}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select academic year...</option>
                  <option value="Year 1">Year 1</option>
                  <option value="Year 2">Year 2</option>
                  <option value="Year 3">Year 3</option>
                  <option value="Year 4">Year 4</option>
                  <option value="Year 5">Year 5</option>
                  <option value="Graduated">Graduated</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-level" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Study level
                </label>
                <select
                  id="prof-level"
                  value={draft.currentLevel}
                  onChange={(e) => updateField('currentLevel', e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select study level...</option>
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Recent Bachelor's Graduate">Recent Bachelor's Graduate</option>
                  <option value="Master's Student">Master's Student</option>
                  <option value="Master's Graduate">Master's Graduate</option>
                  <option value="PhD Candidate">PhD Candidate</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-spec" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Specialisation
                </label>
                <input
                  id="prof-spec"
                  type="text"
                  value={draft.specialisation}
                  onChange={(e) => updateField('specialisation', e.target.value)}
                  placeholder="e.g. Water Resources, AI Systems, Public Health"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-field" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                Primary academic field of study
              </label>
              <input
                id="prof-field"
                type="text"
                value={draft.fieldOfStudy}
                onChange={(e) => updateField('fieldOfStudy', e.target.value)}
                placeholder="e.g. Software Engineering, Environmental Health, Soil and Water Engineering"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
              />
            </div>
          </div>
        )}

        {/* Step 2: Career Interests & Skills */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
                2. Career interests &amp; skills you have
              </h2>
              <p className="mt-1 text-[14px] text-[#737B74]">
                Used directly in the matching engine (20% career interests, 15% skills).
              </p>
            </div>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">Career interests</p>
              <div className="flex flex-wrap gap-2">
                {[
                  ...CAREER_FIELDS.map((c) => c.title),
                  'Public Policy',
                  'Environmental Health',
                  'Agriculture',
                ].map((field) => {
                  const selected = draft.interests.includes(field);
                  return (
                    <button
                      key={field}
                      type="button"
                      onClick={() => toggleArrayValue('interests', field)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-[10px] border font-heading text-[13px] font-semibold transition-colors ${
                        selected
                          ? 'bg-[#214C3A] border-[#214C3A] text-white'
                          : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27] hover:bg-[#E6EEE7]'
                      }`}
                    >
                      {field}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E6E5DD] space-y-3">
              <p className="text-[14px] font-medium text-[#252B27]">Skills you have</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_SKILLS.map((skill) => {
                  const selected = draft.skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleArrayValue('skills', skill)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-[10px] border text-[13px] font-medium ${
                        selected
                          ? 'bg-[#214C3A] border-[#214C3A] text-white'
                          : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={addSkill} className="flex gap-2">
                <input
                  type="text"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  placeholder="Add another skill (e.g. Hydrology, GIS, SQL)..."
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] font-heading text-[14px] font-semibold"
                >
                  Add
                </button>
              </form>

              {draft.skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {draft.skills.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleArrayValue('skills', skill)}
                      className="min-h-[36px] px-3 py-1 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] text-[13px] font-medium"
                    >
                      {skill} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Full Internship Preferences */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              3. Internship preferences
            </h2>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">Preferred countries</p>
              <div className="flex flex-wrap gap-2">
                {PREFERRED_COUNTRIES.map((country) => {
                  const selected = draft.preferredCountries.includes(country);
                  return (
                    <button
                      key={country}
                      type="button"
                      onClick={() => toggleArrayValue('preferredCountries', country)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-[10px] border text-[13px] font-medium ${
                        selected
                          ? 'bg-[#214C3A] border-[#214C3A] text-white'
                          : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {country}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="int-arr" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Remote / Hybrid / On-site
                </label>
                <select
                  id="int-arr"
                  value={draft.internshipArrangement}
                  onChange={(e) => updateField('internshipArrangement', e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Any arrangement</option>
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>

              <div>
                <label htmlFor="int-paid" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Paid / Unpaid / Either
                </label>
                <select
                  id="int-paid"
                  value={draft.paidPreference}
                  onChange={(e) =>
                    updateField('paidPreference', e.target.value as StudentProfile['paidPreference'])
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select preference...</option>
                  <option value="paid">Paid only</option>
                  <option value="unpaid">Unpaid acceptable</option>
                  <option value="either">Either paid or unpaid</option>
                </select>
              </div>

              <div>
                <label htmlFor="int-dur" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Preferred duration
                </label>
                <select
                  id="int-dur"
                  value={draft.internshipDuration}
                  onChange={(e) => updateField('internshipDuration', e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Any duration</option>
                  <option value="1-3 months">1–3 months (summer / semester break)</option>
                  <option value="3-6 months">3–6 months</option>
                  <option value="6-12 months">6–12 months (graduate trainee)</option>
                </select>
              </div>

              <div>
                <label htmlFor="int-commit" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Full-time / Part-time
                </label>
                <select
                  id="int-commit"
                  value={draft.commitmentType}
                  onChange={(e) =>
                    updateField('commitmentType', e.target.value as StudentProfile['commitmentType'])
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select commitment...</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time (during semester)</option>
                  <option value="either">Either full-time or part-time</option>
                </select>
              </div>

              <div>
                <label htmlFor="int-tier" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Experience level
                </label>
                <select
                  id="int-tier"
                  value={draft.experienceTier}
                  onChange={(e) =>
                    updateField('experienceTier', e.target.value as StudentProfile['experienceTier'])
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select level...</option>
                  <option value="beginner-friendly">Beginner-friendly</option>
                  <option value="advanced">Advanced / Experienced</option>
                  <option value="either">Either</option>
                </select>
              </div>
            </div>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">Organisation type</p>
              <div className="flex flex-wrap gap-2">
                {ORG_TYPES.map((t) => {
                  const selected = draft.organisationTypes.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleArrayValue('organisationTypes', t)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-[10px] border text-[13px] font-medium ${
                        selected
                          ? 'bg-[#214C3A] border-[#214C3A] text-white'
                          : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-[14px] font-medium text-[#252B27]">Preferred technologies</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_TECH.map((tech) => {
                  const selected = draft.preferredTechnologies.includes(tech);
                  return (
                    <button
                      key={tech}
                      type="button"
                      onClick={() => toggleArrayValue('preferredTechnologies', tech)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-[10px] border text-[13px] font-medium ${
                        selected
                          ? 'bg-[#E6EEE7] border-[#214C3A] text-[#214C3A]'
                          : 'bg-white border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {tech}
                    </button>
                  );
                })}
              </div>
              <form onSubmit={addTech} className="flex gap-2">
                <input
                  type="text"
                  value={customTech}
                  onChange={(e) => setCustomTech(e.target.value)}
                  placeholder="Add technology or tool (e.g. Kubernetes, AutoCAD)..."
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-[10px] bg-[#E6EEE7] text-[#214C3A] font-heading text-[14px] font-semibold"
                >
                  Add
                </button>
              </form>
            </div>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">
                Ethiopian organisations you are watching
              </p>
              <div className="flex flex-wrap gap-2">
                {organisations.map((org) => {
                  const selected = draft.targetOrganisations.includes(org.name);
                  return (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => toggleArrayValue('targetOrganisations', org.name)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-[10px] border text-[13px] font-medium ${
                        selected
                          ? 'bg-[#E6EEE7] border-[#214C3A] text-[#214C3A]'
                          : 'bg-white border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {org.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Full Scholarship Preferences */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              4. Scholarship preferences
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sch-nat" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Nationality (default Ethiopian)
                </label>
                <select
                  id="sch-nat"
                  value={draft.nationality}
                  onChange={(e) => updateField('nationality', e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="Ethiopian">Ethiopian</option>
                  <option value="Sub-Saharan African (Other)">Sub-Saharan African (Other)</option>
                  <option value="Other (Non-African)">Other (Non-African)</option>
                </select>
              </div>

              <div>
                <label htmlFor="sch-field" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Academic field for scholarship
                </label>
                <input
                  id="sch-field"
                  type="text"
                  value={draft.scholarshipField}
                  onChange={(e) => updateField('scholarshipField', e.target.value)}
                  placeholder="e.g. Public Policy, Soil & Water Engineering"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="sch-spec" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Scholarship specialisation
                </label>
                <input
                  id="sch-spec"
                  type="text"
                  value={draft.scholarshipSpecialisation}
                  onChange={(e) => updateField('scholarshipSpecialisation', e.target.value)}
                  placeholder="e.g. Hydrology, Environmental Health"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="sch-funding" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Funding preference
                </label>
                <select
                  id="sch-funding"
                  value={draft.fundingPreference}
                  onChange={(e) =>
                    updateField(
                      'fundingPreference',
                      e.target.value as StudentProfile['fundingPreference']
                    )
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select funding preference...</option>
                  <option value="fully_funded">Fully funded</option>
                  <option value="partially_funded">Partially funded</option>
                  <option value="tuition_waiver">Tuition waiver</option>
                  <option value="any">Any funding</option>
                </select>
              </div>

              <div>
                <label htmlFor="sch-env" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Study environment
                </label>
                <select
                  id="sch-env"
                  value={draft.studyEnvironment}
                  onChange={(e) => updateField('studyEnvironment', e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Any environment</option>
                  <option value="On-campus research university">On-campus research university</option>
                  <option value="Applied / practical programme">Applied / practical programme</option>
                  <option value="Online or blended">Online or blended</option>
                </select>
              </div>

              <div>
                <label htmlFor="sch-gpa" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  GPA (if relevant, e.g. 3.65 / 4.0)
                </label>
                <input
                  id="sch-gpa"
                  type="text"
                  value={draft.gpa}
                  onChange={(e) => updateField('gpa', e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="sch-lang" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Language qualifications
                </label>
                <input
                  id="sch-lang"
                  type="text"
                  value={draft.languageQualifications}
                  onChange={(e) => updateField('languageQualifications', e.target.value)}
                  placeholder="e.g. English medium instruction, IELTS, French B2"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="sch-reloc" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Willingness to relocate
                </label>
                <select
                  id="sch-reloc"
                  value={draft.willingToRelocate}
                  onChange={(e) =>
                    updateField(
                      'willingToRelocate',
                      e.target.value as StudentProfile['willingToRelocate']
                    )
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select...</option>
                  <option value="yes">Yes, open to studying abroad</option>
                  <option value="no">Prefer studying inside Ethiopia</option>
                  <option value="depends">Depends on funding</option>
                </select>
              </div>

              <div>
                <label htmlFor="sch-dur" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Preferred duration
                </label>
                <select
                  id="sch-dur"
                  value={draft.scholarshipDuration}
                  onChange={(e) => updateField('scholarshipDuration', e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Any duration</option>
                  <option value="1 year">1 year</option>
                  <option value="2 years">2 years</option>
                  <option value="3-4+ years (PhD / Undergrad)">3–4+ years (PhD / Undergrad)</option>
                </select>
              </div>

              <div>
                <label htmlFor="sch-fee" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Application-fee preference
                </label>
                <select
                  id="sch-fee"
                  value={draft.applicationFeePreference}
                  onChange={(e) =>
                    updateField(
                      'applicationFeePreference',
                      e.target.value as StudentProfile['applicationFeePreference']
                    )
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Any</option>
                  <option value="no_fee_only">No application fee / waiver only</option>
                  <option value="any">Application fee acceptable</option>
                </select>
              </div>
            </div>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">Target study level</p>
              <div className="flex flex-wrap gap-2.5">
                {['Undergraduate', "Master's", 'PhD'].map((lvl) => {
                  const selected = draft.scholarshipLevels.includes(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => toggleArrayValue('scholarshipLevels', lvl)}
                      className={`min-h-[44px] px-4 py-2 rounded-[10px] border font-heading text-[14px] font-semibold ${
                        selected
                          ? 'bg-[#214C3A] border-[#214C3A] text-white'
                          : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">
                Preferred regions &amp; partner destinations
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  'Ethiopia',
                  'East Africa (Kenya)',
                  'Europe (France / UK)',
                  'Global / Partner Universities',
                ].map((region) => {
                  const selected = draft.preferredRegions.includes(region);
                  return (
                    <button
                      key={region}
                      type="button"
                      onClick={() => toggleArrayValue('preferredRegions', region)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-[10px] border text-[13px] font-medium ${
                        selected
                          ? 'bg-[#E6EEE7] border-[#214C3A] text-[#214C3A]'
                          : 'bg-white border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {region}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={draft.preferredDestinations}
                onChange={(e) => updateField('preferredDestinations', e.target.value)}
                placeholder="Specific target universities (e.g. Sciences Po, JKUAT, Edinburgh, AAU)..."
                aria-label="Specific preferred destinations or universities"
                className="mt-3 w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
              />
            </div>
          </div>
        )}

        {/* Step Navigation */}
        <div className="pt-5 border-t border-[#E6E5DD] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((prev) => prev - 1)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[#252B27] font-heading text-[14px] font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={handleSaveContinue}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
              >
                <span>Save &amp; Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveFinish}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Profile</span>
              </button>
            )}
          </div>
        </div>

        {savedNotice && (
          <div className="bg-[#E6EEE7] border border-[#214C3A]/20 rounded-[10px] p-3.5 text-[14px] text-[#214C3A] flex flex-wrap items-center justify-between gap-3">
            <span>
              Preferences saved locally. Your eligibility gates and match guides are now active.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="font-heading font-semibold underline"
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
