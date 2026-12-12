import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import {
  User as UserIcon,
  QrCode,
  Globe,
  Palette,
  CheckCircle,
  Save,
  AlertCircle,
  LayoutDashboard,
  Receipt,
  PieChart,
  ArrowRightLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const ProfilePage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [upiId, setUpiId] = useState(user?.upiId || '');
  const [selectedLanguage, setSelectedLanguage] = useState(i18n.language);
  const [selectedTheme, setSelectedTheme] = useState(theme);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [upiError, setUpiError] = useState<string | null>(null);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanUpi = upiId.trim();
    if (!cleanName) return;

    if (cleanUpi && !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(cleanUpi)) {
      setUpiError('Please enter a valid UPI ID (e.g. name@okaxis or name@oksbi).');
      return;
    }

    setUpiError(null);
    updateUser({
      name: cleanName,
      upiId: cleanUpi || undefined,
    });

    if (selectedLanguage !== i18n.language) {
      i18n.changeLanguage(selectedLanguage);
    }

    if (selectedTheme !== theme) {
      setTheme(selectedTheme);
    }

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div>
      {/* Flush Splitwise Account Header Band */}
      <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border">
        <h1 className="text-xl font-bold text-text tracking-tight flex items-center gap-2">
          <UserIcon className="w-5 h-5 text-primary" />
          <span>{t('profile.title')}</span>
        </h1>
        <p className="text-xs text-muted mt-0.5">{t('profile.subtitle')}</p>
      </div>

      <div className="p-4 space-y-4">
        {/* Android Quick Navigation Cards inside Account Tab */}
        <div className="md:hidden grid grid-cols-2 gap-2.5">
          <Link
            to="/dashboard"
            className="p-3 rounded-xl bg-card border border-border flex items-center gap-2 text-xs font-bold text-text"
          >
            <LayoutDashboard className="w-4 h-4 text-primary" />
            <span>Dashboard</span>
          </Link>
          <Link
            to="/settle-up"
            className="p-3 rounded-xl bg-card border border-border flex items-center gap-2 text-xs font-bold text-text"
          >
            <ArrowRightLeft className="w-4 h-4 text-accent" />
            <span>UPI Settle Up</span>
          </Link>
          <Link
            to="/expenses"
            className="p-3 rounded-xl bg-card border border-border flex items-center gap-2 text-xs font-bold text-text"
          >
            <Receipt className="w-4 h-4 text-primary" />
            <span>All expenses</span>
          </Link>
          <Link
            to="/insights"
            className="p-3 rounded-xl bg-card border border-border flex items-center gap-2 text-xs font-bold text-text"
          >
            <PieChart className="w-4 h-4 text-primary" />
            <span>Charts &amp; totals</span>
          </Link>
        </div>

        {savedSuccess && (
          <div className="p-3 rounded-[4px] bg-owed/15 border border-owed/30 text-owed text-xs font-bold flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            <span>{t('profile.savedSuccess')}</span>
          </div>
        )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Details Card */}
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-4">
          <h2 className="text-base font-bold text-text flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-primary" />
            <span>{t('profile.personalInfo')}</span>
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1">
                {t('profile.name')}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1">
                {t('profile.email')}
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg/50 text-muted text-sm cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-accent" />
                <span>{t('profile.upiId')}</span>
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => {
                  setUpiId(e.target.value);
                  if (upiError) setUpiError(null);
                }}
                placeholder={t('profile.upiPlaceholder')}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              {upiError ? (
                <p className="text-xs text-danger mt-1 flex items-center gap-1 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{upiError}</span>
                </p>
              ) : (
                <p className="text-xs text-muted mt-1">{t('profile.upiHelp')}</p>
              )}
            </div>
          </div>
        </div>

        {/* Display & Language Preferences Card */}
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-4">
          <h2 className="text-base font-bold text-text flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            <span>{t('profile.preferences')}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Language Selection */}
            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-muted" />
                <span>{t('profile.language')}</span>
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="en">English</option>
                <option value="mr">मराठी (Marathi)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </select>
            </div>

            {/* Theme Selection */}
            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-muted" />
                <span>{t('profile.theme')}</span>
              </label>
              <select
                value={selectedTheme}
                onChange={(e) => setSelectedTheme(e.target.value as 'light' | 'dark' | 'system')}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="system">{t('profile.themeSystem')}</option>
                <option value="light">{t('profile.themeLight')}</option>
                <option value="dark">{t('profile.themeDark')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end">
          <button
            type="submit"
            className="btn-primary text-sm font-bold flex items-center gap-2 !py-2.5 !px-6 shadow-md"
          >
            <Save className="w-4 h-4" />
            <span>{t('profile.saveChanges')}</span>
          </button>
        </div>
      </form>
      </div>
    </div>
  );
};
