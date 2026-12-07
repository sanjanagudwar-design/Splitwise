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
  ChevronDown,
  Receipt,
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
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [phoneViewOpen, setPhoneViewOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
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

  const mobileLinks = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/groups', label: t('nav.groups'), icon: Users },
    { to: '/friends', label: 'Friends', icon: UserIcon },
    { to: '/expenses', label: 'All expenses', icon: Receipt },
    { to: '/settle-up', label: t('nav.settleUp'), icon: ArrowRightLeft },
    { to: '/history', label: t('nav.history'), icon: History },
    { to: '/insights', label: t('nav.insights'), icon: PieChart },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
    setUserMenuOpen(false);
  };

  // Authenticated: Exact Splitwise slim solid teal top bar (aligned with max-w-5xl workspace)
  if (isAuthenticated && user) {
    return (
      <header className="sticky top-0 z-40 w-full bg-[#0F766E] text-white border-b border-[#0B5A54] shadow-sm">
        <div className="max-w-[980px] mx-auto px-3 sm:px-4 h-12 flex items-center justify-between">
          {/* Far Left: Brand Logo (links back to Dashboard) */}
          <Link to="/dashboard" className="flex items-center shrink-0">
            <Logo size="sm" variant="light" showTagline={false} />
          </Link>

          {/* Far Right: Phone View, Language, Theme & User Dropdown */}
          <div className="flex items-center gap-2" id="tour-lang-toggle">
            {!inPhonePreview && (
              <button
                type="button"
                onClick={() => setPhoneViewOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition-colors"
                title="Open Android Phone View"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Phone View</span>
              </button>
            )}
            <LanguageSelector compact variant="brand" />
            <ThemeToggle variant="brand" />

            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-white/15 transition-colors focus:outline-none"
                aria-label="User profile menu"
              >
                {user.avatarUrl && !avatarFailed ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    onError={() => setAvatarFailed(true)}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full border border-white/40 object-cover"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-white/20 border border-white/40 text-white text-[10px] font-bold flex items-center justify-center uppercase">
                    {user.name.slice(0, 2)}
                  </div>
                )}
                <span className="hidden sm:inline text-xs font-semibold text-white max-w-[110px] truncate">
                  {user.name}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-white/80" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl bg-card border border-border shadow-lg py-1.5 z-50 text-text">
                  <div className="px-3.5 py-2 border-b border-border">
                    <p className="text-[11px] text-muted truncate">{user.email}</p>
                    <p className="text-[11px] font-mono font-semibold text-text mt-0.5 truncate">
                      {user.upiId || 'No UPI ID'}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-text hover:bg-bg"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-muted" />
                    <span>Your account</span>
                  </Link>
                  <Link
                    to="/groups"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-text hover:bg-bg"
                  >
                    <Users className="w-3.5 h-3.5 text-muted" />
                    <span>Create / manage groups</span>
                  </Link>
                  <Link
                    to="/settle-up"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-text hover:bg-bg"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-muted" />
                    <span>UPI Settle Up</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-danger hover:bg-danger/10 text-left border-t border-border mt-1 pt-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t('nav.logout')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Drawer Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 rounded-md text-white hover:bg-white/15 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/15 bg-card text-text px-3 pt-2 pb-3 space-y-1 shadow-lg">
            {mobileLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-semibold ${
                    isActive ? 'bg-primary/10 text-primary' : 'text-text hover:bg-bg'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
            <div className="pt-2 border-t border-border flex items-center justify-between">
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm font-semibold text-text"
              >
                <UserIcon className="w-4 h-4" />
                <span>Your account</span>
              </Link>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-danger"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        )}

        {!inPhonePreview && phoneViewOpen && (
          <PhoneViewModal isOpen={phoneViewOpen} onClose={() => setPhoneViewOpen(false)} />
        )}
      </header>
    );
  }

  // Unauthenticated Landing Header
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-card/90 backdrop-blur-xl transition-colors shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Logo size="md" />
        </Link>

        <div className="flex items-center gap-2.5">
          {!inPhonePreview && (
            <button
              type="button"
              onClick={() => setPhoneViewOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-bg hover:bg-card hover:border-primary/40 text-xs font-bold text-text transition-colors shadow-sm"
              title="Open Android Phone View"
            >
              <Smartphone className="w-3.5 h-3.5 text-primary" />
              <span>Phone View</span>
            </button>
          )}
          <LanguageSelector compact />
          <ThemeToggle />
          <Link
            to="/login"
            className="text-xs sm:text-sm font-bold text-[#0F766E] hover:underline px-2 py-1.5"
          >
            {t('nav.login')}
          </Link>
          <Link to="/signup" className="btn-primary text-xs sm:text-sm !py-1.5 !px-3.5">
            {t('nav.signup')}
          </Link>
        </div>
      </div>

      {!inPhonePreview && phoneViewOpen && (
        <PhoneViewModal isOpen={phoneViewOpen} onClose={() => setPhoneViewOpen(false)} />
      )}
    </header>
  );
};
