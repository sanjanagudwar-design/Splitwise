import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Users,
  PieChart,
  ArrowRightLeft,
  History,
  Menu,
  X,
  LogOut,
  User as UserIcon,
  Smartphone,
} from 'lucide-react';
import { Logo } from '../ui/Logo';
import { LanguageSelector } from '../ui/LanguageSelector';
import { ThemeToggle } from '../ui/ThemeToggle';
import { PhoneViewModal } from '../ui/PhoneViewModal';
import { isInsidePhonePreview } from '../../lib/phonePreview';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout, demoLogin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [phoneViewOpen, setPhoneViewOpen] = useState(false);
  const inPhonePreview = isInsidePhonePreview();
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [userMenuOpen]);

  const navLinks = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/groups', label: t('nav.groups'), icon: Users },
    { to: '/friends', label: 'Friends', icon: UserIcon },
    { to: '/settle-up', label: t('nav.settleUp'), icon: ArrowRightLeft },
    { to: '/history', label: t('nav.history'), icon: History },
    { to: '/insights', label: t('nav.insights'), icon: PieChart },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
    setUserMenuOpen(false);
  };

  const handleDemoClick = () => {
    demoLogin();
    navigate('/dashboard');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-card/90 backdrop-blur-xl transition-colors shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2">
          <Logo size="md" />
        </Link>

        {/* Desktop Nav Links */}
        {isAuthenticated && (
          <nav className="hidden md:flex items-center gap-1.5 p-1 rounded-2xl bg-bg/80 border border-border/60">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  id={link.to === '/settle-up' ? 'tour-settle-link' : undefined}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-card text-primary shadow-sm ring-1 ring-primary/25 font-bold'
                      : 'text-muted hover:text-text hover:bg-card/50'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-primary' : 'text-muted'}`} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Action Icons: Phone View, Language, Theme, User / Auth buttons */}
        <div className="flex items-center gap-2.5" id="tour-lang-toggle">
          {!inPhonePreview && (
            <button
              type="button"
              onClick={() => setPhoneViewOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-bg hover:bg-card hover:border-primary/40 text-xs font-bold text-text transition-colors shadow-sm"
              title="Open Android Phone View"
              aria-label="Open Android Phone View"
            >
              <Smartphone className="w-3.5 h-3.5 text-primary" />
              <span>Phone View</span>
            </button>
          )}
          <LanguageSelector compact />
          <ThemeToggle />

          {isAuthenticated && user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1 pl-2 pr-2.5 rounded-full border border-border hover:bg-bg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40"
                aria-label="User profile menu"
              >
                <div
                  className={`w-7 h-7 rounded-full ${user.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase shadow-sm`}
                >
                  {user.name.slice(0, 2)}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-text max-w-[100px] truncate">
                  {user.name}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-card border border-border shadow-lg py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-border">
                    <p className="text-xs text-muted truncate">{user.email}</p>
                    <p className="text-xs font-medium text-text mt-0.5">{user.upiId || 'No UPI ID'}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-text hover:bg-bg transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-muted" />
                    <span>{t('nav.profile')}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger/10 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t('nav.logout')}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={handleDemoClick}
                className="hidden sm:inline-flex items-center text-xs font-semibold px-3 py-1.5 rounded-xl border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
              >
                {t('nav.demo')}
              </button>
              <Link
                to="/login"
                className="btn-primary text-xs sm:text-sm !py-1.5 !px-3.5"
              >
                {t('nav.login')}
              </Link>
            </div>
          )}

          {/* Mobile hamburger menu toggle */}
          {isAuthenticated && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-muted hover:text-text hover:bg-bg focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav dropdown */}
      {isAuthenticated && mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 pt-2 pb-4 space-y-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-primary/10 text-primary font-semibold'
                    : 'text-text hover:bg-bg'
                }`}
              >
                <Icon className="w-5 h-5 text-muted" />
                <span>{link.label}</span>
              </Link>
            );
          })}
          <div className="pt-2 border-t border-border">
            <Link
              to="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-base font-medium text-text hover:bg-bg"
            >
              <UserIcon className="w-5 h-5 text-muted" />
              <span>{t('nav.profile')}</span>
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-base font-medium text-danger hover:bg-danger/10 text-left"
            >
              <LogOut className="w-5 h-5" />
              <span>{t('nav.logout')}</span>
            </button>
          </div>
        </div>
      )}

      {!inPhonePreview && phoneViewOpen && (
        <PhoneViewModal
          isOpen={phoneViewOpen}
          onClose={() => setPhoneViewOpen(false)}
        />
      )}
    </header>
  );
};
