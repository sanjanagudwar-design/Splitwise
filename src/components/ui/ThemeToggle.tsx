import React from 'react';
import { Sun, Moon, Laptop } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle: React.FC<{ compact?: boolean; variant?: 'default' | 'brand' }> = ({
  variant = 'default',
}) => {
  const { theme, setTheme } = useTheme();

  const cycleTheme = () => {
    if (theme === 'light') setTheme('dark');
    else if (theme === 'dark') setTheme('system');
    else setTheme('light');
  };

  const getIcon = () => {
    if (variant === 'brand') {
      if (theme === 'light') return <Sun className="w-3.5 h-3.5 text-amber-200" />;
      if (theme === 'dark') return <Moon className="w-3.5 h-3.5 text-emerald-200" />;
      return <Laptop className="w-3.5 h-3.5 text-white/90" />;
    }
    if (theme === 'light') return <Sun className="w-4 h-4 text-amber-500" />;
    if (theme === 'dark') return <Moon className="w-4 h-4 text-primary" />;
    return <Laptop className="w-4 h-4 text-muted" />;
  };

  const getLabel = () => {
    if (theme === 'light') return 'Light';
    if (theme === 'dark') return 'Dark';
    return 'System';
  };

  return (
    <button
      onClick={cycleTheme}
      className={
        variant === 'brand'
          ? 'flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white transition-colors text-xs font-semibold focus:outline-none'
          : 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-text hover:bg-bg transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 shadow-sm'
      }
      aria-label={`Toggle theme (Current: ${getLabel()})`}
      title={`Theme: ${getLabel()} (Click to toggle)`}
    >
      {getIcon()}
      <span className="hidden sm:inline text-xs font-semibold">{getLabel()}</span>
    </button>
  );
};
