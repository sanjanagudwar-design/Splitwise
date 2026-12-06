import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, ChevronDown } from 'lucide-react';

const languages = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'mr', label: 'मराठी', short: 'मराठी' },
  { code: 'hi', label: 'हिन्दी', short: 'हिन्दी' },
];

export const LanguageSelector: React.FC<{ compact?: boolean; variant?: 'default' | 'brand' }> = ({
  compact = false,
  variant = 'default',
}) => {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentLang = languages.find((l) => l.code === i18n.language) || languages[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const changeLanguage = (code: string) => {
    i18n.changeLanguage(code);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={
          variant === 'brand'
            ? 'flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white transition-colors text-xs font-semibold focus:outline-none'
            : 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-text hover:bg-bg transition-colors text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/40 shadow-sm'
        }
        aria-label="Select language"
      >
        <Globe className={`w-3.5 h-3.5 ${variant === 'brand' ? 'text-white/90' : 'text-muted'}`} />
        <span>{compact ? currentLang.short : currentLang.label}</span>
        <ChevronDown className={`w-3 h-3 opacity-80 ${variant === 'brand' ? 'text-white' : 'text-muted'}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-36 rounded-2xl bg-card border border-border shadow-lg py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => changeLanguage(lang.code)}
              className={`w-full text-left px-3.5 py-2 text-sm transition-colors flex items-center justify-between ${
                i18n.language === lang.code
                  ? 'bg-primary/10 text-primary font-semibold'
                  : 'text-text hover:bg-bg'
              }`}
            >
              <span>{lang.label}</span>
              {i18n.language === lang.code && (
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
