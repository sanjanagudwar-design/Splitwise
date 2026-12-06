import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
  variant?: 'light' | 'dark' | 'auto'; // 'light' means placed on dark bg (so text is light/white)
  textColor?: string;
  taglineColor?: string;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  showTagline = true,
  className = '',
  variant = 'auto',
  textColor,
  taglineColor,
}) => {
  const sizeMap = {
    sm: { box: 'w-8 h-8 rounded-xl text-sm', text: 'text-lg', badge: 'text-[9px]' },
    md: { box: 'w-10 h-10 rounded-2xl text-xl', text: 'text-xl', badge: 'text-[10px]' },
    lg: { box: 'w-12 h-12 rounded-2xl text-2xl', text: 'text-2xl', badge: 'text-xs' },
    xl: { box: 'w-16 h-16 rounded-[1.75rem] text-3xl', text: 'text-3xl', badge: 'text-sm' },
  };

  const current = sizeMap[size];

  // Determine text color based on variant or explicit prop
  const computedTextColor = textColor
    ? textColor
    : variant === 'light'
    ? 'text-white'
    : 'text-text';

  const computedTaglineColor = taglineColor
    ? taglineColor
    : variant === 'light'
    ? 'text-emerald-300'
    : 'text-[#0F766E]';

  return (
    <div className={`flex items-center gap-3 font-bold select-none group cursor-pointer ${className}`}>
      {/* Brandmark Emblem - Solid Emerald with White Balance Bars & Coral Equilibrium Dot */}
      <div
        className={`${current.box} relative flex items-center justify-center font-black text-white shadow-md transition-all duration-300 group-hover:scale-105 shrink-0 overflow-hidden bg-[#0F766E] border border-emerald-500/30`}
      >
        {/* Subtle inner highlight */}
        <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />

        {/* Dynamic Dual Balance Vector Mark */}
        <svg
          className="w-5 h-5 text-white transition-transform duration-300 group-hover:scale-110"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Top balance pill bar */}
          <path d="M5 8h14" stroke="#FFFFFF" strokeWidth="2.75" />
          {/* Bottom balance pill bar */}
          <path d="M5 16h14" stroke="#FFFFFF" strokeWidth="2.75" />
          {/* Center equilibrium fulcrum dot in vibrant solid coral */}
          <circle cx="12" cy="12" r="2" fill="#EA580C" stroke="#FFFFFF" strokeWidth="1" />
        </svg>

        {/* Coral accent dot */}
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#EA580C] ring-2 ring-emerald-900 shadow-sm" />
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`${current.text} font-black ${computedTextColor} tracking-tight font-sans`}>
              Evenly
            </span>
            <span className="w-2 h-2 rounded-full bg-[#EA580C] inline-block shadow-xs" />
          </div>
          {showTagline && (
            <span className={`text-[10px] uppercase font-bold tracking-widest ${computedTaglineColor} mt-1`}>
              Split expenses. Stay even.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
