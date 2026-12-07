import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Plane,
  Home,
  Utensils,
  Heart,
  Smartphone,
  Plus,
  ArrowRightLeft,
} from 'lucide-react';
import { PhoneViewModal } from '../components/ui/PhoneViewModal';
import { Logo } from '../components/ui/Logo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { LanguageSelector } from '../components/ui/LanguageSelector';
import { Footer } from '../components/layout/Footer';
import { isInsidePhonePreview } from '../lib/phonePreview';

export const LandingPage: React.FC = () => {
  const [activeContext, setActiveContext] = useState<'trips' | 'housemates' | 'couples' | 'friends'>('trips');
  const [phoneViewOpen, setPhoneViewOpen] = useState(false);
  const inPhonePreview = isInsidePhonePreview();

  const contextCopy = {
    trips: { label: 'on trips.', icon: Plane, color: 'text-[#0F766E]' },
    housemates: { label: 'with housemates.', icon: Home, color: 'text-[#EA580C]' },
    couples: { label: 'with your partner.', icon: Heart, color: 'text-[#16A34A]' },
    friends: { label: 'with anyone.', icon: Utensils, color: 'text-[#0F766E]' },
  }[activeContext];

  return (
    <div className="min-h-screen flex flex-col bg-card text-text">
      {/* Clean Splitwise Public Top Header */}
      <header className="w-full border-b border-[#EEEEEE] dark:border-border bg-card sticky top-0 z-40">
        <div className="max-w-[980px] mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center shrink-0">
            <Logo size="sm" showTagline={false} />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            {!inPhonePreview && (
              <button
                type="button"
                onClick={() => setPhoneViewOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-xs font-semibold text-text"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>Phone View</span>
              </button>
            )}
            <LanguageSelector compact />
            <ThemeToggle />
            <Link to="/login" className="text-xs sm:text-sm font-bold text-[#0F766E] hover:underline px-1.5">
              Log in
            </Link>
            <Link
              to="/signup"
              className="px-3.5 py-1.5 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-sm font-semibold border-b-2 border-[#115E59]"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>
      {/* Classic Splitwise Clean Hero */}
      <div className="max-w-[980px] mx-auto px-4 py-10 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-text tracking-tight leading-[1.12]">
            Less stress when sharing expenses{' '}
            <span className={contextCopy.color}>{contextCopy.label}</span>
          </h1>

          {/* Context Switcher Icons (Exact Splitwise Homepage Behavior) */}
          <div className="flex items-center gap-2.5 pt-1">
            {(
              [
                { id: 'trips', label: 'Trips', Icon: Plane },
                { id: 'housemates', label: 'Housemates', Icon: Home },
                { id: 'couples', label: 'Couples', Icon: Heart },
                { id: 'friends', label: 'Friends', Icon: Utensils },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveContext(id)}
                title={label}
                className={`w-10 h-10 rounded-full border flex items-center justify-center transition-colors ${
                  activeContext === id
                    ? 'bg-[#0F766E] border-[#0F766E] text-white'
                    : 'bg-card border-[#CCCCCC] dark:border-border text-muted hover:text-text'
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          <p className="text-sm sm:text-base text-muted max-w-md leading-relaxed">
            Keep track of your shared expenses and balances with housemates, trips, groups, friends, and family — with instant Indian UPI settlement.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/signup"
              className="px-6 py-3 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-bold border-b-2 border-[#115E59] flex items-center gap-2 transition-colors"
            >
              <span>Sign up</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="px-5 py-3 rounded-[4px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold border-b-2 border-[#C2410C] transition-colors"
            >
              Log in
            </Link>
            {!inPhonePreview && (
              <button
                type="button"
                onClick={() => setPhoneViewOpen(true)}
                className="hidden md:inline-flex px-4 py-3 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-text text-sm font-semibold items-center gap-1.5"
              >
                <Smartphone className="w-4 h-4 text-[#0F766E]" />
                <span>Android View</span>
              </button>
            )}
          </div>

          <p className="text-xs text-muted">
            Free for web &amp; Android • Exact integer paise math • Instant UPI QR
          </p>
        </div>

        {/* Right Side: Live Miniature Preview of Splitwise 3-Column Dashboard */}
        <div className="lg:col-span-6">
          <div className="rounded-[6px] border border-[#CCCCCC] dark:border-border shadow-[0_8px_30px_rgba(0,0,0,0.12)] overflow-hidden bg-card">
            <div className="h-9 bg-[#0F766E] px-3 flex items-center justify-between text-white text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-sm bg-white/20 flex items-center justify-center text-[10px] font-black">=</span>
                Evenly
              </span>
              <span className="text-[11px] opacity-90">Rahul Sharma ▾</span>
            </div>
            <div className="grid grid-cols-12 min-h-[260px]">
              <div className="col-span-4 border-r border-[#EEEEEE] dark:border-border p-2.5 text-[11px] space-y-2 bg-card">
                <div className="font-bold text-[#0F766E] border-l-4 border-[#0F766E] pl-1.5">Dashboard</div>
                <div className="text-muted pl-2.5">Recent activity</div>
                <div className="text-muted pl-2.5">All expenses</div>
                <div className="bg-[#F6F6F6] dark:bg-slate-800 px-1.5 py-0.5 text-[9px] uppercase text-muted font-bold">Groups</div>
                <div className="text-text pl-2 truncate">Goa Trip 2026</div>
                <div className="text-muted pl-2 truncate">Flat 302 Kharghar</div>
              </div>
              <div className="col-span-8 bg-card">
                <div className="bg-[#EEEEEE] dark:bg-slate-800 px-3 py-2.5 border-b border-[#DDDDDD] dark:border-border flex items-center justify-between">
                  <span className="font-bold text-sm text-text">Dashboard</span>
                  <div className="flex items-center gap-1">
                    <span className="px-2 py-0.5 rounded-[3px] bg-[#EA580C] text-white text-[10px] font-semibold inline-flex items-center gap-0.5">
                      <Plus className="w-2.5 h-2.5" /> Add
                    </span>
                    <span className="px-2 py-0.5 rounded-[3px] bg-[#0F766E] text-white text-[10px] font-semibold inline-flex items-center gap-0.5">
                      <ArrowRightLeft className="w-2.5 h-2.5" /> Settle
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-3 divide-x divide-[#DDDDDD] dark:divide-border bg-[#EEEEEE] dark:bg-slate-800 border-b border-[#DDDDDD] dark:border-border text-center py-1.5 text-[10px]">
                  <div><span className="text-muted block">total</span><b className="text-[#16A34A] font-mono">+₹8,236.84</b></div>
                  <div><span className="text-muted block">you owe</span><b className="text-[#EA580C] font-mono">₹960.33</b></div>
                  <div><span className="text-muted block">owed</span><b className="text-[#16A34A] font-mono">₹9,197.17</b></div>
                </div>
                <div className="p-3 grid grid-cols-2 divide-x divide-[#EEEEEE] dark:divide-border text-[11px]">
                  <div className="pr-2 space-y-2">
                    <div className="text-[9px] uppercase font-bold text-muted">YOU OWE</div>
                    <div>
                      <div className="font-bold text-text">Rohit Verma</div>
                      <div className="text-[#EA580C] font-mono font-semibold">you owe ₹960.33</div>
                    </div>
                  </div>
                  <div className="pl-3 space-y-2">
                    <div className="text-[9px] uppercase font-bold text-muted">YOU ARE OWED</div>
                    <div>
                      <div className="font-bold text-text">Soham Kulkarni</div>
                      <div className="text-[#16A34A] font-mono font-semibold">owes you ₹5,799.67</div>
                    </div>
                    <div>
                      <div className="font-bold text-text">Priya Patel</div>
                      <div className="text-[#16A34A] font-mono font-semibold">owes you ₹2,832.50</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Clean Splitwise Feature Tiles Band */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-t border-[#DDDDDD] dark:border-border">
        <div className="p-8 sm:p-10 bg-[#3C464E] text-white space-y-2">
          <h3 className="text-xl font-bold">Track balances</h3>
          <p className="text-xs sm:text-sm text-slate-200 max-w-md">
            Keep track of shared expenses, balances, and who owes who across trips, flats, and non-group 1-on-1 bills.
          </p>
        </div>
        <div className="p-8 sm:p-10 bg-[#0F766E] text-white space-y-2">
          <h3 className="text-xl font-bold">Organize expenses</h3>
          <p className="text-xs sm:text-sm text-emerald-50 max-w-md">
            Split expenses Equal, Exact, Percentage, Shares, Adjustments, or Itemized — with zero paise rounding drift.
          </p>
        </div>
        <div className="p-8 sm:p-10 bg-[#EA580C] text-white space-y-2">
          <h3 className="text-xl font-bold">Add expenses easily</h3>
          <p className="text-xs sm:text-sm text-orange-50 max-w-md">
            Quickly add expenses on web or in the Android phone view before you forget who paid.
          </p>
        </div>
        <div className="p-8 sm:p-10 bg-[#2C353D] text-white space-y-2">
          <h3 className="text-xl font-bold">Pay friends back via UPI</h3>
          <p className="text-xs sm:text-sm text-slate-200 max-w-md">
            Settle up with 1-tap dynamic GPay, PhonePe, or Paytm UPI QR codes and record payments cleanly.
          </p>
        </div>
      </div>

      <Footer />

      {!inPhonePreview && phoneViewOpen && (
        <PhoneViewModal
          isOpen={phoneViewOpen}
          onClose={() => setPhoneViewOpen(false)}
          initialHash="#/login"
        />
      )}
    </div>
  );
};
