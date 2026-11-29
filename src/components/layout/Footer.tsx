import React from 'react';
import { useTranslation } from 'react-i18next';
import { Logo } from '../ui/Logo';
import { Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-border bg-card/60 transition-colors py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Logo size="sm" showText={false} />
          <div>
            <p className="text-sm font-bold text-text">{t('brand.name')}</p>
            <p className="text-xs text-muted">{t('brand.tagline')}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted">
          <span>Crafted with</span>
          <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
          <span>for seamless Indian bill splitting</span>
        </div>

        <div className="text-xs text-muted">
          &copy; {new Date().getFullYear()} Evenly Inc. All rights reserved.
        </div>
      </div>
    </footer>
  );
};
