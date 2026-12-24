import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Info, Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { AuthMode } from '../types';
import { ShieldMark } from './ShieldMark';

interface AuthViewProps {
  initialMode: AuthMode;
  initialError?: string | null;
  onAuthenticated: () => void;
  onViewOnboarding: () => void;
}

export function AuthView({
  initialMode,
  initialError = null,
  onAuthenticated,
  onViewOnboarding,
}: AuthViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isLogin = mode === 'login';

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!isLogin && !trimmedName) {
      setErrorMessage('Please enter your full name to proceed with registration.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailPattern.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isLogin
        ? await supabase.auth.signInWithPassword({ email: trimmedEmail, password })
        : await supabase.auth.signUp({
            email: trimmedEmail,
            password,
            options: {
              data: {
                full_name: trimmedName,
              },
            },
          });

      if (result.error) {
        throw result.error;
      }

      if (!result.data.session) {
        if (!isLogin) {
          setMode('login');
          setErrorMessage(
            'Your account was created, but no session was returned. Check your email or sign in.'
          );
        } else {
          setErrorMessage('Sign-in completed without an active session. Please try again.');
        }
        return;
      }

      onAuthenticated();
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Authentication failed. Please try again.';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E6E9EC] flex flex-col">
      <header className="w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <button
          type="button"
          onClick={onViewOnboarding}
          className="inline-flex items-center gap-2.5 cursor-pointer"
        >
          <ShieldMark size="md" />
          <span className="font-['Plus_Jakarta_Sans'] font-bold text-[17px] tracking-[-0.02em] text-[#0B0D0F]">
            Citizen Report
          </span>
        </button>
        <button
          type="button"
          onClick={onViewOnboarding}
          className="text-[13px] font-medium text-[#525A65] hover:text-[#0B0D0F] transition-colors cursor-pointer"
        >
          How it works
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 pb-12 pt-4 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Desktop context column */}
          <div className="hidden lg:flex lg:col-span-6 flex-col items-start pr-4">
            <h1 className="font-['Plus_Jakarta_Sans'] font-bold text-[40px] leading-[1.15] tracking-[-0.025em] text-[#0B0D0F] max-w-md">
              Community safety alerts, verified on the map.
            </h1>
            <p className="mt-4 text-[16px] text-[#525A65] leading-relaxed max-w-md">
              Sign in to browse live neighborhood incidents, inspect GPS locations and photos, or submit a new report directly from your browser.
            </p>
          </div>

          {/* Auth form card */}
          <div className="lg:col-span-6 w-full max-w-[440px] mx-auto lg:mx-0 lg:ml-auto">
            <div className="mb-6 lg:hidden">
              <h1 className="font-['Plus_Jakarta_Sans'] font-bold text-[28px] tracking-[-0.02em] text-[#0B0D0F]">
                {isLogin ? 'Sign in to continue' : 'Create your account'}
              </h1>
              <p className="mt-1 text-[14px] text-[#525A65]">
                {isLogin
                  ? 'Enter your details to view or report community incidents.'
                  : 'Join local reporters helping keep your community informed.'}
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-[#D5DBE1] p-6 sm:p-8">
              <div className="hidden lg:block mb-5">
                <h2 className="font-['Plus_Jakarta_Sans'] font-bold text-[24px] tracking-[-0.02em] text-[#0B0D0F]">
                  {isLogin ? 'Sign in to continue' : 'Create your account'}
                </h2>
                <p className="mt-1 text-[14px] text-[#525A65]">
                  {isLogin
                    ? 'Enter your details to view or report community incidents.'
                    : 'Join local reporters helping keep your community informed.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Authentication mode"
                className="w-full bg-[#F1F4F7] p-1 rounded-lg grid grid-cols-2 gap-1 mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isLogin}
                  onClick={() => switchMode('login')}
                  className={`py-2 text-[13px] rounded-md transition-colors duration-150 cursor-pointer ${
                    isLogin
                      ? 'bg-white text-[#0B0D0F] font-semibold shadow-xs'
                      : 'text-[#525A65] font-medium hover:text-[#0B0D0F]'
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isLogin}
                  onClick={() => switchMode('signup')}
                  className={`py-2 text-[13px] rounded-md transition-colors duration-150 cursor-pointer ${
                    !isLogin
                      ? 'bg-white text-[#0B0D0F] font-semibold shadow-xs'
                      : 'text-[#525A65] font-medium hover:text-[#0B0D0F]'
                  }`}
                >
                  Sign Up
                </button>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="mb-5 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] flex items-start gap-2.5 text-[13px]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
                  <p className="leading-snug">{errorMessage}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                {!isLogin && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="auth-fullname" className="text-[13px] font-medium text-[#0B0D0F]">
                      Full Name
                    </label>
                    <input
                      id="auth-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Jane Doe"
                      required
                      className="w-full h-11 px-3.5 rounded-lg border border-[#CFD5DC] bg-white text-[14px] text-[#0B0D0F] placeholder:text-[#9CA3AF] focus:border-[#006C49] focus:outline-none transition-colors"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-email" className="text-[13px] font-medium text-[#0B0D0F]">
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                    className="w-full h-11 px-3.5 rounded-lg border border-[#CFD5DC] bg-white text-[14px] text-[#0B0D0F] placeholder:text-[#9CA3AF] focus:border-[#006C49] focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="auth-password" className="text-[13px] font-medium text-[#0B0D0F]">
                    Password
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                      className="w-full h-11 pl-3.5 pr-11 rounded-lg border border-[#CFD5DC] bg-white text-[14px] text-[#0B0D0F] placeholder:text-[#9CA3AF] focus:border-[#006C49] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 p-1.5 text-[#525A65] hover:text-[#0B0D0F] cursor-pointer rounded"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {!isLogin && (
                    <p className="text-[12px] text-[#525A65] flex items-center gap-1.5 mt-0.5">
                      <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Password is required to create your account.</span>
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 w-full h-11 rounded-lg bg-[#2BC48A] hover:bg-[#178A5E] hover:text-white disabled:opacity-60 text-[#0B0D0F] font-['Plus_Jakarta_Sans'] font-bold text-[15px] inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>
                    {isSubmitting
                      ? isLogin
                        ? 'Signing in...'
                        : 'Creating account...'
                      : isLogin
                        ? 'Log In'
                        : 'Create Account'}
                  </span>
                </button>
              </form>

              {!isLogin && (
                <p className="mt-4 text-[12px] text-[#525A65] text-center leading-relaxed">
                  By registering, you agree to verified civic reporting guidelines and regional safety standards.
                </p>
              )}

              <div className="mt-5 pt-4 border-t border-[#E6E9EC] text-center text-[13px] text-[#525A65]">
                <span>{isLogin ? 'New here? ' : 'Already have an account? '}</span>
                <button
                  type="button"
                  onClick={() => switchMode(isLogin ? 'signup' : 'login')}
                  className="font-semibold text-[#0B0D0F] underline underline-offset-4 decoration-[#2BC48A] decoration-2 hover:text-[#006C49] cursor-pointer"
                >
                  {isLogin ? 'Switch to Sign Up' : 'Switch to Log In'}
                </button>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-[12px] text-[#525A65]">
              <ShieldCheck className="w-4 h-4 text-[#006C49] shrink-0" aria-hidden="true" />
              <span>Instant access on your Citizen Report account.</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
