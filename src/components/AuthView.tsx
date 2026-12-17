import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { AuthRepository } from '../services/repository';
import { BusinessProfile, UserAccount } from '../types/invoice';

interface AuthViewProps {
  onAuthenticated: (user: UserAccount, profile?: BusinessProfile | null) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<'signup' | 'signin'>(() =>
    window.location.hash === '#/signin' ? 'signin' : 'signup'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (!email.includes('@') || !email.includes('.')) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      setSubmitting(true);
      try {
        const result = await AuthRepository.signUp({ fullName, email, password });
        if (result.error) {
          setError(result.error);
          return;
        }
        if (result.confirmationRequired) {
          setNotice(
            result.message ||
              'Account created! Please check your email verification link, then sign in.'
          );
          setMode('signin');
          setPassword('');
          window.location.hash = '#/signin';
          return;
        }
        if (!result.user) {
          setError('Unable to create account.');
          return;
        }
        onAuthenticated(result.user, result.profile);
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!email.trim() || !password) {
        setError('Please enter both email and password.');
        return;
      }
      setSubmitting(true);
      try {
        const result = await AuthRepository.signIn({ email, password });
        if (result.error || !result.user) {
          setError(result.error ?? 'Unable to sign in.');
          return;
        }
        onAuthenticated(result.user, result.profile);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const switchMode = (nextMode: 'signup' | 'signin') => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    window.location.hash = nextMode === 'signin' ? '#/signin' : '#/signup';
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Column */}
      <aside className="lg:col-span-5 bg-[#0A0A0F] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3">
            <BrandMark size={36} />
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              Vocal For Local
            </span>
          </div>

          <div className="mt-14 lg:mt-20 max-w-md">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-white">
              Billing built for independent businesses and local services.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-slate-400 leading-relaxed">
              Set up your business profile once, add the services you offer, and generate crisp, print-ready PDF invoices with real-time receivables tracking.
            </p>

            <ul className="mt-10 space-y-4 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                <span>Guided business &amp; billing setup tailored to your local workflow</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                <span>Multi-service line items with automatic tax, discount, and total calculations</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                <span>Secure cloud workspace protected by authenticated user accounts</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 text-xs text-slate-500">
          Vocal For Local · Invoicing &amp; Receivables Workspace
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-md">
          {/* Segmented Auth Mode Switcher */}
          <div className="inline-flex p-1 bg-slate-100 rounded-lg mb-8">
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`px-4 py-2 text-sm font-medium rounded-md ui-transition whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`px-4 py-2 text-sm font-medium rounded-md ui-transition whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'signin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
          </div>

          <h2 className="font-display text-2xl font-semibold text-slate-900 tracking-tight">
            {mode === 'signup' ? 'Create your Vocal For Local account' : 'Welcome back'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === 'signup'
              ? 'Start with a quick 3-step onboarding to configure your business details.'
              : 'Sign in with your registered account to access your invoicing dashboard.'}
          </p>

          {notice && (
            <div
              role="status"
              className="mt-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800"
            >
              {notice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  autoComplete="name"
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 ui-transition"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Work Email
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourbusiness.com"
                autoComplete="email"
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 ui-transition"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 ui-transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 px-5 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center justify-center gap-2 ui-transition cursor-pointer"
            >
              <span>
                {submitting
                  ? mode === 'signup'
                    ? 'Creating Account...'
                    : 'Signing In...'
                  : mode === 'signup'
                    ? 'Continue to Onboarding'
                    : 'Sign In to Dashboard'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-xs text-slate-500">
            {mode === 'signup' ? (
              <>
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="text-violet-700 font-medium hover:underline"
                >
                  Sign in here
                </button>
              </>
            ) : (
              <>
                New to Vocal For Local?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="text-violet-700 font-medium hover:underline"
                >
                  Create an account
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
};
