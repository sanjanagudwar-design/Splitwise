import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import confetti from 'canvas-confetti';
import {
  Plus,
  ArrowRight,
  Users,
  Clock,
  CheckCircle,
  Smartphone,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { getUserOverallBalance, calculateBalances, simplifyDebts } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees, rupeesToPaise } from '../lib/formatters';
import { CountUp } from '../components/ui/CountUp';
import { QRCodeSVG } from 'qrcode.react';

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<'Trip' | 'Apartment' | 'Work' | 'Other'>('Trip');

  // AI Smart Split Quick Bar state
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickPromptSuccess, setQuickPromptSuccess] = useState<string | null>(null);

  // Holographic UPI modal
  const [showHoloQr, setShowHoloQr] = useState(false);

  // Keyboard accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCreatingGroup(false);
        setShowHoloQr(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!user) {
    navigate('/login');
    return null;
  }

  const groups = api.getGroups();
  const allExpenses = api.getExpenses();
  const activities = api.getActivities();

  const { netPaise, totalOwedPaise, totalOwePaise } = getUserOverallBalance(
    user.id,
    allExpenses,
    groups
  );

  // Compute Money Flow Matrix across active groups
  const matrixTransfers: { from: string; to: string; amountPaise: number; groupName: string }[] = [];
  groups.forEach((g) => {
    const gExpenses = allExpenses.filter((e) => e.groupId === g.id);
    const simplified = simplifyDebts(gExpenses, g.members);
    simplified.forEach((tx) => {
      matrixTransfers.push({
        from: tx.fromUserName,
        to: tx.toUserName,
        amountPaise: tx.amountPaise,
        groupName: g.name,
      });
    });
  });

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const allUsers = api.getAllUsers();
    const memberIds = allUsers.slice(0, 4).map((u) => u.id);
    const created = api.createGroup(newGroupName.trim(), newGroupCategory, memberIds);
    setNewGroupName('');
    setIsCreatingGroup(false);
    navigate(`/group/${created.id}`);
  };

  const handleQuickAiSplit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;

    const lower = quickPrompt.toLowerCase();
    const amountMatch = lower.match(/(?:₹|\brs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)/i);
    const amount = amountMatch ? parseFloat(amountMatch[1]) : 600;
    const targetGroup = groups[0];

    if (!targetGroup) return;

    const paise = rupeesToPaise(amount);
    const memberCount = targetGroup.members.length;
    const baseShare = Math.floor(paise / memberCount);
    const remainder = paise % memberCount;

    const splits = targetGroup.members.map((m, idx) => ({
      userId: m.id,
      amountPaise: baseShare + (idx < remainder ? 1 : 0),
    }));

    api.addExpense({
      groupId: targetGroup.id,
      description: quickPrompt.split('split')[0].trim() || 'Quick Shared Expense',
      amountPaise: paise,
      category: 'Food',
      date: new Date().toISOString().split('T')[0],
      paidBy: [{ userId: user.id, amountPaise: paise }],
      splits,
      splitType: 'equal',
    });

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#0E9594', '#F2542D', '#F5DFBB'],
    });

    setQuickPromptSuccess(`Added ₹${amount} expense to ${targetGroup.name}!`);
    setQuickPrompt('');
    setTimeout(() => setQuickPromptSuccess(null), 3500);
  };

  const getCategoryEmoji = (category: string) => {
    switch (category) {
      case 'Trip':
        return '🏖️';
      case 'Apartment':
        return '🏠';
      case 'Work':
        return '💼';
      default:
        return '👥';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* 1. AI SMART SPLIT QUICK BAR */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-card via-card to-[#0E9594]/10 border border-[#0E9594]/30 shadow-lg space-y-3 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#0E9594]/15 text-[#0E9594] flex items-center justify-center font-bold">
              ✨
            </div>
            <div>
              <span className="text-xs font-black text-text uppercase tracking-wider block">
                AI Natural Language Smart Bar
              </span>
              <span className="text-[11px] text-muted">
                Type naturally in English, Hindi, or Marathi to split in 1 tap
              </span>
            </div>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-[#0E9594]/20 text-[#0E9594] font-black border border-[#0E9594]/30 hidden sm:inline">
            1-Click Auto Split
          </span>
        </div>

        <form onSubmit={handleQuickAiSplit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="e.g. Goa Shack Dinner 2400 paid by Rahul split with everyone"
              className="w-full px-4 py-2.5 rounded-2xl border border-border bg-bg text-text text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#0E9594]/40"
            />
          </div>
          <button
            type="submit"
            disabled={!quickPrompt.trim()}
            className="btn-primary text-xs font-black !py-2.5 !px-5 flex items-center gap-1.5 shrink-0"
          >
            <span>Auto Split</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {quickPromptSuccess && (
          <div className="p-2.5 rounded-xl bg-owed/10 border border-owed/20 text-owed text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{quickPromptSuccess}</span>
          </div>
        )}
      </div>

      {/* 2. TOP BANNER & HOLOGRAPHIC PASS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Welcome & Net Overview */}
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-3xl bg-card border border-border shadow-soft flex flex-col justify-between space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0E9594] px-2.5 py-0.5 rounded-full bg-[#0E9594]/10">
                  Active Financial Circle
                </span>
                <span className="text-xs font-mono text-muted">{user.upiId}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-text tracking-tight">
                Hey, {user.name.split(' ')[0]} 👋
              </h1>
              <p className="text-xs sm:text-sm text-muted mt-0.5">
                Here is your live balance status across all active groups.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/settle-up"
                className="btn-coral text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Instant Settle Up</span>
              </Link>
              <button
                onClick={() => setIsCreatingGroup(true)}
                className="btn-primary text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Group</span>
              </button>
            </div>
          </div>

          {/* 3 Bold Glowing Balance Badges */}
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-[#0E9594]/10 border border-[#0E9594]/30 space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted block">You are owed</span>
              <div className="text-xl sm:text-2xl font-black font-mono text-[#0E9594] drop-shadow-[0_0_8px_rgba(14,149,148,0.3)]">
                <CountUp value={paiseToRupees(totalOwedPaise)} prefix="+" />
              </div>
              <span className="text-[10px] text-muted block">from friends</span>
            </div>

            <div className="p-4 rounded-2xl bg-[#F2542D]/10 border border-[#F2542D]/30 space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted block">You owe</span>
              <div className="text-xl sm:text-2xl font-black font-mono text-[#F2542D] drop-shadow-[0_0_8px_rgba(242,84,45,0.3)]">
                <CountUp value={paiseToRupees(totalOwePaise)} prefix="-" />
              </div>
              <span className="text-[10px] text-muted block">to settle</span>
            </div>

            <div className="p-4 rounded-2xl bg-card border border-border space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted block">Net Balance</span>
              <div
                className={`text-xl sm:text-2xl font-black font-mono ${
                  netPaise > 0 ? 'text-[#0E9594]' : netPaise < 0 ? 'text-[#F2542D]' : 'text-text'
                }`}
              >
                <CountUp
                  value={paiseToRupees(Math.abs(netPaise))}
                  prefix={netPaise > 0 ? '+' : netPaise < 0 ? '-' : ''}
                />
              </div>
              <span className="text-[10px] text-muted block">
                {netPaise === 0 ? 'All Settled' : netPaise > 0 ? 'In credit' : 'Debt balance'}
              </span>
            </div>
          </div>
        </div>

        {/* Holographic 3D UPI Smart Pass Card */}
        <div className="holo-card p-6 rounded-3xl text-white flex flex-col justify-between space-y-4 shadow-2xl relative overflow-hidden group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-6 rounded-md bg-amber-400/80 border border-amber-300 shadow-inner flex items-center justify-center">
                <span className="text-[9px] font-mono text-black font-black">CHIP</span>
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-[#F5DFBB]">
                Evenly Pass
              </span>
            </div>
            <span className="text-[10px] font-mono bg-white/20 px-2 py-0.5 rounded-full backdrop-blur-sm">
              UPI 2.0
            </span>
          </div>

          <div className="space-y-1 py-2">
            <p className="text-xs text-[#F5DFBB]/80 uppercase tracking-wider font-semibold">
              Primary Account Holder
            </p>
            <p className="text-lg font-black tracking-tight">{user.name}</p>
            <p className="text-xs font-mono text-teal-200">{user.upiId || 'rahul@okaxis'}</p>
          </div>

          <div className="pt-3 border-t border-white/20 flex items-center justify-between">
            <span className="text-[11px] text-white/80">Tap to reveal instant QR</span>
            <button
              onClick={() => setShowHoloQr(true)}
              className="py-1.5 px-3 rounded-xl bg-[#F2542D] hover:bg-[#d9401b] text-white text-xs font-black shadow-md transition-all hover:scale-105"
            >
              Show QR ⚡
            </button>
          </div>
        </div>
      </div>

      {/* 3. VISUAL MONEY FLOW MATRIX */}
      <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#0E9594]/10 text-[#0E9594] flex items-center justify-center font-bold">
              🕸️
            </div>
            <div>
              <h2 className="text-base font-black text-text">Visual Money Flow Matrix</h2>
              <p className="text-xs text-muted">
                Bipartite greedy algorithm minimizes all debts into optimal direct transfers
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#0E9594]/15 text-[#0E9594] border border-[#0E9594]/30">
            {matrixTransfers.length} minimal edges
          </span>
        </div>

        {matrixTransfers.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted border border-dashed border-border rounded-2xl">
            All debts in your circles are currently settled. No transfers needed!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matrixTransfers.map((tx, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-bg border border-border/80 hover:border-[#0E9594]/40 transition-all flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-bold text-text truncate max-w-[80px]">{tx.from}</span>
                  <span className="text-[#0E9594] font-black">➔</span>
                  <span className="font-bold text-text truncate max-w-[80px]">{tx.to}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono font-black text-base text-[#0E9594]">
                    {formatCurrency(paiseToRupees(tx.amountPaise))}
                  </span>
                  <span className="text-[10px] text-muted block truncate max-w-[100px]">
                    {tx.groupName}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. ACTIVE GROUPS & RECENT ACTIVITY */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Groups */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-text flex items-center gap-2">
              <Users className="w-5 h-5 text-[#0E9594]" />
              <span>Your Circles & Groups</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#0E9594]/10 text-[#0E9594]">
                {groups.length}
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {groups.map((group) => {
              const groupExpenses = allExpenses.filter((e) => e.groupId === group.id);
              const balances = calculateBalances(groupExpenses, group.members);
              const userBal = balances[user.id]?.netPaise || 0;

              return (
                <Link
                  key={group.id}
                  to={`/group/${group.id}`}
                  className="p-5 rounded-3xl bg-card border border-border shadow-soft hover:shadow-softHover hover:border-[#0E9594]/50 transition-all flex flex-col justify-between group hover:-translate-y-1 duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-bg border border-border flex items-center gap-1.5">
                        <span>{getCategoryEmoji(group.category)}</span>
                        <span className="text-text">{group.category}</span>
                      </span>
                      <div className="flex -space-x-2 overflow-hidden">
                        {group.members.slice(0, 4).map((m) => (
                          <div
                            key={m.id}
                            className={`inline-block h-7 w-7 rounded-full ring-2 ring-card ${m.avatarColor || 'bg-[#0E9594]'} text-white text-[10px] font-bold flex items-center justify-center uppercase shadow-xs`}
                            title={m.name}
                          >
                            {m.name.slice(0, 2)}
                          </div>
                        ))}
                      </div>
                    </div>

                    <h3 className="font-extrabold text-base text-text group-hover:text-[#0E9594] transition-colors">
                      {group.name}
                    </h3>
                    <p className="text-xs text-muted mt-1">
                      {group.members.length} members • {groupExpenses.length} expenses
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-muted block uppercase font-bold tracking-wider">
                        {userBal > 0 ? 'You are owed' : userBal < 0 ? 'You owe' : 'Status'}
                      </span>
                      <span
                        className={`text-sm font-black font-mono ${
                          userBal > 0 ? 'text-[#0E9594]' : userBal < 0 ? 'text-[#F2542D]' : 'text-muted'
                        }`}
                      >
                        {userBal === 0 ? 'Settled up' : formatCurrency(Math.abs(userBal) / 100)}
                      </span>
                    </div>
                    <div className="w-8 h-8 rounded-xl bg-bg border border-border flex items-center justify-center text-muted group-hover:text-[#0E9594] group-hover:border-[#0E9594]/40 group-hover:translate-x-1 transition-all">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right 1 Col: Recent Activity */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-text flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#F2542D]" />
              <span>Activity Feed</span>
            </h2>
            <Link to="/history" className="text-xs font-bold text-[#0E9594] hover:underline">
              View all
            </Link>
          </div>

          <div className="p-4 rounded-3xl bg-card border border-border shadow-soft space-y-3">
            {activities.slice(0, 6).map((activity) => (
              <div
                key={activity.id}
                className="p-3.5 rounded-2xl bg-bg border border-border hover:border-[#0E9594]/30 transition-all text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text truncate max-w-[170px]">
                    {activity.groupName}
                  </span>
                  <span className="text-[10px] text-muted font-mono">{activity.timestamp}</span>
                </div>
                <p className="text-muted leading-relaxed font-medium">{activity.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Holographic UPI QR Modal */}
      {showHoloQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-card border border-border rounded-3xl p-6 shadow-2xl text-center space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="font-black text-base text-text">Holographic UPI QR</h3>
              <button
                onClick={() => setShowHoloQr(false)}
                className="p-1 rounded-lg text-muted hover:text-text"
              >
                ✕
              </button>
            </div>

            <div className="mx-auto w-52 h-52 p-4 rounded-2xl bg-white shadow-xl flex items-center justify-center">
              <QRCodeSVG
                value={`upi://pay?pa=${user.upiId || 'rahul@okaxis'}&pn=${encodeURIComponent(user.name)}&cu=INR`}
                size={180}
              />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-mono font-bold text-text">{user.upiId}</p>
              <p className="text-[11px] text-muted">Scan with Google Pay, PhonePe, or Paytm</p>
            </div>

            <button
              onClick={() => setShowHoloQr(false)}
              className="w-full btn-primary text-xs font-black !py-2.5"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      {isCreatingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-150 space-y-5">
            <div>
              <h3 className="text-xl font-black text-text">
                {t('dashboard.createGroup')}
              </h3>
              <p className="text-xs text-muted mt-1">
                Give your new group a memorable name and choose a category.
              </p>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
                  Group Name *
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g. Goa Trip, Flat 402, Friday Dinners"
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-[#0E9594]/40 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1.5">
                  Category
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Trip', 'Apartment', 'Work', 'Other'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewGroupCategory(cat)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                        newGroupCategory === cat
                          ? 'border-[#0E9594] bg-[#0E9594]/10 text-[#0E9594] shadow-xs'
                          : 'border-border bg-bg text-muted hover:text-text'
                      }`}
                    >
                      <span>{getCategoryEmoji(cat)}</span>
                      <span>{cat}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsCreatingGroup(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted hover:bg-bg transition-colors"
                >
                  {t('expense.cancel')}
                </button>
                <button type="submit" className="btn-primary text-xs font-bold !py-2.5 !px-5 shadow-md">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
