import React, { useState, useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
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
  Sparkles,
  QrCode,
  ArrowUpRight,
  ArrowDownLeft,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { getUserOverallBalance, calculateBalances, simplifyDebts } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees, rupeesToPaise } from '../lib/formatters';
import { CountUp } from '../components/ui/CountUp';
import { QRCodeSVG } from 'qrcode.react';
import { AddExpenseModal } from '../components/expense/AddExpenseModal';
import { type Group } from '../api/mockData';

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<'Trip' | 'Apartment' | 'Work' | 'Other'>('Trip');

  // Add Expense modal state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [selectedGroupForExpense, setSelectedGroupForExpense] = useState<Group | null>(null);

  // Group search & filter
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // AI Smart Split Quick Bar state
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickPromptSuccess, setQuickPromptSuccess] = useState<string | null>(null);

  // UPI QR Modal state
  const [showQrModal, setShowQrModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Keyboard accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCreatingGroup(false);
        setShowQrModal(false);
        setIsAddExpenseOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const groups = api.getGroups();
  const allExpenses = api.getExpenses();
  const activities = api.getActivities();

  const { netPaise, totalOwedPaise, totalOwePaise } = getUserOverallBalance(
    user.id,
    allExpenses,
    groups
  );

  // Direct settlements involving current user
  const directTransfers: { from: string; to: string; amountPaise: number; groupName: string; isUserPayer: boolean; isUserReceiver: boolean }[] = [];
  groups.forEach((g) => {
    const gExpenses = allExpenses.filter((e) => e.groupId === g.id);
    const simplified = simplifyDebts(gExpenses, g.members);
    simplified.forEach((tx) => {
      const isUserPayer = tx.fromUserId === user.id;
      const isUserReceiver = tx.toUserId === user.id;
      if (isUserPayer || isUserReceiver) {
        directTransfers.push({
          from: tx.fromUserName,
          to: tx.toUserName,
          amountPaise: tx.amountPaise,
          groupName: g.name,
          isUserPayer,
          isUserReceiver,
        });
      }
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

  const handleOpenAddExpense = () => {
    if (groups.length > 0) {
      setSelectedGroupForExpense(groups[0]);
      setIsAddExpenseOpen(true);
    } else {
      setIsCreatingGroup(true);
    }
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
      colors: ['#0F766E', '#EA580C', '#16A34A'],
    });

    setQuickPromptSuccess(`Added ₹${amount} expense to ${targetGroup.name}!`);
    setQuickPrompt('');
    setRefreshKey((k) => k + 1);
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

  // Filter groups
  const filteredGroups = groups.filter((g) => {
    const matchesCategory = categoryFilter === 'All' || g.category === categoryFilter;
    const matchesSearch = g.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div key={refreshKey} className="space-y-8 max-w-7xl mx-auto">
      {/* 1. EXECUTIVE HEADER: Greeting & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">
              Financial Status: Active & Synced
            </span>
            <span className="text-xs font-mono text-muted">• {user.upiId}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-text tracking-tight">
            Welcome back, {user.name.split(' ')[0]} 👋
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            Here is your exact financial breakdown and pending settlements.
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleOpenAddExpense}
            className="btn-primary text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
          <Link
            to="/settle-up"
            className="btn-coral text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Smartphone className="w-4 h-4" />
            <span>Settle Up</span>
          </Link>
          <button
            onClick={() => setIsCreatingGroup(true)}
            className="btn-secondary text-xs sm:text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4 text-muted" />
            <span>New Group</span>
          </button>
        </div>
      </div>

      {/* 2. THREE SOLID EXECUTIVE BALANCE METRIC CARDS */}
      <div id="tour-summary-cards" className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: You are owed */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm hover:border-emerald-500/40 transition-colors space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-muted">
              You are owed
            </span>
            <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600">
              <ArrowDownLeft className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black font-mono text-[#16A34A] tracking-tight">
            <CountUp value={paiseToRupees(totalOwedPaise)} prefix="+" />
          </div>
          <p className="text-xs text-muted">
            Incoming funds from friends across active circles
          </p>
        </div>

        {/* Card 2: You owe */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-xs hover:border-orange-500/40 transition-colors space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-muted">
              You owe
            </span>
            <span className="p-1.5 rounded-lg bg-orange-500/10 text-orange-600">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black font-mono text-[#EA580C] tracking-tight">
            <CountUp value={paiseToRupees(totalOwePaise)} prefix="-" />
          </div>
          <p className="text-xs text-muted">
            Pending settlements to friends
          </p>
        </div>

        {/* Card 3: Net Balance */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-extrabold tracking-wider text-muted">
              Total Net Balance
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-bg border border-border text-muted">
              {netPaise > 0 ? 'In Credit' : netPaise < 0 ? 'In Debt' : 'Settled'}
            </span>
          </div>
          <div
            className={`text-3xl font-black font-mono tracking-tight ${
              netPaise > 0 ? 'text-[#16A34A]' : netPaise < 0 ? 'text-[#EA580C]' : 'text-text'
            }`}
          >
            <CountUp
              value={paiseToRupees(Math.abs(netPaise))}
              prefix={netPaise > 0 ? '+' : netPaise < 0 ? '-' : ''}
            />
          </div>
          <p className="text-xs text-muted">
            {netPaise === 0
              ? 'All even! You have no outstanding debts.'
              : netPaise > 0
              ? 'You are in positive net credit overall.'
              : 'You have a net outstanding balance.'}
          </p>
        </div>
      </div>

      {/* 3. SLEEK NATURAL-LANGUAGE QUICK SPLIT BAR */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2 text-primary shrink-0">
          <Sparkles className="w-4 h-4 text-[#EA580C]" />
          <span className="text-xs font-bold uppercase tracking-wide text-text">
            Smart Quick Split:
          </span>
        </div>

        <form onSubmit={handleQuickAiSplit} className="flex-1 flex items-center gap-2">
          <input
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="e.g. Goa Shack Dinner 2400 paid by Rahul split with everyone"
            className="flex-1 px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          <button
            type="submit"
            disabled={!quickPrompt.trim()}
            className="btn-primary text-xs font-bold !py-2 !px-4 flex items-center gap-1.5 shrink-0"
          >
            <span>Split</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {quickPromptSuccess && (
          <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-bold flex items-center gap-1.5">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{quickPromptSuccess}</span>
          </div>
        )}
      </div>

      {/* 4. TWO-COLUMN EXECUTIVE MASTER ARCHITECTURE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN (65% / 8 cols): Circles & Active Groups */}
        <div id="tour-groups-section" className="lg:col-span-8 space-y-5">
          {/* Group Header & Search/Filter Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-black text-text">Your Groups & Circles</h2>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                {groups.length}
              </span>
            </div>

            {/* Filter pills & search */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter groups..."
                  className="pl-8 pr-3 py-1.5 rounded-lg border border-border bg-bg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary w-36 sm:w-44"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-bg p-1 rounded-lg border border-border">
                {['All', 'Trip', 'Apartment', 'Work', 'Other'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                      categoryFilter === cat
                        ? 'bg-card text-primary shadow-sm'
                        : 'text-muted hover:text-text'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Group Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredGroups.map((group) => {
              const groupExpenses = allExpenses.filter((e) => e.groupId === group.id);
              const balances = calculateBalances(groupExpenses, group.members);
              const userBal = balances[user.id]?.netPaise || 0;

              return (
                <Link
                  key={group.id}
                  to={`/group/${group.id}`}
                  className="p-5 rounded-2xl bg-card border border-border shadow-xs hover:border-primary/40 hover:shadow-sm transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-bg border border-border flex items-center gap-1.5">
                        <span>{getCategoryEmoji(group.category)}</span>
                        <span className="text-text">{group.category}</span>
                      </span>

                      {/* Member Avatars */}
                      <div className="flex -space-x-1.5 overflow-hidden">
                        {group.members.slice(0, 4).map((m) => (
                          <div
                            key={m.id}
                            className={`inline-block h-6 w-6 rounded-full ring-2 ring-card ${m.avatarColor || 'bg-primary'} text-white text-[9px] font-bold flex items-center justify-center uppercase`}
                            title={m.name}
                          >
                            {m.name.slice(0, 2)}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-extrabold text-base text-text group-hover:text-primary transition-colors">
                        {group.name}
                      </h3>
                      <p className="text-xs text-muted mt-0.5">
                        {group.members.length} members • {groupExpenses.length} expenses
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-muted block uppercase font-bold tracking-wider">
                        {userBal > 0 ? 'You are owed' : userBal < 0 ? 'You owe' : 'Status'}
                      </span>
                      <span
                        className={`text-sm font-black font-mono ${
                          userBal > 0 ? 'text-[#16A34A]' : userBal < 0 ? 'text-[#EA580C]' : 'text-muted'
                        }`}
                      >
                        {userBal === 0 ? 'All settled' : formatCurrency(Math.abs(userBal) / 100)}
                      </span>
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-bg border border-border flex items-center justify-center text-muted group-hover:text-primary group-hover:border-primary/40 group-hover:translate-x-0.5 transition-all">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN (35% / 4 cols): Settle Up Widget & Activity */}
        <div className="lg:col-span-4 space-y-6">
          {/* Direct Settlement Action Card */}
          <div className="p-5 rounded-2xl bg-card border border-border shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-text flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-[#EA580C]" />
                <span>Instant Settle Up</span>
              </h3>
              <button
                onClick={() => setShowQrModal(true)}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>My QR</span>
              </button>
            </div>

            {directTransfers.length > 0 ? (
              <div className="space-y-2.5">
                {directTransfers.slice(0, 3).map((tx, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-bg border border-border/80 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-text">
                        {tx.isUserPayer ? `Pay ${tx.to}` : `${tx.from} pays you`}
                      </div>
                      <div className="text-[10px] text-muted">{tx.groupName}</div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`font-mono font-bold ${
                          tx.isUserPayer ? 'text-[#EA580C]' : 'text-[#16A34A]'
                        }`}
                      >
                        {formatCurrency(paiseToRupees(tx.amountPaise))}
                      </div>
                      <Link
                        to="/settle-up"
                        className="text-[10px] font-bold text-primary hover:underline"
                      >
                        {tx.isUserPayer ? 'Pay Now ➔' : 'Request ➔'}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-bg border border-border text-center text-xs text-muted">
                No direct settlements pending. All even!
              </div>
            )}

            <div className="pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted">
              <span>UPI: <span className="font-mono text-text font-bold">{user.upiId}</span></span>
              <button
                onClick={() => setShowQrModal(true)}
                className="font-bold text-primary hover:underline"
              >
                Show QR
              </button>
            </div>
          </div>

          {/* Recent Activity Feed */}
          <div className="p-5 rounded-2xl bg-card border border-border shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-text flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-muted" />
                <span>Recent Activity</span>
              </h3>
              <Link to="/history" className="text-xs font-bold text-primary hover:underline">
                View all
              </Link>
            </div>

            <div className="space-y-2.5">
              {activities.slice(0, 5).map((activity) => (
                <div
                  key={activity.id}
                  className="p-2.5 rounded-xl bg-bg border border-border text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-text truncate max-w-[140px]">
                      {activity.groupName}
                    </span>
                    <span className="text-[10px] text-muted font-mono">{activity.timestamp}</span>
                  </div>
                  <p className="text-muted leading-tight text-[11px]">{activity.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* UPI QR Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-card border border-border rounded-2xl p-6 shadow-xl text-center space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="font-black text-base text-text">Your UPI QR</h3>
              <button
                onClick={() => setShowQrModal(false)}
                className="p-1 rounded-lg text-muted hover:text-text"
              >
                ✕
              </button>
            </div>

            <div className="mx-auto w-48 h-48 p-3 rounded-xl bg-white shadow-sm flex items-center justify-center border border-slate-200">
              <QRCodeSVG
                value={`upi://pay?pa=${user.upiId || 'rahul@okaxis'}&pn=${encodeURIComponent(user.name)}&cu=INR`}
                size={160}
              />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-mono font-bold text-text">{user.upiId}</p>
              <p className="text-[11px] text-muted">Scan with Google Pay, PhonePe, or Paytm</p>
            </div>

            <button
              onClick={() => setShowQrModal(false)}
              className="w-full btn-primary text-xs font-bold !py-2.5"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      {isCreatingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-lg font-black text-text">
                {t('dashboard.createGroup')}
              </h3>
              <p className="text-xs text-muted mt-1">
                Give your new circle a name and category.
              </p>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
                  Group Name *
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g. Goa Trip, Flat 402, Friday Dinners"
                  className="w-full px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-text uppercase tracking-wider mb-1">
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
                          ? 'border-primary bg-primary/10 text-primary'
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
                <button type="submit" className="btn-primary text-xs font-bold !py-2 !px-4">
                  {t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global Add Expense Modal */}
      {isAddExpenseOpen && selectedGroupForExpense && (
        <AddExpenseModal
          group={selectedGroupForExpense}
          availableGroups={groups}
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
          onExpenseAdded={() => {
            setIsAddExpenseOpen(false);
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
};
