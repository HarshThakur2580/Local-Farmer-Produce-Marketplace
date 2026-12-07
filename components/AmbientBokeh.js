export default function AmbientBokeh() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      {/* Subtle organic dot texture */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(rgba(121, 232, 126, 0.9) 0.75px, transparent 0.75px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Top-left luminous lime-green ambient orb */}
      <div
        className="absolute -top-24 -left-24 w-[28rem] h-[28rem] sm:w-[34rem] sm:h-[34rem] rounded-full blur-[110px] animate-orb-emerald"
        style={{
          background:
            'radial-gradient(circle, rgba(121, 232, 126, 0.28) 0%, rgba(52, 211, 153, 0.12) 48%, transparent 74%)',
        }}
      />

      {/* Center bridge emerald-lime glow directly behind split glass cards */}
      <div
        className="absolute top-[28%] left-[44%] -translate-x-1/2 w-[24rem] h-[24rem] sm:w-[30rem] sm:h-[30rem] rounded-full blur-[105px] animate-orb-soft"
        style={{
          background:
            'radial-gradient(circle, rgba(121, 232, 126, 0.22) 0%, rgba(16, 185, 129, 0.1) 52%, transparent 75%)',
        }}
      />

      {/* Lower-left warm harvest amber bokeh orb */}
      <div
        className="absolute bottom-[-8%] left-[8%] w-[24rem] h-[24rem] sm:w-[30rem] sm:h-[30rem] rounded-full blur-[115px] animate-orb-warm"
        style={{
          background:
            'radial-gradient(circle, rgba(245, 158, 11, 0.22) 0%, rgba(244, 114, 48, 0.11) 48%, transparent 74%)',
        }}
      />

      {/* Top-right warm golden sunlight bokeh orb */}
      <div
        className="absolute top-[6%] right-[4%] w-[22rem] h-[22rem] sm:w-[28rem] sm:h-[28rem] rounded-full blur-[105px] animate-orb-warm"
        style={{
          background:
            'radial-gradient(circle, rgba(251, 191, 36, 0.18) 0%, rgba(121, 232, 126, 0.1) 55%, transparent 76%)',
        }}
      />

      {/* Bottom-right soft lime bokeh orb */}
      <div
        className="absolute -bottom-24 right-[10%] w-[24rem] h-[24rem] sm:w-[30rem] sm:h-[30rem] rounded-full blur-[110px] animate-orb-emerald"
        style={{
          background:
            'radial-gradient(circle, rgba(121, 232, 126, 0.22) 0%, rgba(22, 163, 74, 0.1) 50%, transparent 74%)',
        }}
      />

      {/* Smaller crisp layered bokeh spheres behind glass edges */}
      <div className="absolute top-[22%] left-[18%] w-36 h-36 rounded-full bg-[#79e87e]/25 blur-[42px] animate-orb-soft" />
      <div className="absolute bottom-[24%] left-[42%] w-32 h-32 rounded-full bg-amber-300/20 blur-[44px] animate-orb-warm" />
      <div className="absolute top-[52%] right-[16%] w-28 h-28 rounded-full bg-[#79e87e]/20 blur-[38px] animate-orb-emerald" />
    </div>
  );
}
