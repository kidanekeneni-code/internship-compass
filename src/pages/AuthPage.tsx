import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { DemoUser, PageRoute } from '../types';
import { getBackendStatus } from '../lib/backendStatus';
import {
  signInWithFallback,
  signOutWithFallback,
  signUpWithFallback,
} from '../lib/authService';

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
  const [password, setPassword] = useState('');
  const [university, setUniversity] = useState('Addis Ababa University');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const backendStatus = getBackendStatus();
  const isConnected = backendStatus.connected;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setNoticeMessage(null);
    setSubmitting(true);

    try {
      const result =
        activeTab === 'register'
          ? await signUpWithFallback({
              name,
              email,
              password: isConnected ? password : '',
              university,
            })
          : await signInWithFallback({
              email,
              password: isConnected ? password : '',
            });

      if (result.error) {
        setErrorMessage(result.error);
        return;
      }

      if (result.notice) {
        setNoticeMessage(result.notice);
      }

      if (result.user) {
        onLogin(result.user);
        onNavigate('dashboard');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await signOutWithFallback();
    onLogout();
  };

  return (
    <div className="pt-8 pb-14 max-w-[520px] mx-auto space-y-6">
      {/* Clear Backend / Demo Status Banner */}
      <div
        role="status"
        className={`border border-[#E6E5DD] rounded-[14px] p-4 text-[13px] leading-relaxed ${
          isConnected ? 'bg-[#E6EEE7] text-[#214C3A]' : 'bg-[#F6E9E2] text-[#252B27]'
        }`}
      >
        <p className="font-heading font-bold">{backendStatus.label}</p>
        <p className="mt-1">
          You can always browse all scholarships and organisations on Internship Compass without
          signing in.
        </p>
      </div>

      {demoUser ? (
        <div className="bg-white border border-[#E6E5DD] rounded-[18px] p-6 sm:p-8 space-y-5">
          <h1 className="font-heading text-[24px] font-extrabold text-[#252B27]">
            {isConnected ? 'Signed in' : 'Signed in locally (demo)'}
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
              onClick={handleSignOut}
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
              onClick={() => {
                setActiveTab('login');
                setErrorMessage(null);
                setNoticeMessage(null);
              }}
              className={`flex-1 min-h-[44px] rounded-[8px] font-heading text-[14px] font-semibold transition-colors ${
                activeTab === 'login'
                  ? 'bg-white text-[#214C3A] border border-[#E6E5DD]'
                  : 'text-[#737B74]'
              }`}
            >
              {isConnected ? 'Sign In' : 'Demo Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('register');
                setErrorMessage(null);
                setNoticeMessage(null);
              }}
              className={`flex-1 min-h-[44px] rounded-[8px] font-heading text-[14px] font-semibold transition-colors ${
                activeTab === 'register'
                  ? 'bg-white text-[#214C3A] border border-[#E6E5DD]'
                  : 'text-[#737B74]'
              }`}
            >
              {isConnected ? 'Create Account' : 'Create Demo Account'}
            </button>
          </div>

          <div>
            <h1 className="font-heading text-[24px] font-extrabold text-[#252B27]">
              {activeTab === 'login'
                ? 'Sign in to your workspace'
                : isConnected
                  ? 'Create your student account'
                  : 'Create a local student profile (demo)'}
            </h1>
            <p className="mt-1 text-[14px] text-[#737B74]">
              {isConnected
                ? 'Sign in with your Supabase account to access your student profile.'
                : 'Save preferences and keep your tracker personalised in this browser.'}
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[10px] border border-[#C44D4D]/40 bg-[#F6E9E2] px-3.5 py-2.5 text-[13px] text-[#9E4E30] font-medium"
            >
              {errorMessage}
            </div>
          )}

          {noticeMessage && (
            <div
              role="status"
              className="rounded-[10px] border border-[#287A52]/30 bg-[#E6EEE7] px-3.5 py-2.5 text-[13px] text-[#214C3A] font-medium"
            >
              {noticeMessage}
            </div>
          )}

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

            {isConnected && (
              <div>
                <label htmlFor="auth-password" className="block text-[14px] font-medium text-[#252B27] mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-[10px] border border-[#E6E5DD]"
                />
              </div>
            )}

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
              disabled={submitting}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-[10px] bg-[#214C3A] hover:bg-[#193C2E] disabled:opacity-60 text-white font-heading text-[15px] font-semibold"
            >
              {submitting
                ? 'Please wait…'
                : activeTab === 'login'
                  ? isConnected
                    ? 'Sign In'
                    : 'Continue to Dashboard (Demo)'
                  : isConnected
                    ? 'Create Account'
                    : 'Save Local Account (Demo)'}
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
