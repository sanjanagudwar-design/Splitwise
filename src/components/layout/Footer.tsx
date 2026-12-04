import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Heart,
  QrCode,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { Logo } from '../ui/Logo';

const CURRENT_YEAR = new Date().getFullYear();

export const Footer: React.FC = () => {
  const { t } = useTranslation();

  return (
    <footer className="border-t border-border bg-card/80 backdrop-blur-md transition-colors mt-auto pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Top Feature Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-primary/10 via-accent/10 to-primary/5 border border-border flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>Zero Paise Loss Guarantee</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-text">
              Calculated down to the single paise. Settled in one UPI tap.
            </h3>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              Whether you are sharing flat rent in Pune, splitting a shack dinner in Goa, or grabbing lunch with office colleagues, Evenly ensures nobody pays more or less than their fair share.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/signup"
              className="btn-primary text-xs font-bold !py-2.5 !px-5 shadow-sm flex items-center gap-2"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a
              href="https://github.com/sanjanagudwar-design/Splitwise"
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-4 rounded-xl border border-border bg-card hover:bg-bg text-text text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3 text-muted" />
            </a>
          </div>
        </div>

        {/* 4 Multi-Column Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Col 1: Brand Info (Spans 2 cols on md) */}
          <div className="col-span-2 space-y-4">
            <Logo size="md" />
            <p className="text-xs text-muted leading-relaxed max-w-sm">
              Evenly is India’s modern expense splitting platform. Built with exact integer paise precision, greedy debt minimization, and dynamic UPI QR code settlements.
            </p>
            <div className="flex items-center gap-3 pt-1 text-xs text-muted">
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-bg border border-border font-semibold">
                <QrCode className="w-3.5 h-3.5 text-primary" />
                <span>UPI Enabled</span>
              </span>
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-bg border border-border font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-owed" />
                <span>Precision Verified</span>
              </span>
            </div>
          </div>

          {/* Col 2: Product */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-text">
              Product
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <Link to="/dashboard" className="hover:text-primary transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/groups" className="hover:text-primary transition-colors">
                  Group Management
                </Link>
              </li>
              <li>
                <Link to="/settle-up" className="hover:text-primary transition-colors">
                  Instant UPI Settle-Up
                </Link>
              </li>
              <li>
                <Link to="/history" className="hover:text-primary transition-colors">
                  Activity & History Ledger
                </Link>
              </li>
              <li>
                <Link to="/insights" className="hover:text-primary transition-colors">
                  Spending Analytics
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-primary transition-colors">
                  Profile & UPI Setup
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Features */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-text">
              Features
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <span className="hover:text-text cursor-default">
                  Fair Paise Distribution
                </span>
              </li>
              <li>
                <span className="hover:text-text cursor-default">
                  Debt Minimization
                </span>
              </li>
              <li>
                <span className="hover:text-text cursor-default">
                  Natural Language Parser
                </span>
              </li>
              <li>
                <span className="hover:text-text cursor-default">
                  Multiple Payers
                </span>
              </li>
              <li>
                <span className="hover:text-text cursor-default">
                  Tri-lingual Localization
                </span>
              </li>
            </ul>
          </div>

          {/* Col 4: Community & Open Source */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-text">
              Community & Trust
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li>
                <a
                  href="https://github.com/sanjanagudwar-design/Splitwise"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors flex items-center gap-1"
                >
                  <span>Source Code</span>
                  <ExternalLink className="w-3 h-3 text-muted" />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/sanjanagudwar-design/Splitwise#readme"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  Algorithm Docs
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@evenly.in"
                  className="hover:text-primary transition-colors"
                >
                  Contact Support
                </a>
              </li>
              <li>
                <span className="hover:text-text cursor-default">
                  Privacy Policy
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright, Made in India, Language */}
        <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <div className="flex items-center gap-2">
            <span>🇮🇳 Made with pride for Indian digital payments</span>
            <span>•</span>
            <div className="flex items-center gap-1">
              <span>Crafted with</span>
              <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            </div>
          </div>

          <div>
            &copy; {CURRENT_YEAR} Evenly Inc. All rights reserved. {t('brand.tagline')}
          </div>
        </div>
      </div>
    </footer>
  );
};
