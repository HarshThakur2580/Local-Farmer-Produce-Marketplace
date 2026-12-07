'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

const links = [
  { label: 'Market', href: '/products' },
  { label: 'Growers', href: '/farmers' },
  { label: 'Our story', href: '/about' },
  { label: 'Sign in', href: '/login' },
];

export default function Footer() {
  const footerRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const revealClass = (delay) =>
    `transition-all duration-700 ease-out ${delay} ${
      inView ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
    }`;

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden mt-auto bg-[#032515] px-4 py-16 text-white sm:py-20 border-t border-white/10"
    >
      {/* Top-down emerald & lime radial spotlight layers */}
      <div className="footer-spotlight-cone" aria-hidden="true" />
      <div className="footer-spotlight-hotspot" aria-hidden="true" />
      <div
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-28 h-[2px] rounded-full bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_18px_4px_rgba(220,252,231,0.9)]"
        aria-hidden="true"
      />

      <div className="section-wrap relative z-10">
        <div className="grid lg:grid-cols-[1.2fr_0.8fr] gap-12 items-end border-b border-white/15 pb-14">
          <div className={revealClass('delay-0')}>
            <div className="flex items-center gap-3">
              <span className="brand-mark shadow-[0_0_16px_rgba(121,232,126,0.35)]">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M5 19C7 11 12 6 20 4c-1 8-6 13-14 15" />
                  <path d="M7 16c3-1 6-3 9-7" />
                </svg>
              </span>
              <p className="text-xl font-black tracking-[-0.04em] drop-shadow-[0_2px_10px_rgba(3,37,21,0.5)]">
                Farm Fresh <span className="text-[#79e87e] font-medium">Market</span>
              </p>
            </div>
            <h2 className="section-title mt-8 max-w-3xl text-white drop-shadow-[0_4px_18px_rgba(3,37,21,0.45)]">
              Closer to the farm. Better at the table.
            </h2>
          </div>

          <div className={`lg:justify-self-end ${revealClass('delay-150')}`}>
            <p className="max-w-md text-white/80 leading-relaxed drop-shadow-[0_2px_10px_rgba(3,37,21,0.45)]">
              A community marketplace where local farmers control what they publish and customers shop from real, current listings.
            </p>
            <Link
              href="/register"
              className="btn-primary mt-6 shadow-[0_0_24px_rgba(134,239,172,0.4)] hover:shadow-[0_0_32px_rgba(134,239,172,0.62)]"
            >
              Create your account
            </Link>
          </div>
        </div>

        <div className={`pt-8 flex flex-col md:flex-row md:items-center justify-between gap-6 ${revealClass('delay-300')}`}>
          <nav className="flex flex-wrap gap-x-6 gap-y-3" aria-label="Footer navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-bold text-white/75 hover:text-[#79e87e] transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <Link href="/admin" className="text-sm font-bold text-white/75 hover:text-[#79e87e] transition-colors">
              Admin
            </Link>
          </nav>
          <p className="text-sm text-white/60">© 2026 Farm Fresh Market. Built for local food communities.</p>
        </div>
      </div>
    </footer>
  );
}
