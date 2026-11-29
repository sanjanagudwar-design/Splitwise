import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: 'w-7 h-7 text-xs rounded-lg',
    md: 'w-9 h-9 text-base rounded-xl',
    lg: 'w-12 h-12 text-xl rounded-2xl',
  };

  const lineHeights = {
    sm: 'h-0.5 w-3.5',
    md: 'h-1 w-4.5',
    lg: 'h-1.5 w-6',
  };

  return (
    <div className={`flex items-center gap-2.5 font-bold tracking-tight select-none ${className}`}>
      <div
        className={`${sizeMap[size]} bg-primary flex flex-col items-center justify-center gap-1 shadow-sm transition-transform duration-200 hover:scale-105`}
        title="Evenly Logo"
      >
        <span className={`bg-white rounded-full ${lineHeights[size]}`} />
        <span className={`bg-white rounded-full ${lineHeights[size]}`} />
      </div>
      {showText && (
        <span className="font-extrabold text-text text-xl tracking-tight">
          Evenly
        </span>
      )}
    </div>
  );
};
