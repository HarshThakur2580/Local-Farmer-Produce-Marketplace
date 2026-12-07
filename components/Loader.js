/*
 * From Uiverse.io by Pradeepsaranbishnoi - https://uiverse.io/Pradeepsaranbishnoi/tall-fish-38
 * MIT License, Copyright (c) Pradeepsaranbishnoi (Pradeep Saran)
 */

export default function Loader({
  text = '',
  fullScreen = false,
  dark = false,
  compact = false,
  className = '',
}) {
  const hand = (
    <div
      className={compact ? 'inline-flex items-center justify-center scale-[0.65] origin-center my-1' : 'inline-flex items-center justify-center my-3'}
      role="status"
      aria-label={text || 'Loading'}
    >
      <div className="uiverse-hand-loader">
        <div className="uiverse-hand-finger" />
        <div className="uiverse-hand-finger" />
        <div className="uiverse-hand-finger" />
        <div className="uiverse-hand-finger" />
        <div className="uiverse-hand-palm" />
        <div className="uiverse-hand-thumb" />
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className={`min-h-screen grid place-items-center px-4 ${
          dark ? 'bg-[#032515] text-white' : 'bg-[#f7f6ee] text-[#10251a]'
        } ${className}`}
      >
        <div className="flex flex-col items-center text-center">
          {hand}
          {text && (
            <p
              className={`mt-6 text-xs font-extrabold uppercase tracking-[0.16em] ${
                dark ? 'text-white/65' : 'text-[#40564a]'
              }`}
            >
              {text}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-6' : 'py-16'
      } ${className}`}
    >
      {hand}
      {text && (
        <p
          className={`${compact ? 'mt-2 text-xs' : 'mt-5 text-sm'} font-medium ${
            dark ? 'text-white/70' : 'text-[#607068]'
          }`}
        >
          {text}
        </p>
      )}
    </div>
  );
}
