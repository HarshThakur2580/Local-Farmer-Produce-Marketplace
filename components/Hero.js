import Image from 'next/image';
import Link from 'next/link';
import Icon from '@/components/Icon';

/* Coordinates aligned to the 64px hero grid intersections */
const GRID_NODES = [
  { x: 128, y: 64, delay: '0s', dur: '4.6s' },
  { x: 320, y: 128, delay: '0.9s', dur: '5.4s' },
  { x: 576, y: 64, delay: '1.7s', dur: '4.9s' },
  { x: 832, y: 128, delay: '0.4s', dur: '5.8s' },
  { x: 1088, y: 64, delay: '2.1s', dur: '4.5s' },
  { x: 1280, y: 192, delay: '1.2s', dur: '5.2s' },
  { x: 192, y: 256, delay: '2.5s', dur: '6.0s' },
  { x: 448, y: 320, delay: '0.6s', dur: '4.7s' },
  { x: 768, y: 256, delay: '1.9s', dur: '5.5s' },
  { x: 960, y: 384, delay: '1.1s', dur: '4.8s' },
  { x: 1216, y: 384, delay: '2.8s', dur: '5.6s' },
  { x: 128, y: 512, delay: '1.5s', dur: '5.1s' },
  { x: 512, y: 576, delay: '0.3s', dur: '5.9s' },
  { x: 1024, y: 640, delay: '2.2s', dur: '4.6s' },
];

const AMBIENT_PARTICLES = [
  { left: '14%', top: '24%', delay: '0.2s', dur: '7.5s' },
  { left: '36%', top: '16%', delay: '1.4s', dur: '6.8s' },
  { left: '62%', top: '22%', delay: '0.8s', dur: '8.2s' },
  { left: '84%', top: '18%', delay: '2.1s', dur: '7.1s' },
  { left: '26%', top: '68%', delay: '1.1s', dur: '8.5s' },
  { left: '72%', top: '52%', delay: '0.5s', dur: '6.6s' },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#032515] text-white px-4 pt-12 pb-20 sm:pt-16 lg:pt-20 lg:pb-28">
      {/* Luminous grid line overlay + subtle glowing intersection nodes */}
      <div className="pointer-events-none absolute inset-0 hero-luminous-grid" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {GRID_NODES.map((node, index) => (
          <span
            key={index}
            className="hero-grid-node"
            style={{
              left: `${node.x}px`,
              top: `${node.y}px`,
              '--node-delay': node.delay,
              '--node-dur': node.dur,
            }}
          />
        ))}
        {AMBIENT_PARTICLES.map((particle, index) => (
          <span
            key={index}
            className="hero-ambient-particle"
            style={{
              left: particle.left,
              top: particle.top,
              '--particle-delay': particle.delay,
              '--particle-dur': particle.dur,
            }}
          />
        ))}
      </div>

      <div className="section-wrap relative z-10">
        <div className="max-w-5xl">
          <span
            className="eyebrow text-[#79e87e] animate-fade-up"
            style={{ animationDelay: '40ms' }}
          >
            Grown nearby · shared locally
          </span>

          <h1 className="display-title mt-8">
            <span
              className="block text-[#f4511e] animate-fade-up"
              style={{ animationDelay: '120ms' }}
            >
              Good food.
            </span>
            <span
              className="block text-[#f4511e] animate-fade-up"
              style={{ animationDelay: '200ms' }}
            >
              Real growers.
            </span>
            <span
              className="block text-[#79e87e] animate-fade-up"
              style={{ animationDelay: '280ms' }}
            >
              One market.
            </span>
          </h1>

          <p
            className="mt-8 max-w-xl text-lg sm:text-xl leading-relaxed text-white/75 animate-fade-up"
            style={{ animationDelay: '360ms' }}
          >
            Meet the people growing your food and buy seasonal products directly from farms in your community.
          </p>

          <div
            className="mt-8 flex flex-wrap gap-3 animate-fade-up"
            style={{ animationDelay: '440ms' }}
          >
            <Link
              href="/products"
              className="group btn-primary gap-2 shadow-[0_0_24px_rgba(134,239,172,0.45)] hover:-translate-y-0.5 hover:shadow-[0_0_32px_rgba(134,239,172,0.65)] transition-all duration-200"
            >
              <span>Explore the market</span>
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </Link>

            <Link
              href="/register"
              className="btn-secondary text-white border-white/35 hover:bg-[#79e87e]/15 hover:border-[#86efac]/75 hover:text-[#ecfdf5] hover:-translate-y-0.5 transition-all duration-200"
            >
              Join as a grower
            </Link>
          </div>
        </div>

        <div className="mt-14 grid lg:grid-cols-[0.8fr_1.2fr] gap-6 lg:gap-12 items-end">
          <div className="lg:pb-8 animate-fade-up" style={{ animationDelay: '500ms' }}>
            <p className="text-2xl sm:text-3xl font-black tracking-[-0.035em] leading-tight max-w-lg">
              Fresh harvests, honest prices, and a shorter journey from soil to table.
            </p>
            <div className="grid grid-cols-3 gap-3 mt-8 max-w-lg">
              {[
                ['Direct', 'from farms'],
                ['Seasonal', 'by nature'],
                ['Local', 'by choice'],
              ].map(([value, label]) => (
                <div key={value} className="border-t border-white/20 pt-3">
                  <p className="font-black text-[#79e87e]">{value}</p>
                  <p className="text-xs text-white/55 mt-1">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Frosted Glass Bezel & Diffused Lime Underglow */}
          <div className="relative animate-fade-up" style={{ animationDelay: '560ms' }}>
            {/* Soft diffused lime-green radial underglow behind the bezel */}
            <div
              className="pointer-events-none absolute -inset-6 rounded-[3.5rem] blur-2xl opacity-90"
              style={{
                background:
                  'radial-gradient(ellipse at 52% 55%, rgba(134, 239, 172, 0.34) 0%, rgba(74, 222, 128, 0.14) 46%, transparent 74%)',
              }}
              aria-hidden="true"
            />

            {/* Frosted glass outer bezel frame */}
            <div className="relative p-2.5 sm:p-3 rounded-[3.1rem] bg-white/10 backdrop-blur-md border border-white/20 shadow-[0_28px_70px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.38)]">
              {/* Top-left bright specular glass highlight */}
              <div
                className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-white/75 via-white/30 to-transparent"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -top-px -left-px w-44 h-24 rounded-tl-[3.1rem] bg-gradient-to-br from-white/30 via-white/5 to-transparent opacity-80"
                aria-hidden="true"
              />

              <div className="relative min-h-[22rem] sm:min-h-[30rem] overflow-hidden rounded-[2.5rem] border border-white/15">
                <Image
                  src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1500&q=88"
                  alt="A vibrant local product market"
                  fill
                  priority
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#032515]/65 via-transparent to-transparent" />
                <div className="absolute left-5 bottom-5 right-5 flex items-end justify-between gap-4">
                  <p className="max-w-sm text-sm font-semibold text-white/90">
                    A marketplace shaped by the seasons and the people who grow through them.
                  </p>
                  <span
                    className="shrink-0 w-14 h-14 rounded-full bg-[#f4511e] grid place-items-center shadow-[0_8px_24px_rgba(244,81,30,0.4)]"
                    aria-hidden="true"
                  >
                    <Icon name="arrowUpRight" className="w-6 h-6" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
