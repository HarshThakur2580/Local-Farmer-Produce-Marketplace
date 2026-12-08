'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Market', href: '/products' },
  { label: 'Growers', href: '/farmers' },
  { label: 'Our story', href: '/about' },
];

export default function Navbar({ variant = 'default' }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const { cartCount, isLoaded } = useCart();
  const { user, isLoading: authLoading, logout } = useAuth();
  const displayCount = isLoaded ? cartCount : 0;
  const canShop = !authLoading && user?.accountType === 'customer';
  const isGlass = variant === 'glass';

  const navRef = useRef(null);
  const linkRefs = useRef([]);
  const wasVisibleRef = useRef(false);

  const activeIndex = navLinks.findIndex(({ href }) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)
  );
  const targetIndex = hoveredIndex !== null ? hoveredIndex : activeIndex;

  const [pill, setPill] = useState({
    left: 0,
    width: 0,
    visible: false,
    animatePosition: false,
  });

  const updatePill = useCallback((index, allowAnimate) => {
    const el = index >= 0 ? linkRefs.current[index] : null;
    if (el) {
      const nextLeft = el.offsetLeft;
      const nextWidth = el.offsetWidth;
      const shouldAnimate = allowAnimate && wasVisibleRef.current;
      wasVisibleRef.current = true;
      setPill({
        left: nextLeft,
        width: nextWidth,
        visible: true,
        animatePosition: shouldAnimate,
      });
    } else {
      wasVisibleRef.current = false;
      setPill((prev) => ({
        ...prev,
        visible: false,
        animatePosition: false,
      }));
    }
  }, []);

  useLayoutEffect(() => {
    updatePill(targetIndex, true);
  }, [targetIndex, updatePill]);

  useEffect(() => {
    const handleResize = () => updatePill(targetIndex, false);
    window.addEventListener('resize', handleResize);

    let observer;
    if (typeof ResizeObserver !== 'undefined' && navRef.current) {
      observer = new ResizeObserver(handleResize);
      observer.observe(navRef.current);
    }

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) updatePill(targetIndex, false);
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [targetIndex, updatePill]);

  const isRestingOnActive = hoveredIndex === null && activeIndex >= 0;
  const isHoveringActive = hoveredIndex !== null && hoveredIndex === activeIndex;
  const showSolidActivePill = isRestingOnActive || isHoveringActive;

  return (
    <header className={isGlass ? 'site-header-glass' : 'site-header'}>
      <div className="site-nav-rim">
        <div className="site-nav-inner flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group" aria-label="Farm Fresh home">
            <span className="relative inline-flex items-center justify-center" aria-hidden="true">
              <span className="pointer-events-none absolute -inset-1.5 rounded-full bg-gradient-to-br from-[#f97316]/45 via-[#fb923c]/25 to-[#4ade80]/45 blur-md opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
              <span className="brand-mark relative !bg-gradient-to-br from-[#f97316] via-[#fb923c] to-[#4ade80] text-[#032515] transition-transform duration-300 group-hover:rotate-0 group-hover:scale-105 shadow-[0_0_18px_rgba(249,115,22,0.38),0_0_22px_rgba(74,222,128,0.32)]">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M5 19C7 11 12 6 20 4c-1 8-6 13-14 15" />
                  <path d="M7 16c3-1 6-3 9-7" />
                </svg>
              </span>
            </span>
            <span className="font-black tracking-[-0.04em] text-lg sm:text-xl whitespace-nowrap">
              Farm Fresh <span className="brand-suffix font-medium text-[#79e87e]">Market</span>
            </span>
          </Link>

          <nav
            ref={navRef}
            onMouseLeave={() => setHoveredIndex(null)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setHoveredIndex(null);
              }
            }}
            className="relative hidden lg:flex items-center gap-1 rounded-full bg-white/[0.07] border border-white/15 p-1 backdrop-blur-md"
            aria-label="Primary navigation"
          >
            <span
              aria-hidden="true"
              className={`nav-sliding-pill ${
                showSolidActivePill
                  ? 'bg-white shadow-[0_6px_18px_rgba(0,0,0,0.24)]'
                  : 'bg-white/[0.16] border border-white/25 shadow-[0_0_20px_rgba(121,232,126,0.22),inset_0_1px_0_rgba(255,255,255,0.25)]'
              }`}
              style={{
                transform: `translate3d(${pill.left}px, 0, 0)`,
                width: `${pill.width}px`,
                opacity: pill.visible ? 1 : 0,
                transition: pill.animatePosition
                  ? 'transform 420ms cubic-bezier(0.34, 1.4, 0.64, 1), width 420ms cubic-bezier(0.34, 1.4, 0.64, 1), opacity 200ms ease, background-color 220ms ease, box-shadow 220ms ease'
                  : 'opacity 200ms ease, background-color 220ms ease, box-shadow 220ms ease',
              }}
            />

            {navLinks.map(({ label, href }, index) => {
              const active = index === activeIndex;
              const highlightedBySolidPill = active && showSolidActivePill;
              const highlightedByHover = hoveredIndex === index;

              return (
                <Link
                  key={href}
                  ref={(el) => {
                    linkRefs.current[index] = el;
                  }}
                  href={href}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onFocus={() => setHoveredIndex(index)}
                  className={`relative z-10 nav-pill text-sm font-semibold transition-colors duration-200 ${
                    highlightedBySolidPill
                      ? 'text-[#07351f]'
                      : highlightedByHover
                      ? 'text-white'
                      : active
                      ? 'text-[#98f29c]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            {canShop && (
              <Link href="/cart" className="nav-pill border border-white/20 text-sm font-bold hover:bg-white/10">
                Cart
                {displayCount > 0 && (
                  <span className="ml-2 min-w-6 h-6 px-1.5 rounded-full bg-[#f4511e] text-white grid place-items-center text-xs">
                    {displayCount}
                  </span>
                )}
              </Link>
            )}

            {!authLoading && user ? (
              <>
                {user.accountType === 'farmer' && (
                  <Link href="/products/new" className="nav-pill text-sm font-bold text-[#79e87e] hover:bg-white/10">
                    Add product
                  </Link>
                )}
                <span className="hidden xl:block max-w-28 truncate text-sm font-semibold text-white/75" title={user.email}>
                  {user.fullName}
                </span>
                <button
                  onClick={logout}
                  className="nav-pill btn-lime-glow text-sm font-black shadow-[0_0_22px_rgba(134,239,172,0.45)] hover:-translate-y-0.5"
                >
                  Sign out
                </button>
              </>
            ) : !authLoading ? (
              <>
                <Link
                  href="/login"
                  className={`nav-pill text-sm font-bold transition-all duration-200 ${
                    pathname === '/login'
                      ? 'bg-white/[0.12] text-[#98f29c] border border-[#79e87e]/35 shadow-[0_0_16px_rgba(121,232,126,0.16)]'
                      : 'text-white/80 hover:text-white hover:brightness-125 hover:bg-white/10'
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className={`nav-pill btn-lime-glow text-sm font-black shadow-[0_0_22px_rgba(134,239,172,0.45),0_6px_18px_rgba(74,222,128,0.24)] hover:-translate-y-0.5 hover:shadow-[0_0_32px_rgba(134,239,172,0.68),0_10px_26px_rgba(74,222,128,0.34)] ${
                    pathname === '/register'
                      ? 'ring-2 ring-white/45 ring-offset-2 ring-offset-[#042817]'
                      : ''
                  }`}
                >
                  Join market
                </Link>
              </>
            ) : null}
          </div>

          <button
            onClick={() => setMenuOpen((open) => !open)}
            className="md:hidden w-11 h-11 rounded-full border border-white/20 bg-white/[0.06] grid place-items-center hover:bg-white/15 active:scale-95 transition-all"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden mt-2.5 mx-auto max-w-xl rounded-[1.5rem] border border-white/15 bg-[#042414]/90 backdrop-blur-xl p-3 text-white shadow-2xl">
          <nav className="grid gap-1" aria-label="Mobile navigation">
            {navLinks.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={`rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
                  pathname === href ? 'bg-[#79e87e] text-[#032515]' : 'hover:bg-white/10'
                }`}
              >
                {label}
              </Link>
            ))}
            {canShop && (
              <Link href="/cart" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-bold hover:bg-white/10">
                Cart ({displayCount})
              </Link>
            )}
          </nav>
          <div className="mt-2 border-t border-white/10 pt-3 grid gap-2">
            {!authLoading && user ? (
              <>
                <p className="px-4 text-xs text-white/55">
                  Signed in as <strong className="text-white">{user.fullName}</strong>
                </p>
                {user.accountType === 'farmer' && (
                  <Link href="/products/new" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-bold text-[#79e87e]">
                    Add product
                  </Link>
                )}
                <button
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                  }}
                  className="rounded-xl btn-lime-glow px-4 py-3 text-left text-sm font-black"
                >
                  Sign out
                </button>
              </>
            ) : !authLoading ? (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMenuOpen(false)} className="rounded-xl border border-white/20 px-4 py-3 text-center text-sm font-bold hover:bg-white/10">
                  Sign in
                </Link>
                <Link href="/register" onClick={() => setMenuOpen(false)} className="rounded-xl btn-lime-glow px-4 py-3 text-center text-sm font-black">
                  Join market
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </header>
  );
}
