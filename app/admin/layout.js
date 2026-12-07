'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import AmbientBokeh from '@/components/AmbientBokeh';
import { AdminProvider, useAdmin } from '@/context/AdminContext';
import { AdminAuthProvider, useAdminAuth } from '@/context/AdminAuthContext';
import AdminSidebar from '@/components/admin/AdminSidebar';
import AdminHeader from '@/components/admin/AdminHeader';
import Icon from '@/components/Icon';
import Loader from '@/components/Loader';

const ADMIN_MARKET_IMAGE =
  'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1200&q=88';
const ADMIN_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=88';

export default function AdminLayout({ children }) {
  return <AdminAuthProvider><AdminProvider><AdminLayoutInner>{children}</AdminLayoutInner></AdminProvider></AdminAuthProvider>;
}

function AdminLayoutInner({ children }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { isAuthenticated, isLoaded } = useAdmin();
  const { refreshAdminSession } = useAdminAuth();
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [photoSrc, setPhotoSrc] = useState(ADMIN_MARKET_IMAGE);

  const handleAdminLogin = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setLoginError('');
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await response.json();
      if (!response.ok) { setLoginError(data.message || 'Invalid administrator credentials.'); return; }
      await refreshAdminSession();
    } catch (error) {
      console.error('Administrator login failed:', error);
      setLoginError('Unable to connect to the administrator login service.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isLoaded) {
    return <Loader fullScreen dark text="Loading admin console" />;
  }

  if (!isAuthenticated) {
    return (
      <div className="glass-auth-page grid place-items-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <AmbientBokeh />

        <div className="relative z-10 w-full max-w-6xl grid lg:grid-cols-[1.04fr_0.96fr] gap-6 items-stretch">
          {/* Left Frosted Glass Login Card */}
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
              <div className="mb-8">
                <div className="animate-fade-up" style={{ animationDelay: '130ms' }}>
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#79e87e]/40 bg-[#79e87e]/[0.12] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9af69f] shadow-[0_0_20px_rgba(121,232,126,0.14)]">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#79e87e] shadow-[0_0_8px_#79e87e]"
                      aria-hidden="true"
                    />
                    SUPER ADMIN
                  </span>
                </div>

                <h1
                  className="text-3xl sm:text-[2.65rem] font-black tracking-[-0.045em] leading-[1.06] text-white mt-5 animate-fade-up"
                  style={{ animationDelay: '200ms' }}
                >
                  Sign in to the console
                </h1>

                <p
                  className="text-sm sm:text-[15px] text-emerald-100/70 mt-3 leading-relaxed animate-fade-up"
                  style={{ animationDelay: '260ms' }}
                >
                  Use the administrator credentials configured for this deployment.
                </p>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="mb-6 rounded-2xl border border-rose-300/35 bg-rose-500/15 backdrop-blur-md px-4 py-3.5 text-sm font-semibold text-rose-100 flex items-start gap-2.5 shadow-[0_8px_24px_rgba(244,63,94,0.16)] animate-fade-up"
                >
                  <Icon name="warning" className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleAdminLogin} className="space-y-5">
                <label className="block group animate-fade-up" style={{ animationDelay: '320ms' }}>
                  <span className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-2">
                    Administrator email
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
                      autoComplete="username"
                      value={loginForm.email}
                      onChange={(event) =>
                        setLoginForm((current) => ({ ...current, email: event.target.value }))
                      }
                      className="glass-input !pl-11"
                      placeholder="admin@farmfresh.market"
                    />
                  </div>
                </label>

                <label className="block group animate-fade-up" style={{ animationDelay: '390ms' }}>
                  <span className="block text-xs sm:text-sm font-bold tracking-[-0.01em] text-emerald-50/90 mb-2">
                    Administrator password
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
                      autoComplete="current-password"
                      value={loginForm.password}
                      onChange={(event) =>
                        setLoginForm((current) => ({ ...current, password: event.target.value }))
                      }
                      className="glass-input !pl-11 !pr-24"
                      placeholder="Your password"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold text-[#98f29c] hover:bg-white/10 hover:text-white active:scale-95 transition-all"
                    >
                      <span className="relative w-4 h-4 inline-flex items-center justify-center" aria-hidden="true">
                        <span
                          className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-300 ease-out ${
                            showPassword ? 'opacity-0 scale-75 -rotate-12' : 'opacity-100 scale-100 rotate-0'
                          }`}
                        >
                          <Icon name="eye" className="w-4 h-4" />
                        </span>
                        <span
                          className={`absolute inset-0 inline-flex items-center justify-center transition-all duration-300 ease-out ${
                            showPassword ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-75 rotate-12'
                          }`}
                        >
                          <Icon name="eyeOff" className="w-4 h-4" />
                        </span>
                      </span>
                      <span className="relative inline-block h-4 w-8 overflow-hidden text-left">
                        <span
                          className={`absolute inset-x-0 top-0 leading-4 transition-all duration-300 ease-out ${
                            showPassword ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'
                          }`}
                        >
                          Show
                        </span>
                        <span
                          className={`absolute inset-x-0 top-0 leading-4 transition-all duration-300 ease-out ${
                            showPassword ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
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
                    disabled={submitting}
                    className="btn-lime-glow w-full min-h-[3.35rem] rounded-full px-6 py-3.5 text-sm sm:text-[15px] font-black tracking-[-0.01em] hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:active:scale-100"
                  >
                    {submitting ? (
                      <>
                        <svg
                          className="w-4 h-4 animate-spin text-[#032515]"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3.5" />
                          <path
                            className="opacity-90"
                            fill="currentColor"
                            d="M4 12a8 8 0 0 1 8-8v3.2A4.8 4.8 0 0 0 7.2 12H4Z"
                          />
                        </svg>
                        <span>Authenticating…</span>
                      </>
                    ) : (
                      <span>Enter admin console</span>
                    )}
                  </button>
                </div>
              </form>

              <p
                className="text-center text-sm text-emerald-100/65 mt-8 pt-6 border-t border-white/15 animate-fade-up"
                style={{ animationDelay: '530ms' }}
              >
                Need the storefront instead?{' '}
                <Link
                  href="/"
                  className="font-extrabold text-[#79e87e] hover:text-[#a6f7aa] underline-offset-4 hover:underline transition-colors"
                >
                  Return to marketplace
                </Link>
              </p>
            </div>
          </div>

          {/* Right Visual Glass Card */}
          <aside
            className="relative hidden lg:block min-h-[38rem] overflow-hidden rounded-[2.25rem] border border-white/20 shadow-[0_32px_90px_rgba(0,0,0,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] order-2 animate-fade-up"
            style={{ animationDelay: '160ms' }}
          >
            <Image
              src={photoSrc}
              alt="Fresh products arranged at a busy market"
              fill
              priority
              sizes="(min-width: 1024px) 45vw, 100vw"
              onError={() => {
                if (photoSrc !== ADMIN_FALLBACK_IMAGE) setPhotoSrc(ADMIN_FALLBACK_IMAGE);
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
                    <Icon name="shield" className="w-5 h-5" strokeWidth={2.2} />
                  </span>
                </div>

                <h2 className="text-2xl sm:text-[1.85rem] font-black tracking-[-0.04em] leading-[1.12] text-white mt-5">
                  Secure market operations.
                </h2>
                <p className="text-sm text-emerald-50/75 mt-2.5 leading-relaxed">
                  Review growers, listings, orders, customers, and platform activity from one protected console.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell flex">
      <AdminSidebar mobileOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} />
      <div className="flex-1 flex flex-col md:pl-72 min-w-0">
        <AdminHeader onOpenSidebar={() => setMobileSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
