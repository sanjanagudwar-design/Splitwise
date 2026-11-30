import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: { box: 'w-7 h-7 rounded-lg text-sm', text: 'text-lg', badge: 'text-[9px]' },
    md: { box: 'w-10 h-10 rounded-xl text-xl', text: 'text-xl', badge: 'text-[10px]' },
    lg: { box: 'w-12 h-12 rounded-2xl text-2xl', text: 'text-2xl', badge: 'text-xs' },
    xl: { box: 'w-16 h-16 rounded-3xl text-3xl', text: 'text-3xl', badge: 'text-sm' },
  };

  const current = sizeMap[size];

  return (
    <div className={`flex items-center gap-3 font-bold select-none group cursor-pointer ${className}`}>
      {/* Brandmark Emblem: '=' symbol inside rounded indigo square */}
      <div
        className={`${current.box} relative flex items-center justify-center font-black text-white shadow-md shadow-primary/30 transition-all duration-300 group-hover:scale-105 group-hover:shadow-lg group-hover:shadow-primary/50 shrink-0`}
        style={{
          background: 'linear-gradient(135deg, #4F46E5 0%, #4338CA 50%, #06B6D4 100%)',
        }}
      >
        {/* Subtle inner gloss highlight */}
        <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/30 via-transparent to-black/10 pointer-events-none" />

        {/* Clean, iconic '=' symbol */}
        <span className="relative tracking-tighter drop-shadow-sm leading-none -translate-y-0.5 select-none">
          =
        </span>

        {/* Cyan accent glow dot */}
        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent ring-2 ring-card animate-pulse shadow-sm" />
      </div>

      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1">
            <span className={`${current.text} font-black text-text tracking-tight font-sans`}>
              Evenly
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-ping inline-block" />
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-muted mt-0.5">
            Split expenses. Stay even.
          </span>
        </div>
      )}
    </div>
  );
};
