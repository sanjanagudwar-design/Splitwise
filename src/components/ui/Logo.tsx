import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: { box: 'w-7 h-7 rounded-lg', icon: 'w-4 h-4', text: 'text-lg', badge: 'text-[9px]' },
    md: { box: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5', text: 'text-xl', badge: 'text-[10px]' },
    lg: { box: 'w-12 h-12 rounded-2xl', icon: 'w-6 h-6', text: 'text-2xl', badge: 'text-xs' },
    xl: { box: 'w-16 h-16 rounded-3xl', icon: 'w-8 h-8', text: 'text-3xl', badge: 'text-sm' },
  };

  const current = sizeMap[size];

  return (
    <div className={`flex items-center gap-3 font-bold select-none group cursor-pointer ${className}`}>
      {/* Brandmark Emblem */}
      <div
        className={`${current.box} relative flex items-center justify-center shadow-md transition-all duration-300 group-hover:scale-105 group-hover:shadow-lg`}
        style={{
          background: 'linear-gradient(135deg, #127475 0%, #0E9594 50%, #562C2C 100%)',
        }}
      >
        {/* Subtle inner gloss highlight */}
        <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/20 to-transparent pointer-events-none" />

        {/* Dynamic Dual Balance Vector Mark */}
        <svg
          className={`${current.icon} text-white transition-transform duration-300 group-hover:rotate-6`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Top balance pill bar with coin notch */}
          <path d="M5 8h14" stroke="#F5DFBB" strokeWidth="2.75" />
          {/* Bottom balance pill bar */}
          <path d="M5 16h14" stroke="#FFFFFF" strokeWidth="2.75" />
          {/* Center equilibrium fulcrum dot */}
          <circle cx="12" cy="12" r="1.5" fill="#F2542D" stroke="none" />
        </svg>

        {/* Warm accent glow dot */}
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#F2542D] ring-2 ring-card animate-pulse" />
      </div>

      {/* Typography with Persimmon Accent Dot */}
      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-baseline">
            <span className={`${current.text} font-black text-text tracking-tight font-sans`}>
              Evenly
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2542D] ml-0.5 inline-block" />
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-muted mt-0.5">
            Smart Splits
          </span>
        </div>
      )}
    </div>
  );
};
