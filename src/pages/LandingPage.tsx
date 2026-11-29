import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Sparkles,
  QrCode,
  Coins,
  GitMerge,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { demoLogin } = useAuth();
  const navigate = useNavigate();

  const handleDemoClick = () => {
    demoLogin();
    navigate('/dashboard');
  };

  return (
    <div className="space-y-16 sm:space-y-24 py-6 animate-in fade-in duration-200">
      {/* HERO SECTION */}
      <div className="relative text-center max-w-3xl mx-auto space-y-6 pt-6 sm:pt-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold shadow-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Engineered for UPI & Indian currency precision</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-text tracking-tight leading-tight">
          {t('brand.tagline')}
        </h1>

        <p className="text-base sm:text-lg text-muted max-w-xl mx-auto leading-relaxed">
          {t('brand.shortDesc')}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/signup"
            className="w-full sm:w-auto btn-primary text-sm font-bold !py-3.5 !px-8 shadow-lg flex items-center justify-center gap-2"
          >
            <span>Get Started Free</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            onClick={handleDemoClick}
            className="w-full sm:w-auto py-3.5 px-8 rounded-xl border border-border bg-card hover:bg-bg text-text text-sm font-bold shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <span>{t('auth.demoButton')}</span>
          </button>
        </div>
      </div>

      {/* PRODUCT MOCKUP PREVIEW */}
      <div className="relative max-w-4xl mx-auto">
        <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-3xl blur-xl opacity-30 pointer-events-none" />
        <div className="relative rounded-3xl bg-card border border-border shadow-2xl p-4 sm:p-6 overflow-hidden">
          {/* Mock Browser Header */}
          <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-danger/80" />
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              <span className="w-3 h-3 rounded-full bg-owed/80" />
              <span className="ml-2 text-xs font-mono text-muted">https://evenly.in/dashboard</span>
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-owed/10 text-owed flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> All Settled
            </span>
          </div>

          {/* Mock Preview Content */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="p-4 rounded-2xl bg-bg border border-border">
              <span className="text-[10px] text-muted uppercase font-bold">You are owed</span>
              <p className="text-xl font-bold font-mono text-owed mt-1">+₹4,850</p>
            </div>
            <div className="p-4 rounded-2xl bg-bg border border-border">
              <span className="text-[10px] text-muted uppercase font-bold">You owe</span>
              <p className="text-xl font-bold font-mono text-owe mt-1">-₹1,450</p>
            </div>
            <div className="p-4 rounded-2xl bg-bg border border-border">
              <span className="text-[10px] text-muted uppercase font-bold">Net Balance</span>
              <p className="text-xl font-bold font-mono text-owed mt-1">+₹3,400</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-primary/5 border border-primary/15 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold">
                =
              </div>
              <div>
                <p className="text-sm font-bold text-text">Goa Trip 2026</p>
                <p className="text-xs text-muted">5 members • 4 expenses • Simplified UPI</p>
              </div>
            </div>
            <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1.5 rounded-xl">
              1-Tap UPI Settle
            </span>
          </div>
        </div>
      </div>

      {/* FEATURE CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-text">{t('auth.heroPoint1Title')}</h3>
          <p className="text-sm text-muted leading-relaxed">{t('auth.heroPoint1Desc')}</p>
        </div>

        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-owed/10 text-owed flex items-center justify-center">
            <Coins className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-text">{t('auth.heroPoint2Title')}</h3>
          <p className="text-sm text-muted leading-relaxed">{t('auth.heroPoint2Desc')}</p>
        </div>

        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-accent/10 text-accent flex items-center justify-center">
            <GitMerge className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-text">{t('auth.heroPoint3Title')}</h3>
          <p className="text-sm text-muted leading-relaxed">{t('auth.heroPoint3Desc')}</p>
        </div>
      </div>

      {/* TRI-LINGUAL CTA */}
      <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-[#127475] via-[#0E9594] to-[#562C2C] text-white text-center space-y-4 max-w-4xl mx-auto shadow-xl">
        <h2 className="text-2xl sm:text-3xl font-black">
          खर्च वाटा. समतोल राहा. • Split expenses. Stay even.
        </h2>
        <p className="text-sm sm:text-base text-[#F5DFBB] max-w-xl mx-auto">
          Start splitting expenses with friends, roommates, and family across English, मराठी, and हिन्दी.
        </p>
        <div className="pt-2">
          <button
            onClick={handleDemoClick}
            className="py-3 px-8 rounded-xl bg-white text-[#127475] font-bold text-sm shadow-lg hover:bg-slate-100 transition-all hover:scale-105"
          >
            Launch Demo Dashboard Now
          </button>
        </div>
      </div>
    </div>
  );
};
