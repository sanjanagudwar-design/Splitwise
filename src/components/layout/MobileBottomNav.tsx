import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Users, User, Bell, UserCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return null;

  // Authentic Splitwise Android 4-tab layout: Groups | Friends | Activity | Account
  const tabs = [
    {
      to: '/groups',
      label: 'Groups',
      icon: Users,
      isActive:
        location.pathname === '/groups' ||
        location.pathname === '/dashboard' ||
        location.pathname.startsWith('/group/'),
    },
    {
      to: '/friends',
      label: 'Friends',
      icon: User,
      isActive:
        location.pathname === '/friends' || location.pathname.startsWith('/friend/'),
    },
    {
      to: '/history',
      label: 'Activity',
      icon: Bell,
      isActive: location.pathname === '/history' || location.pathname === '/expenses',
    },
    {
      to: '/profile',
      label: 'Account',
      icon: UserCircle,
      isActive:
        location.pathname === '/profile' ||
        location.pathname === '/insights' ||
        location.pathname === '/settle-up',
    },
  ];

  return (
    <nav
      aria-label="Android bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-16 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className="flex flex-col items-center justify-center gap-1 py-1.5 transition-colors"
            >
              <div
                className={`px-3.5 py-1 rounded-full transition-all flex items-center justify-center ${
                  tab.isActive ? 'bg-primary text-white shadow-sm' : 'text-muted'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span
                className={`text-[10px] font-bold ${
                  tab.isActive ? 'text-primary' : 'text-muted'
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
