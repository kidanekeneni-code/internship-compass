import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { DemoUser, PageRoute } from '../types';

interface AuthPageProps {
  mode: 'login' | 'register';
  demoUser: DemoUser | null;
  onLogin: (user: DemoUser) => void;
  onLogout: () => void;
  onNavigate: (page: PageRoute) => void;
}

export function AuthPage({ mode, demoUser, onLogin, onLogout, onNavigate }: AuthPageProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(mode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [university, setUniversity] = useState('Addis Ababa University');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = email.trim() || 'student@example.edu.et';
    const cleanedName =
      name.trim() || cleanedEmail.split('@')[0] || 'Student';

    onLogin({
      name: cleanedName,
      email: cleanedEmail,
      university: university.trim() || 'Ethiopian University',
      signedInAt: new Date().toISOString().slice(0, 10),
    });
    onNavigate('dashboard');
  };

  return (
    <div className="pt-8 pb-14 max-w-[520px] mx-auto space-y-6">
      {/* Clear Demo Banner */}
      <div className="bg-[#F6E9E2] border border-[#E6E5DD] rounded-[14px] p-4 text-[13px] text-[#252B27] leading-relaxed">
        <strong>Demo sign-in stored locally:</strong> There is no remote backend or account
        verification. You can always browse all scholarships and organisations on Internship Compass
        without signing in.
      </div>

      {demoUser ? (
        <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 space-y-5">
          <h1 className="font-heading text-[24px] font-extrabold text-[#252B27]">
            Signed in locally
          </h1>
          <dl className="space-y-2 text-[14px]">
            <div>
              <dt className="text-[#737B74]">Name</dt>
              <dd className="font-medium text-[#252B27]">{demoUser.name}</dd>
            </div>
            <div>
              <dt className="text-[#737B74]">Email</dt>
              <dd className="font-medium text-[#252B27]">{demoUser.email}</dd>
            </div>
            <div>
              <dt className="text-[#737B74]">University</dt>
              <dd className="font-medium text-[#252B27]">{demoUser.university}</dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="min-h-[44px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] text-white font-heading text-[14px] font-semibold"
            >
              Go to Dashboard
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-4 py-2.5 rounded-[10px] border border-[#E6E5DD] text-[#C44D4D] font-heading text-[14px] font-semibold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 space-y-6">
          <div className="flex gap-2 p-1 bg-[#F7F5EF] rounded-[10px] border border-[#E6E5DD]">
            <button
              type="button"
              onClick={() => setActiveTab('login')}
              className={`flex-1 min-h-[44px] rounded-[8px] font-heading text-[14px] font-semibold transition-colors ${
                activeTab === 'login'
                  ? 'bg-white text-[#214C3A] border border-[#E6E5DD]'
                  : 'text-[#737B74]'
              }`}
            >
              Demo Sign In
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('register')}
              className={`flex-1 min-h-[44px] rounded-[8px] font-heading text-[14px] font-semibold transition-colors ${
                activeTab === 'register'
                  ? 'bg-white text-[#214C3A] border border-[#E6E5DD]'
                  : 'text-[#737B74]'
              }`}
            >
              Create Demo Account
            </button>
          </div>

          <div>
            <h1 className="font-heading text-[24px] font-extrabold text-[#252B27]">
              {activeTab === 'login' ? 'Sign in to your workspace' : 'Create a local student profile'}
            </h1>
            <p className="mt-1 text-[14px] text-[#737B74]">
              Save preferences and keep your tracker personalised on this device.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {activeTab === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dawit Bekele"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD]"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.edu.et"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD]"
              />
            </div>

            {activeTab === 'register' && (
              <div>
                <label htmlFor="auth-uni" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  University
                </label>
                <input
                  id="auth-uni"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD]"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] text-white font-heading text-[15px] font-semibold"
            >
              {activeTab === 'login' ? 'Continue to Dashboard (Demo)' : 'Save Local Account (Demo)'}
            </button>
          </form>

          <div className="pt-2 border-t border-[#E6E5DD] text-center">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="text-[14px] font-heading font-semibold text-[#214C3A] hover:underline min-h-[40px]"
            >
              Continue browsing without an account
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
