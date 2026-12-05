import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Sparkles,
  QrCode,
  GitMerge,
  CheckCircle2,
  Zap,
  Check,
  X,
  IndianRupee,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { QRCodeSVG } from 'qrcode.react';
import { PhoneViewModal } from '../components/ui/PhoneViewModal';
import { isInsidePhonePreview } from '../lib/phonePreview';

export const LandingPage: React.FC = () => {
  const { demoLogin } = useAuth();
  const navigate = useNavigate();

  // Interactive Live Hero Sandbox state
  const [billAmount, setBillAmount] = useState<number>(1200);
  const [activeSplitType, setActiveSplitType] = useState<'equal' | 'exact' | 'percentage'>('equal');
  const [showSimulatedQr, setShowSimulatedQr] = useState<boolean>(false);
  const [phoneViewOpen, setPhoneViewOpen] = useState<boolean>(false);
  const inPhonePreview = isInsidePhonePreview();

  const handleDemoClick = () => {
    demoLogin();
    navigate('/dashboard');
  };

  const triggerHeroConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#0F766E', '#16A34A', '#EA580C', '#0D9488'],
    });
    setShowSimulatedQr(true);
  };

  // Live member breakdown calculation for interactive sandbox
  const members = [
    { name: 'Rahul (You)', upi: 'rahul.sharma@okaxis', pct: 40 },
    { name: 'Priya', upi: 'priya@okhdfcbank', pct: 30 },
    { name: 'Amit', upi: 'amit@oksbi', pct: 30 },
  ];

  const calculateMemberShare = (index: number) => {
    const safeBill = Number.isFinite(billAmount) && billAmount > 0 ? billAmount : 0;
    const totalPaise = Math.round(safeBill * 100);
    if (activeSplitType === 'equal') {
      const base = Math.floor(totalPaise / 3);
      const rem = totalPaise % 3;
      return ((base + (index < rem ? 1 : 0)) / 100).toFixed(2);
    }
    if (activeSplitType === 'percentage') {
      const s0 = Math.floor((totalPaise * 40) / 100);
      const s1 = Math.floor((totalPaise * 30) / 100);
      const s2 = totalPaise - s0 - s1;
      const shares = [s0, s1, s2];
      return ((shares[index] || 0) / 100).toFixed(2);
    }
    // exact mode: 42% / 33% / remainder exact rupees so shares always sum to billAmount
    const e0 = Math.round(totalPaise * 0.42);
    const e1 = Math.round(totalPaise * 0.33);
    const e2 = Math.max(0, totalPaise - e0 - e1);
    const exactShares = [e0, e1, e2];
    return ((exactShares[index] || 0) / 100).toFixed(2);
  };

  return (
    <div className="relative space-y-20 sm:space-y-28 py-8">
      {/* 1. HERO SECTION */}
      <div className="relative text-center max-w-4xl mx-auto space-y-6 pt-4 sm:pt-8 px-4">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-bold shadow-sm cursor-default">
          <Sparkles className="w-4 h-4 text-accent" />
          <span>India&apos;s Smartest Expense Splitting Experience</span>
        </div>

        {/* Primary Punchy Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-text tracking-tight leading-[1.1]">
          Split expenses.{' '}
          <span className="text-primary">
            Stay even.
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-xl text-muted max-w-2xl mx-auto leading-relaxed font-normal">
          The elegant, zero-stress way for flatmates, trip squads, and Indian friend circles to split bills, eliminate awkward debts, and settle in seconds via UPI.
        </p>

        {/* Call to Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4">
          <Link
            to="/signup"
            className="w-full sm:w-auto btn-primary text-sm font-extrabold !py-3.5 !px-8 shadow-xl flex items-center justify-center gap-2 group"
          >
            <span>Get Started Free</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <button
            onClick={handleDemoClick}
            className="w-full sm:w-auto py-3.5 px-8 rounded-xl border border-border/80 bg-card/90 hover:bg-card text-text text-sm font-bold shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4 text-accent" />
            <span>Try Live Interactive Demo</span>
          </button>
          {!inPhonePreview && (
            <button
              type="button"
              onClick={() => setPhoneViewOpen(true)}
              className="hidden md:inline-flex py-3.5 px-6 rounded-xl border border-primary/30 bg-primary/5 hover:bg-primary/10 text-primary text-sm font-bold shadow-sm transition-all items-center justify-center gap-2"
            >
              <Smartphone className="w-4 h-4" />
              <span>Android Phone View</span>
            </button>
          )}
        </div>

        {/* Micro-Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs font-semibold text-muted">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-owed" />
            <span>Exact integer paise precision</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-owed" />
            <span>1-Tap GPay, PhonePe, Paytm QR</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-owed" />
            <span>Greedy debt minimization</span>
          </div>
        </div>
      </div>

      {/* 2. INTERACTIVE PRODUCT SANDBOX (The Visual "Vibe" Maker) */}
      <div className="relative max-w-5xl mx-auto px-4">
        {/* Glow halo */}
        <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-accent/30 to-primary/30 rounded-[2.5rem] blur-2xl opacity-50 pointer-events-none" />

        <div className="relative rounded-3xl bg-card border border-border shadow-2xl overflow-hidden glass-card">
          {/* Mock App Window Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border/70 bg-bg/50">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-red-400" />
              <span className="w-3 h-3 rounded-full bg-amber-400" />
              <span className="w-3 h-3 rounded-full bg-emerald-400" />
              <span className="ml-3 text-xs font-mono font-medium text-muted hidden sm:inline">
                https://evenly.in/sandbox-preview
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-owed/10 text-owed text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-owed animate-pulse" />
                Live Interactive Sandbox
              </span>
            </div>
          </div>

          {/* Interactive Sandbox Body */}
          <div className="p-6 sm:p-10 space-y-8">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6 pb-6 border-b border-border/70">
              <div>
                <span className="text-xs uppercase tracking-wider font-extrabold text-primary">
                  Interactive Demo
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-text mt-0.5">
                  Dinner at Socials, Bangalore
                </h3>
                <p className="text-xs sm:text-sm text-muted">
                  Test the real split logic below. Try changing the bill or split mode:
                </p>
              </div>

              {/* Bill Amount Slider & Input */}
              <div className="flex items-center gap-4 bg-bg p-3 rounded-2xl border border-border w-full sm:w-auto">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted block">Bill Total</span>
                  <div className="flex items-center text-lg font-black font-mono text-text">
                    <span>₹</span>
                    <input
                      type="number"
                      value={billAmount}
                      onChange={(e) => setBillAmount(Math.max(10, Number(e.target.value)))}
                      className="w-24 bg-transparent outline-none font-black font-mono ml-1"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="300"
                  max="6000"
                  step="50"
                  value={billAmount}
                  onChange={(e) => setBillAmount(Number(e.target.value))}
                  className="w-32 accent-primary cursor-pointer"
                />
              </div>
            </div>

            {/* Split Type Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex p-1 rounded-2xl bg-bg border border-border text-xs font-bold">
                {(['equal', 'percentage', 'exact'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setActiveSplitType(type)}
                    className={`px-4 py-2 rounded-xl capitalize transition-all ${
                      activeSplitType === type
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-muted hover:text-text'
                    }`}
                  >
                    {type} Split
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={triggerHeroConfetti}
                className="btn-primary text-xs font-bold !py-2 !px-4 shadow-sm flex items-center gap-1.5"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Simulate UPI QR Settle-Up</span>
              </button>
            </div>

            {/* Live Member Balance Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {members.map((member, idx) => (
                <div
                  key={member.name}
                  className="p-5 rounded-2xl bg-bg border border-border/80 hover:border-primary/40 transition-all space-y-3 relative overflow-hidden group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                        {member.name.slice(0, 1)}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-text">{member.name}</p>
                        <p className="text-[10px] text-muted font-mono">{member.upi}</p>
                      </div>
                    </div>
                    {idx === 0 && (
                      <span className="text-[10px] font-bold text-owed bg-owed/10 px-2 py-0.5 rounded-full">
                        Paid Full
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-border/50 flex items-center justify-between">
                    <span className="text-[11px] text-muted">Their Share</span>
                    <span className="text-base font-black font-mono text-text">
                      ₹{calculateMemberShare(idx)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Simulated UPI QR Modal Popup inside the sandbox */}
            {showSimulatedQr && (
              <div className="p-6 rounded-3xl bg-primary/5 border border-primary/20 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="p-3 rounded-2xl bg-white shadow-md shrink-0">
                    <QRCodeSVG
                      value={`upi://pay?pa=rahul.sharma@okaxis&pn=Rahul%20Sharma&am=${calculateMemberShare(1)}&cu=INR&tn=${encodeURIComponent('Evenly Sandbox Dinner')}`}
                      size={96}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-owed flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Instant Zero-Fee Settlement
                    </span>
                    <h4 className="text-base font-black text-text">
                      Priya pays Rahul ₹{calculateMemberShare(1)} via GPay, PhonePe, or Paytm
                    </h4>
                    <p className="text-xs text-muted">
                      Rahul receives exact ₹{calculateMemberShare(1)} instantly at rahul.sharma@okaxis with 0 fees.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowSimulatedQr(false)}
                  className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-bold text-muted hover:text-text shrink-0"
                >
                  Dismiss Preview
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. BENTO GRID FEATURES (Architectural Excellence) */}
      <div className="max-w-6xl mx-auto px-4 space-y-8">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            Engineered For Precision
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-text tracking-tight">
            Why Evenly beats traditional apps
          </h2>
          <p className="text-xs sm:text-sm text-muted">
            Designed from the ground up for Indian banking, UPI rails, and fair mathematical balance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Debt Minimization */}
          <div className="p-8 rounded-3xl bg-card border border-border shadow-soft space-y-4 relative overflow-hidden group hover:shadow-softHover transition-all">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <GitMerge className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-text">Greedy Debt Simplification</h3>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              Why make 10 awkward transfers among 5 friends? Evenly’s O(V log V) bipartite balance engine condenses cyclic debts into the minimum possible direct payments.
            </p>
            <div className="p-3 rounded-2xl bg-bg border border-border text-[11px] font-mono text-muted space-y-1">
              <div className="text-owed font-bold">10 transfers ➔ 2 direct payments</div>
              <div>Reduces network load by up to 70%</div>
            </div>
          </div>

          {/* Card 2: UPI QR Codes */}
          <div className="p-8 rounded-3xl bg-card border border-border shadow-soft space-y-4 relative overflow-hidden group hover:shadow-softHover transition-all">
            <div className="w-12 h-12 rounded-2xl bg-owed/10 text-owed flex items-center justify-center">
              <QrCode className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-text">Dynamic UPI QR Codes</h3>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              No need to copy phone numbers or ask for UPI IDs again. Generate dynamic deep links and scannable QR codes prefilled with exact paise amounts.
            </p>
            <div className="p-3 rounded-2xl bg-bg border border-border text-[11px] font-mono text-muted space-y-1">
              <div className="text-primary font-bold">GPay • PhonePe • Paytm • BHIM</div>
              <div>Direct bank-to-bank settlement</div>
            </div>
          </div>

          {/* Card 3: Exact Paise Precision */}
          <div className="p-8 rounded-3xl bg-card border border-border shadow-soft space-y-4 relative overflow-hidden group hover:shadow-softHover transition-all">
            <div className="w-12 h-12 rounded-2xl bg-accent/10 text-accent flex items-center justify-center">
              <IndianRupee className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black text-text">Zero Paise Loss</h3>
            <p className="text-xs sm:text-sm text-muted leading-relaxed">
              Never worry about floating-point rounding errors again. Evenly distributes odd remainders sequentially so all member shares sum to the exact rupee.
            </p>
            <div className="p-3 rounded-2xl bg-bg border border-border text-[11px] font-mono text-muted space-y-1">
              <div className="text-accent font-bold">Double-Entry Accounting</div>
              <div>Strict Zero-Sum Invariant (∑ NetBalance = 0)</div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. COMPARISON MATRIX: The Old Way vs Evenly */}
      <div className="max-w-4xl mx-auto px-4">
        <div className="p-8 sm:p-10 rounded-3xl bg-card border border-border shadow-xl space-y-6">
          <div className="text-center space-y-1">
            <h3 className="text-xl sm:text-2xl font-black text-text">
              The Old Way vs. The Evenly Way
            </h3>
            <p className="text-xs sm:text-sm text-muted">
              See why friends refuse to split bills any other way.
            </p>
          </div>

          <div className="divide-y divide-border">
            <div className="grid grid-cols-2 py-3 text-xs font-bold uppercase tracking-wider text-muted">
              <span className="text-danger flex items-center gap-1.5">
                <X className="w-4 h-4" /> Traditional / Manual Splits
              </span>
              <span className="text-owed flex items-center gap-1.5">
                <Check className="w-4 h-4" /> The Evenly Standard
              </span>
            </div>

            <div className="grid grid-cols-2 py-3.5 text-xs sm:text-sm">
              <span className="text-muted pr-4">Messy WhatsApp chats and lost receipts</span>
              <span className="text-text font-bold pl-4">Centralized ledger with CSV exports</span>
            </div>

            <div className="grid grid-cols-2 py-3.5 text-xs sm:text-sm">
              <span className="text-muted pr-4">Paise rounding drift (floating point bugs)</span>
              <span className="text-text font-bold pl-4">Guaranteed integer paise arithmetic</span>
            </div>

            <div className="grid grid-cols-2 py-3.5 text-xs sm:text-sm">
              <span className="text-muted pr-4">10 messy circular bank transfers</span>
              <span className="text-text font-bold pl-4">Minimizes to 2 or 3 direct payments</span>
            </div>

            <div className="grid grid-cols-2 py-3.5 text-xs sm:text-sm">
              <span className="text-muted pr-4">Manually typing bank accounts & IFSC</span>
              <span className="text-text font-bold pl-4">Instant 1-tap UPI QR codes & deep links</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. EXECUTIVE FINAL CTA */}
      <div className="relative max-w-5xl mx-auto px-4">
        <div className="p-8 sm:p-14 rounded-3xl bg-[#0B1120] border border-slate-800 text-white text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="relative space-y-3 max-w-2xl mx-auto">
            <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-400">
              खर्च वाटा. समतोल राहा. • Split expenses. Stay even.
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
              Ready to never argue about money again?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-medium">
              Join thousands of Indian roommates, travel buddies, and friends splitting bills equitably with zero friction.
            </p>
          </div>

          <div className="relative flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <Link
              to="/signup"
              className="w-full sm:w-auto py-3.5 px-8 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white font-black text-sm shadow-xl transition-all"
            >
              Create Free Account
            </Link>
            <button
              onClick={handleDemoClick}
              className="w-full sm:w-auto py-3.5 px-8 rounded-2xl bg-slate-800 border border-slate-700 text-white font-bold text-sm hover:bg-slate-700 transition-colors"
            >
              Explore With Seeded Data
            </button>
          </div>
        </div>
      </div>

      {!inPhonePreview && phoneViewOpen && (
        <PhoneViewModal
          isOpen={phoneViewOpen}
          onClose={() => setPhoneViewOpen(false)}
          initialHash="#/"
        />
      )}
    </div>
  );
};
