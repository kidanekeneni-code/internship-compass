import React, { useState } from 'react';
import { CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { PageRoute, StudentProfile } from '../types';
import { CAREER_FIELDS, ORGANISATIONS_TO_FOLLOW } from '../data/opportunities';
import { calculateProfileCompletion } from '../utils/storage';

interface ProfilePageProps {
  profile: StudentProfile;
  onSaveProfile: (next: StudentProfile) => void;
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

const STEPS = [
  { id: 0, title: 'Academic background' },
  { id: 1, title: 'Interests' },
  { id: 2, title: 'Internship preferences' },
  { id: 3, title: 'Scholarship preferences' },
  { id: 4, title: 'Skills' },
];

export function ProfilePage({ profile, onSaveProfile, onNavigate }: ProfilePageProps) {
  const [draft, setDraft] = useState<StudentProfile>(profile);
  const [step, setStep] = useState(0);
  const [customSkill, setCustomSkill] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const completion = calculateProfileCompletion(draft);

  const toggleArrayValue = (key: keyof StudentProfile, value: string) => {
    const current = draft[key] as string[];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    const updated = { ...draft, [key]: next };
    setDraft(updated);
    onSaveProfile(updated);
  };

  const updateField = <K extends keyof StudentProfile>(key: K, value: StudentProfile[K]) => {
    const updated = { ...draft, [key]: value };
    setDraft(updated);
    onSaveProfile(updated);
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

  const handleSaveFinish = () => {
    onSaveProfile(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="pt-6 sm:pt-8 pb-12 max-w-[760px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-[28px] sm:text-[32px] font-extrabold text-[#252B27]">
            Your student profile
          </h1>
          <p className="mt-1 text-[15px] text-[#737B74]">
            Optional and stored locally in your browser. Skip any step and keep browsing anytime.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[14px] font-semibold whitespace-nowrap self-start"
        >
          Skip &amp; browse opportunities
        </button>
      </div>

      {/* Completion bar */}
      <div className="bg-white border border-[#E6E5DD] rounded-[14px] p-5">
        <div className="flex items-center justify-between text-[14px] font-heading font-bold">
          <span className="text-[#252B27]">Profile completion</span>
          <span className="text-[#214C3A] tabular-nums">{completion}%</span>
        </div>
        <div className="mt-2.5 h-2 w-full rounded-full bg-[#F7F5EF] overflow-hidden border border-[#E6E5DD]">
          <div className="h-full bg-[#214C3A] transition-all" style={{ width: `${completion}%` }} />
        </div>

        {/* Step selector tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`min-h-[40px] px-3 py-1.5 rounded-[10px] font-heading text-[13px] font-semibold transition-colors ${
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
      <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 space-y-5">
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
                <label htmlFor="prof-level" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Current study level
                </label>
                <select
                  id="prof-level"
                  value={draft.currentLevel}
                  onChange={(e) => updateField('currentLevel', e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                >
                  <option value="">Select level...</option>
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Recent Bachelor's Graduate">Recent Bachelor's Graduate</option>
                  <option value="Master's Student">Master's Student</option>
                  <option value="Master's Graduate">Master's Graduate</option>
                </select>
              </div>

              <div>
                <label htmlFor="prof-grad" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Expected or actual graduation year
                </label>
                <input
                  id="prof-grad"
                  type="text"
                  value={draft.graduationYear}
                  onChange={(e) => updateField('graduationYear', e.target.value)}
                  placeholder="e.g. 2027"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-field" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                Field of study
              </label>
              <input
                id="prof-field"
                type="text"
                value={draft.fieldOfStudy}
                onChange={(e) => updateField('fieldOfStudy', e.target.value)}
                placeholder="e.g. Computer Science, Civil Engineering, Environmental Health"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-white text-[14px]"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              2. Fields of interest
            </h2>
            <p className="text-[14px] text-[#737B74]">
              Choose disciplines you want highlighted in your recommendations.
            </p>
            <div className="flex flex-wrap gap-2.5">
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
                    className={`min-h-[44px] px-4 py-2 rounded-[10px] border font-heading text-[14px] font-semibold transition-colors ${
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
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              3. Internship preferences
            </h2>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">Preferred work mode</p>
              <div className="flex flex-wrap gap-2.5">
                {['On-site (Ethiopia)', 'Hybrid', 'Remote', 'Open to any'].map((mode) => {
                  const selected = draft.internshipArrangement === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateField('internshipArrangement', mode)}
                      className={`min-h-[44px] px-4 py-2 rounded-[10px] border font-heading text-[14px] font-semibold ${
                        selected
                          ? 'bg-[#214C3A] border-[#214C3A] text-white'
                          : 'bg-[#F7F5EF] border-[#E6E5DD] text-[#252B27]'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">
                Ethiopian organisations you are watching
              </p>
              <div className="flex flex-wrap gap-2">
                {ORGANISATIONS_TO_FOLLOW.map((org) => {
                  const selected = draft.targetOrganisations.includes(org.name);
                  return (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => toggleArrayValue('targetOrganisations', org.name)}
                      className={`min-h-[42px] px-3.5 py-2 rounded-[10px] border text-[13px] font-medium ${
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

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">
              4. Scholarship preferences
            </h2>

            <div>
              <p className="text-[14px] font-medium text-[#252B27] mb-2">Target degree level</p>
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
              <p className="text-[14px] font-medium text-[#252B27] mb-2">Preferred study regions</p>
              <div className="flex flex-wrap gap-2.5">
                {['Ethiopia', 'East Africa (Kenya)', 'Europe (France / UK)', 'Global / Partner Universities'].map(
                  (region) => {
                    const selected = draft.preferredRegions.includes(region);
                    return (
                      <button
                        key={region}
                        type="button"
                        onClick={() => toggleArrayValue('preferredRegions', region)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-[10px] border text-[13px] font-medium ${
                          selected
                            ? 'bg-[#E6EEE7] border-[#214C3A] text-[#214C3A]'
                            : 'bg-white border-[#E6E5DD] text-[#252B27]'
                        }`}
                      >
                        {region}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-heading text-[20px] font-bold text-[#252B27]">5. Your skills</h2>
            <p className="text-[14px] text-[#737B74]">
              Tap skills below or add your own to match with relevant opportunities.
            </p>

            <div className="flex flex-wrap gap-2">
              {SUGGESTED_SKILLS.map((skill) => {
                const selected = draft.skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleArrayValue('skills', skill)}
                    className={`min-h-[42px] px-3.5 py-2 rounded-[10px] border text-[13px] font-medium ${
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

            <form onSubmit={addSkill} className="flex gap-2 pt-2">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                placeholder="Add another skill (e.g. GIS, SQL, Hydrology)..."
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
              <div className="pt-2">
                <p className="text-[13px] text-[#737B74] mb-2">Selected skills (click to remove):</p>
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
              </div>
            )}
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
                onClick={() => setStep((prev) => prev + 1)}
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
            <span>Profile saved locally in your browser.</span>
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
