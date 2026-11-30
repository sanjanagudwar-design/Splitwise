import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: { box: 'w-8 h-8 rounded-2xl text-sm', text: 'text-lg', badge: 'text-[9px]' },
    md: { box: 'w-10 h-10 rounded-2xl text-xl', text: 'text-xl', badge: 'text-[10px]' },
    lg: { box: 'w-12 h-12 rounded-3xl text-2xl', text: 'text-2xl', badge: 'text-xs' },
    xl: { box: 'w-16 h-16 rounded-[2rem] text-3xl', text: 'text-3xl', badge: 'text-sm' },
  };

  const current = sizeMap[size];

  return (
    <div className={`flex items-center gap-3 font-bold select-none group cursor-pointer ${className}`}>
      {/* Brandmark Emblem matching user's Frambu aesthetic */}
      <div
        className={`${current.box} relative flex items-center justify-center font-black text-white shadow-lg transition-all duration-300 group-hover:scale-105 group-hover:rotate-2 shrink-0 overflow-hidden`}
        style={{
          background: 'linear-gradient(135deg, #127475 0%, #0E9594 50%, #562C2C 100%)',
          boxShadow: '0 8px 20px -4px rgba(14, 149, 148, 0.4)',
        }}
      >
        {/* Subtle inner gloss highlight */}
        <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/30 via-transparent to-black/15 pointer-events-none" />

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
          {/* Top balance pill bar with bisque tone */}
          <path d="M5 8h14" stroke="#F5DFBB" strokeWidth="2.75" />
          {/* Bottom balance pill bar */}
          <path d="M5 16h14" stroke="#FFFFFF" strokeWidth="2.75" />
          {/* Center equilibrium fulcrum dot in vibrant persimmon coral */}
          <circle cx="12" cy="12" r="1.75" fill="#F2542D" stroke="none" />
        </svg>

        {/* Coral accent glow dot */}
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#F2542D] ring-2 ring-card animate-pulse shadow-md" />
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`${current.text} font-black text-text tracking-tight font-sans`}>
              Evenly
            </span>
            <span className="w-2 h-2 rounded-full bg-[#F2542D] inline-block shadow-xs" />
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#0E9594] mt-0.5">
            Split expenses. Stay even.
          </span>
        </div>
      )}
    </div>
  );
};
