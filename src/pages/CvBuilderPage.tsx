import { useState } from 'react';
import { Printer, RotateCcw, UserCheck } from 'lucide-react';
import { PageRoute, StudentProfile } from '../types';
import { hasActiveProfile } from '../utils/matching';

interface CvBuilderPageProps {
  profile: StudentProfile;
  onNavigate: (page: PageRoute) => void;
}

interface CvDraft {
  fullName: string;
  contactNote: string;
  university: string;
  degreeLine: string;
  graduationYear: string;
  gpa: string;
  objective: string;
  skills: string;
  languages: string;
  projectsOrCoursework: string;
  referencesNote: string;
}

function buildDraftFromProfile(profile: StudentProfile): CvDraft {
  const active = hasActiveProfile(profile);
  const degreeParts = [profile.currentLevel, profile.department || profile.fieldOfStudy]
    .map((s) => s.trim())
    .filter(Boolean);

  const combinedSkills = Array.from(
    new Set([...profile.skills, ...profile.preferredTechnologies])
  ).filter(Boolean);

  const objectiveParts: string[] = [];
  if (profile.currentLevel || profile.fieldOfStudy) {
    objectiveParts.push(
      `${profile.currentLevel || 'University'} student${
        profile.fieldOfStudy ? ` in ${profile.fieldOfStudy}` : ''
      }`
    );
  }
  if (profile.interests.length > 0) {
    objectiveParts.push(`interested in ${profile.interests.join(', ')}`);
  }

  return {
    fullName: active && profile.fullName.trim() ? profile.fullName.trim() : '',
    contactNote: '',
    university: active ? profile.university.trim() : '',
    degreeLine: active ? degreeParts.join(' — ') : '',
    graduationYear: active ? profile.graduationYear.trim() : '',
    gpa: active ? profile.gpa.trim() : '',
    objective:
      active && objectiveParts.length > 0
        ? `${objectiveParts.join(' ')}. Seeking verified internships or scholarship opportunities.`
        : '',
    skills: active ? combinedSkills.join(', ') : '',
    languages: active ? profile.languageQualifications.trim() : '',
    projectsOrCoursework:
      active && (profile.specialisation.trim() || profile.scholarshipSpecialisation.trim())
        ? `Academic focus: ${profile.specialisation || profile.scholarshipSpecialisation}`
        : '',
    referencesNote: 'Available on request',
  };
}

export function CvBuilderPage({ profile, onNavigate }: CvBuilderPageProps) {
  const profileActive = hasActiveProfile(profile);
  const [draft, setDraft] = useState<CvDraft>(() => buildDraftFromProfile(profile));

  const handleResetFromProfile = () => {
    setDraft(buildDraftFromProfile(profile));
  };

  return (
    <div className="pt-6 sm:pt-8 pb-16 space-y-6">
      <div className="no-print space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-[760px]">
            <p className="text-[13px] font-heading font-semibold text-[#214C3A]">
              CV Builder (Local Draft)
            </p>
            <h1 className="mt-1 font-heading text-[28px] sm:text-[34px] font-extrabold text-[#252B27]">
              Build a clean academic &amp; internship CV
            </h1>
            <p className="mt-2 text-[14px] font-semibold text-[#9E4E30]">
              AI-assisted draft — check every line before you use it
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {profileActive && (
              <button
                type="button"
                onClick={handleResetFromProfile}
                className="min-h-[44px] px-4 py-2 rounded-[10px] border border-[#E6E5DD] bg-white hover:bg-[#F7F5EF] text-[#252B27] font-heading text-[13px] font-semibold inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Refresh from Profile</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[14px] font-semibold inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print CV</span>
            </button>
          </div>
        </div>

        <p className="text-[13px] text-[#737B74]">
          Print opens your browser&apos;s print view. No file is downloaded.
        </p>

        {!profileActive && (
          <div className="bg-[#E6EEE7] border border-[#214C3A]/20 rounded-[14px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-heading text-[15px] font-bold text-[#252B27]">
                No saved student profile yet
              </p>
              <p className="text-[13px] text-[#252B27]/85 mt-0.5">
                Fill out the fields manually below, or create your Profile first to pre-fill your
                university, study level, and skills automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#214C3A] text-white font-heading text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <UserCheck className="w-4 h-4" />
              <span>Create your profile</span>
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Editable Form (hidden during print) */}
        <section className="no-print lg:col-span-5 bg-white border border-[#E6E5DD] rounded-[18px] p-5 sm:p-6 space-y-4">
          <h2 className="font-heading text-[18px] font-bold text-[#252B27]">
            Edit your CV details
          </h2>
          <p className="text-[13px] text-[#737B74]">
            Only information you type or saved in your Profile appears here. Add only true,
            verifiable details.
          </p>

          <div className="space-y-3.5">
            <div>
              <label htmlFor="cv-fullname" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                Full name
              </label>
              <input
                id="cv-fullname"
                type="text"
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                placeholder="e.g. Abebe Kebede"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
              />
            </div>

            <div>
              <label htmlFor="cv-contact" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                City, email, or LinkedIn / GitHub link
              </label>
              <input
                id="cv-contact"
                type="text"
                value={draft.contactNote}
                onChange={(e) => setDraft({ ...draft, contactNote: e.target.value })}
                placeholder="e.g. Addis Ababa, Ethiopia · yourname@email.com"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
              />
            </div>

            <div>
              <label htmlFor="cv-university" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                University
              </label>
              <input
                id="cv-university"
                type="text"
                value={draft.university}
                onChange={(e) => setDraft({ ...draft, university: e.target.value })}
                placeholder="e.g. Addis Ababa University"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cv-degree" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                  Degree &amp; department
                </label>
                <input
                  id="cv-degree"
                  type="text"
                  value={draft.degreeLine}
                  onChange={(e) => setDraft({ ...draft, degreeLine: e.target.value })}
                  placeholder="e.g. BSc Software Engineering"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
                />
              </div>
              <div>
                <label htmlFor="cv-grad" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                  Expected graduation / GPA
                </label>
                <input
                  id="cv-grad"
                  type="text"
                  value={
                    draft.gpa
                      ? `${draft.graduationYear}${draft.graduationYear ? ' · ' : ''}GPA: ${draft.gpa}`
                      : draft.graduationYear
                  }
                  onChange={(e) =>
                    setDraft({ ...draft, graduationYear: e.target.value, gpa: '' })
                  }
                  placeholder="e.g. 2027"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cv-objective" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                Personal summary / statement
              </label>
              <textarea
                id="cv-objective"
                rows={3}
                value={draft.objective}
                onChange={(e) => setDraft({ ...draft, objective: e.target.value })}
                placeholder="Write 2–3 clear sentences about your academic focus and career goal..."
                className="w-full px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
              />
            </div>

            <div>
              <label htmlFor="cv-skills" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                Technical &amp; core skills (comma-separated)
              </label>
              <input
                id="cv-skills"
                type="text"
                value={draft.skills}
                onChange={(e) => setDraft({ ...draft, skills: e.target.value })}
                placeholder="e.g. Python, SQL, Research Methods"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
              />
            </div>

            <div>
              <label htmlFor="cv-projects" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                Academic projects, internships, or coursework (your real entries)
              </label>
              <textarea
                id="cv-projects"
                rows={4}
                value={draft.projectsOrCoursework}
                onChange={(e) => setDraft({ ...draft, projectsOrCoursework: e.target.value })}
                placeholder="List real university projects, lab work, student clubs, or volunteer roles..."
                className="w-full px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
              />
            </div>

            <div>
              <label htmlFor="cv-languages" className="block text-[13px] font-semibold text-[#252B27] mb-1">
                Languages
              </label>
              <input
                id="cv-languages"
                type="text"
                value={draft.languages}
                onChange={(e) => setDraft({ ...draft, languages: e.target.value })}
                placeholder="e.g. Amharic, Afaan Oromoo, English"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD] bg-[#F7F5EF] focus:bg-white text-[14px]"
              />
            </div>
          </div>
        </section>

        {/* Printable CV Sheet */}
        <section
          id="cv-print-sheet"
          aria-label="CV preview sheet"
          className="lg:col-span-7 bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-10 space-y-6"
        >
          <div className="border-b border-[#E6E5DD] pb-4">
            <h2 className="font-heading text-[26px] font-extrabold text-[#252B27]">
              {draft.fullName || 'Your Full Name'}
            </h2>
            <p className="mt-1 text-[14px] text-[#737B74]">
              {draft.contactNote || 'Add your city and contact details in the editor'}
            </p>
          </div>

          {draft.objective && (
            <div className="space-y-1.5">
              <h3 className="font-heading text-[13px] font-bold uppercase tracking-wider text-[#214C3A]">
                Profile Summary
              </h3>
              <p className="text-[14px] leading-relaxed text-[#252B27]">{draft.objective}</p>
            </div>
          )}

          <div className="space-y-1.5">
            <h3 className="font-heading text-[13px] font-bold uppercase tracking-wider text-[#214C3A]">
              Education
            </h3>
            <p className="font-heading text-[15px] font-bold text-[#252B27]">
              {draft.university || 'University name'}
            </p>
            <p className="text-[14px] text-[#252B27]">
              {draft.degreeLine || 'Degree programme & department'}
              {draft.graduationYear ? ` · ${draft.graduationYear}` : ''}
              {draft.gpa ? ` · GPA: ${draft.gpa}` : ''}
            </p>
          </div>

          {draft.skills && (
            <div className="space-y-1.5">
              <h3 className="font-heading text-[13px] font-bold uppercase tracking-wider text-[#214C3A]">
                Skills
              </h3>
              <p className="text-[14px] leading-relaxed text-[#252B27]">{draft.skills}</p>
            </div>
          )}

          {draft.projectsOrCoursework && (
            <div className="space-y-1.5">
              <h3 className="font-heading text-[13px] font-bold uppercase tracking-wider text-[#214C3A]">
                Projects &amp; Academic Experience
              </h3>
              <p className="text-[14px] leading-relaxed text-[#252B27] whitespace-pre-line">
                {draft.projectsOrCoursework}
              </p>
            </div>
          )}

          {draft.languages && (
            <div className="space-y-1.5">
              <h3 className="font-heading text-[13px] font-bold uppercase tracking-wider text-[#214C3A]">
                Languages
              </h3>
              <p className="text-[14px] text-[#252B27]">{draft.languages}</p>
            </div>
          )}

          <div className="space-y-1.5 pt-2 border-t border-[#E6E5DD]">
            <h3 className="font-heading text-[13px] font-bold uppercase tracking-wider text-[#214C3A]">
              References
            </h3>
            <p className="text-[14px] text-[#737B74]">{draft.referencesNote}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
