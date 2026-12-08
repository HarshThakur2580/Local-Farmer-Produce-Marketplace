'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import AmbientBokeh from '@/components/AmbientBokeh';
import Icon from '@/components/Icon';
import Loader from '@/components/Loader';
import { useAuth } from '@/context/AuthContext';

const FARM_HILLS_IMAGE =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=88';
const FARM_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523741543316-beb7fc7023d8?auto=format&fit=crop&w=1200&q=88';

export default function LoginPage() {
  const router = useRouter();
  const { user, isLoading: sessionLoading, refreshSession, logout } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [photoSrc, setPhotoSrc] = useState(FARM_HILLS_IMAGE);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Sign in failed.');
        return;
      }
      await refreshSession();
      router.push(data.user?.accountType === 'farmer' ? '/' : '/products');
    } catch (requestError) {
      console.error('Login failed:', requestError);
      setError('Unable to reach the sign-in service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageWrapper variant="glass" backgroundLayer={<AmbientBokeh />}>
      <section className="flex-1 grid place-items-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="w-full max-w-6xl grid lg:grid-cols-[1.04fr_0.96fr] gap-6 items-stretch">
          {/* Left Form Card */}
          <div
            className="glass-card-panel bg-white/10 backdrop-blur-xl p-7 sm:p-10 lg:p-12 flex flex-col justify-center order-1 overflow-hidden animate-fade-up"
            style={{ animationDelay: '60ms' }}
          >
            {/* Subtle top glass specular edge */}
            <div
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
              aria-hidden="true"
            />
            {/* Soft corner internal sheen */}
            <div
              className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-[#79e87e]/[0.09] blur-3xl"
              aria-hidden="true"
            />

            <div className="relative z-10">
              {sessionLoading ? (
                <Loader dark text="Checking your session…" />
              ) : user ? (
                <SignedInCard user={user} logout={logout} />
              ) : (
                <>
                  <div className="mb-8">
                    <div className="animate-fade-up" style={{ animationDelay: '130ms' }}>
                      <span className="inline-flex items-center gap-2 rounded-full border border-[#79e87e]/40 bg-[#79e87e]/[0.12] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9af69f] shadow-[0_0_20px_rgba(121,232,126,0.14)]">
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#79e87e] shadow-[0_0_8px_#79e87e]"
                          aria-hidden="true"
                        />
                        ACCOUNT ACCESS
                      </span>
                    </div>

                    <h1
                      className="text-3xl sm:text-[2.65rem] font-black tracking-[-0.045em] leading-[1.06] text-white mt-5 animate-fade-up"
                      style={{ animationDelay: '200ms' }}
                    >
                      Sign in to Farm Fresh
                    </h1>

                    <p
                      className="text-sm sm:text-[15px] text-emerald-100/70 mt-3 leading-relaxed animate-fade-up"
                      style={{ animationDelay: '260ms' }}
                    >
                      Use the account you created as a customer or farmer.
                    </p>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="mb-6 rounded-2xl border border-rose-300/35 bg-rose-500/15 backdrop-blur-md px-4 py-3.5 text-sm font-semibold text-rose-100 flex items-start gap-2.5 shadow-[0_8px_24px_rgba(244,63,94,0.16)] animate-fade-up"
                    >
                      <Icon name="warning" className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <label
                      className="block group animate-fade-up"
                      style={{ animationDelay: '320ms' }}
                    >
                      <span className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-2">
                        Email address
                      </span>
                      <div className="relative">
                        <span
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-100/45 transition-colors duration-200 group-focus-within:text-[#79e87e]"
                          aria-hidden="true"
                        >
                          <Icon name="mail" className="w-[18px] h-[18px]" />
                        </span>
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={formData.email}
                          onChange={(event) =>
                            setFormData((current) => ({ ...current, email: event.target.value }))
                          }
                          className="glass-input !pl-11"
                          placeholder="you@example.com"
                        />
                      </div>
                    </label>

                    <label
                      className="block group animate-fade-up"
                      style={{ animationDelay: '390ms' }}
                    >
                      <span className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-2">
                        Password
                      </span>
                      <div className="relative">
                        <span
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-100/45 transition-colors duration-200 group-focus-within:text-[#79e87e]"
                          aria-hidden="true"
                        >
                          <Icon name="lock" className="w-[18px] h-[18px]" />
                        </span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          autoComplete="current-password"
                          value={formData.password}
                          onChange={(event) =>
                            setFormData((current) => ({ ...current, password: event.target.value }))
                          }
                          className="glass-input !pl-11 !pr-24"
                          placeholder="Your password"
                        />

                        <button
                          type="button"
                          onClick={() => setShowPassword((value) => !value)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#98f29c] hover:bg-white/10 hover:text-white active:scale-95 transition-all"
                        >
                          <span className="relative w-4 h-4 inline-flex items-center justify-center" aria-hidden="true">
                            <span
                              className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-300 ease-out ${
                                showPassword
                                  ? 'opacity-0 scale-75 -rotate-12'
                                  : 'opacity-100 scale-100 rotate-0'
                              }`}
                            >
                              <Icon name="eye" className="w-4 h-4" />
                            </span>
                            <span
                              className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-300 ease-out ${
                                showPassword
                                  ? 'opacity-100 scale-100 rotate-0'
                                  : 'opacity-0 scale-75 rotate-12'
                              }`}
                            >
                              <Icon name="eyeOff" className="w-4 h-4" />
                            </span>
                          </span>
                          <span className="relative inline-block h-4 w-8 overflow-hidden text-left">
                            <span
                              className={`absolute inset-x-0 top-0 leading-4 transition-all duration-300 ease-out ${
                                showPassword
                                  ? '-translate-y-full opacity-0'
                                  : 'translate-y-0 opacity-100'
                              }`}
                            >
                              Show
                            </span>
                            <span
                              className={`absolute inset-x-0 top-0 leading-4 transition-all duration-300 ease-out ${
                                showPassword
                                  ? 'translate-y-0 opacity-100'
                                  : 'translate-y-full opacity-0'
                              }`}
                            >
                              Hide
                            </span>
                          </span>
                        </button>
                      </div>
                    </label>

                    <div className="pt-1 animate-fade-up" style={{ animationDelay: '460ms' }}>
                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-lime-glow w-full min-h-[3.35rem] rounded-full px-6 py-3.5 text-sm sm:text-[15px] font-black tracking-[-0.01em] hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100"
                      >
                        {loading ? (
                          <>
                            <svg
                              className="w-4 h-4 animate-spin text-[#032515]"
                              viewBox="0 0 24 24"
                              fill="none"
                              aria-hidden="true"
                            >
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="3.5"
                              />
                              <path
                                className="opacity-90"
                                fill="currentColor"
                                d="M4 12a8 8 0 0 1 8-8v3.2A4.8 4.8 0 0 0 7.2 12H4Z"
                              />
                            </svg>
                            <span>Signing in…</span>
                          </>
                        ) : (
                          <span>Sign in</span>
                        )}
                      </button>
                    </div>
                  </form>

                  <p
                    className="text-center text-sm text-emerald-100/65 mt-8 pt-6 border-t border-white/15 animate-fade-up"
                    style={{ animationDelay: '530ms' }}
                  >
                    New to the market?{' '}
                    <Link
                      href="/register"
                      className="font-extrabold text-[#79e87e] hover:text-[#a6f7aa] underline-offset-4 hover:underline transition-colors"
                    >
                      Create an account
                    </Link>
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Right Visual Card */}
          <aside
            className="relative min-h-[28rem] sm:min-h-[34rem] lg:min-h-[38rem] overflow-hidden rounded-[2.25rem] border border-white/20 shadow-[0_32px_90px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] order-2 animate-fade-up"
            style={{ animationDelay: '160ms' }}
          >
            <Image
              src={photoSrc}
              alt="Sunlit rolling green farm hills at golden hour"
              fill
              priority
              sizes="(min-width: 1024px) 45vw, 100vw"
              onError={() => {
                if (photoSrc !== FARM_FALLBACK_IMAGE) setPhotoSrc(FARM_FALLBACK_IMAGE);
              }}
              className="object-cover animate-ken-burns"
            />

            {/* Emerald atmospheric gradient overlay */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#02190e]/85 via-[#032515]/25 to-[#032515]/10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15 rounded-[2.25rem]"
              aria-hidden="true"
            />

            {/* Bottom Frosted Glass Overlay */}
            <div
              className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-6 animate-fade-up"
              style={{ animationDelay: '340ms' }}
            >
              <div className="glass-overlay-panel rounded-[1.75rem] p-6 sm:p-7 text-white">
                <div className="relative inline-flex items-center justify-center w-12 h-12">
                  <span
                    className="absolute inset-0 rounded-full bg-[#79e87e]/50 animate-lock-pulse"
                    aria-hidden="true"
                  />
                  <span
                    className="absolute -inset-1.5 rounded-full bg-[#79e87e]/20 blur-md"
                    aria-hidden="true"
                  />
                  <span className="relative grid w-12 h-12 place-items-center rounded-full bg-gradient-to-br from-[#8ff594] to-[#63db6a] text-[#032515] shadow-[0_6px_22px_rgba(121,232,126,0.48)]">
                    <Icon name="lock" className="w-5 h-5" strokeWidth={2.2} />
                  </span>
                </div>

                <h2 className="text-2xl sm:text-[1.85rem] font-black tracking-[-0.04em] leading-[1.12] text-white mt-5">
                  Your local market is ready when you are.
                </h2>
                <p className="text-sm text-emerald-50/75 mt-2.5 leading-relaxed">
                  Sign in to return to your private customer cart or farmer workspace.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </PageWrapper>
  );
}

function SignedInCard({ user, logout }) {
  return (
    <div className="text-center py-6">
      <div className="relative mx-auto w-16 h-16 inline-flex items-center justify-center animate-fade-up" style={{ animationDelay: '100ms' }}>
        <span className="absolute inset-0 rounded-full bg-[#79e87e]/40 animate-lock-pulse" aria-hidden="true" />
        <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#8ff594] to-[#63db6a] text-[#032515] grid place-items-center shadow-[0_8px_28px_rgba(121,232,126,0.45)]">
          <Icon name="check" className="w-8 h-8" strokeWidth={2.4} />
        </div>
      </div>

      <div className="mt-6 animate-fade-up" style={{ animationDelay: '170ms' }}>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#79e87e]/40 bg-[#79e87e]/[0.12] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9af69f]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#79e87e]" aria-hidden="true" />
          SESSION ACTIVE
        </span>
      </div>

      <h1
        className="text-3xl font-black tracking-[-0.045em] text-white mt-5 animate-fade-up"
        style={{ animationDelay: '240ms' }}
      >
        You are already signed in
      </h1>
      <p
        className="text-emerald-100/70 mt-2 text-sm sm:text-base animate-fade-up"
        style={{ animationDelay: '300ms' }}
      >
        {user.fullName} · {user.email}
      </p>

      <div className="grid gap-3 mt-8 animate-fade-up" style={{ animationDelay: '370ms' }}>
        <Link
          href={user.accountType === 'farmer' ? '/' : '/products'}
          className="btn-lime-glow w-full min-h-[3.25rem] rounded-full px-6 py-3.5 text-sm font-black hover:-translate-y-0.5 active:scale-[0.98]"
        >
          Open your workspace
        </Link>
        <button
          onClick={logout}
          className="w-full min-h-[3.25rem] rounded-full border border-white/20 bg-white/[0.06] px-6 py-3.5 text-sm font-bold text-white hover:bg-white/[0.12] hover:-translate-y-0.5 active:scale-[0.98] transition-all"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
