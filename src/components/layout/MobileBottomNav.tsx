import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Users,
  ArrowRightLeft,
  History,
  PieChart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const MobileBottomNav: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return null;

  const tabs = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/groups', label: t('nav.groups'), icon: Users },
    { to: '/settle-up', label: t('nav.settleUp'), icon: ArrowRightLeft, highlight: true },
    { to: '/history', label: t('nav.history'), icon: History },
    { to: '/insights', label: t('nav.insights'), icon: PieChart },
  ];

  return (
    <nav
      aria-label="Android bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-16 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            location.pathname === tab.to ||
            (tab.to === '/groups' && location.pathname.startsWith('/group/'));

          return (
            <Link
              key={tab.to}
              to={tab.to}
              className="flex flex-col items-center justify-center gap-1 relative py-1.5 transition-colors"
            >
              <div
                className={`px-3 py-1 rounded-full transition-all flex items-center justify-center ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : tab.highlight
                    ? 'bg-accent/10 text-accent'
                    : 'text-muted'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`text-[10px] font-bold truncate max-w-[64px] ${
                  isActive ? 'text-primary' : 'text-muted'
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
