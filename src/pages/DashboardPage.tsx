import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  TrendingUp,
  TrendingDown,
  Scale,
  Plus,
  ArrowRight,
  ArrowRightLeft,
  Users,
  Clock,
  CheckCircle,
  Sparkles,
  PieChart,
  History,
  Smartphone,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { getUserOverallBalance, calculateBalances } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees } from '../lib/formatters';
import { CountUp } from '../components/ui/CountUp';

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<'Trip' | 'Apartment' | 'Work' | 'Other'>('Trip');

  // Keyboard accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCreatingGroup(false);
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
      {/* Welcome & Top Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 rounded-full bg-primary/10">
              Personal Ledger
            </span>
            <span className="text-xs text-muted font-medium font-mono">ID: {user.email}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-text tracking-tight mt-1 flex items-center gap-2">
            <span>Welcome back, {user.name.split(' ')[0]}</span>
            <span className="animate-wave inline-block origin-bottom-right">👋</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-0.5">
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/settle-up"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-accent/30 bg-accent/10 hover:bg-accent/20 text-accent font-bold text-xs sm:text-sm shadow-sm transition-all"
          >
            <Smartphone className="w-4 h-4" />
            <span>1-Tap Settle Up</span>
          </Link>
          <button
            onClick={() => setIsCreatingGroup(true)}
            className="btn-primary text-xs sm:text-sm font-bold flex items-center gap-2 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>{t('dashboard.createGroup')}</span>
          </button>
        </div>
      </div>

      {/* 3 High-Vibe Animated Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5" id="tour-summary-cards">
        {/* You are owed (Green) */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-owed/10 via-card to-card border border-owed/30 shadow-soft relative overflow-hidden transition-all duration-300 hover:shadow-softHover hover:-translate-y-0.5 glow-owed">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-owed animate-pulse" />
              {t('dashboard.totalOwed')}
            </span>
            <div className="p-2.5 rounded-2xl bg-owed/15 text-owed shadow-xs">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono text-owed tracking-tight">
            <CountUp value={paiseToRupees(totalOwedPaise)} prefix="+" />
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-owed/15 text-xs">
            <span className="text-muted">
              {totalOwedPaise > 0 ? 'Friends owe you' : 'No pending credits'}
            </span>
            {totalOwedPaise > 0 && (
              <Link to="/settle-up" className="text-owed font-bold hover:underline flex items-center gap-0.5">
                <span>Collect</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* You owe (Orange) */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-owe/10 via-card to-card border border-owe/30 shadow-soft relative overflow-hidden transition-all duration-300 hover:shadow-softHover hover:-translate-y-0.5 glow-owe">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-owe animate-pulse" />
              {t('dashboard.totalOwe')}
            </span>
            <div className="p-2.5 rounded-2xl bg-owe/15 text-owe shadow-xs">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono text-owe tracking-tight">
            <CountUp value={paiseToRupees(totalOwePaise)} prefix="-" />
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-owe/15 text-xs">
            <span className="text-muted">
              {totalOwePaise > 0 ? 'Your share to pay' : 'Zero debt! All clear'}
            </span>
            {totalOwePaise > 0 && (
              <Link to="/settle-up" className="text-owe font-bold hover:underline flex items-center gap-0.5">
                <span>Pay via UPI</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Net Balance (Indigo / State dependent) */}
        <div
          className={`p-6 rounded-3xl bg-gradient-to-br ${
            netPaise > 0
              ? 'from-owed/10 via-card to-card border-owed/30 glow-owed'
              : netPaise < 0
              ? 'from-owe/10 via-card to-card border-owe/30 glow-owe'
              : 'from-primary/10 via-card to-card border-primary/30 glow-primary'
          } border shadow-soft relative overflow-hidden transition-all duration-300 hover:shadow-softHover hover:-translate-y-0.5`}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-primary" />
              {t('dashboard.netBalance')}
            </span>
            <div
              className={`p-2.5 rounded-2xl ${
                netPaise > 0
                  ? 'bg-owed/15 text-owed'
                  : netPaise < 0
                  ? 'bg-owe/15 text-owe'
                  : 'bg-primary/15 text-primary'
              } shadow-xs`}
            >
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <div
            className={`text-3xl sm:text-4xl font-black font-mono tracking-tight ${
              netPaise > 0 ? 'text-owed' : netPaise < 0 ? 'text-owe' : 'text-text'
            }`}
          >
            <CountUp
              value={paiseToRupees(Math.abs(netPaise))}
              prefix={netPaise > 0 ? '+' : netPaise < 0 ? '-' : ''}
            />
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border/40 text-xs">
            <span className="text-muted flex items-center gap-1">
              {netPaise === 0 ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-owed" />
                  <span>{t('dashboard.youAreSettledUp')}</span>
                </>
              ) : netPaise > 0 ? (
                'You are in net credit'
              ) : (
                'Settlement needed'
              )}
            </span>
            <span className="font-mono text-[11px] font-bold text-muted">INR</span>
          </div>
        </div>
      </div>

      {/* Quick Access Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/80 shadow-xs">
        <span className="text-xs font-bold uppercase tracking-wider text-muted px-2">
          Quick Shortcuts:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/settle-up"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg hover:bg-card border border-border text-xs font-bold text-text hover:text-primary transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-accent" />
            <span>Settle Up Debts</span>
          </Link>
          <Link
            to="/history"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg hover:bg-card border border-border text-xs font-bold text-text hover:text-primary transition-colors"
          >
            <History className="w-3.5 h-3.5 text-primary" />
            <span>Activity Ledger & CSV</span>
          </Link>
          <Link
            to="/insights"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg hover:bg-card border border-border text-xs font-bold text-text hover:text-primary transition-colors"
          >
            <PieChart className="w-3.5 h-3.5 text-amber-500" />
            <span>Spending Analytics</span>
          </Link>
        </div>
      </div>

      {/* Main Grid: Groups & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Groups List */}
        <div className="lg:col-span-2 space-y-4" id="tour-groups-section">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-text flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <span>{t('dashboard.groupsTitle')}</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                {groups.length} active
              </span>
            </h2>
          </div>

          {groups.length === 0 ? (
            <div className="p-8 rounded-3xl bg-card border border-dashed border-border text-center space-y-3">
              <Users className="w-12 h-12 text-muted mx-auto stroke-1" />
              <p className="text-sm font-semibold text-text">{t('dashboard.noGroups')}</p>
              <p className="text-xs text-muted max-w-sm mx-auto">{t('dashboard.noGroupsPrompt')}</p>
              <button
                onClick={() => setIsCreatingGroup(true)}
                className="btn-primary text-xs font-bold"
              >
                {t('dashboard.createGroup')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {groups.map((group) => {
                const groupExpenses = allExpenses.filter((e) => e.groupId === group.id);
                const balances = calculateBalances(groupExpenses, group.members);
                const userBal = balances[user.id]?.netPaise || 0;

                return (
                  <Link
                    key={group.id}
                    to={`/group/${group.id}`}
                    className="p-5 rounded-3xl bg-card border border-border/80 shadow-soft hover:shadow-softHover hover:border-primary/50 transition-all flex flex-col justify-between group hover:-translate-y-1 duration-200"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-bg border border-border/70 flex items-center gap-1.5">
                          <span>{getCategoryEmoji(group.category)}</span>
                          <span className="text-text">{group.category}</span>
                        </span>
                        <div className="flex -space-x-2 overflow-hidden">
                          {group.members.slice(0, 4).map((m) => (
                            <div
                              key={m.id}
                              className={`inline-block h-7 w-7 rounded-full ring-2 ring-card ${m.avatarColor || 'bg-primary'} text-white text-[10px] font-bold flex items-center justify-center uppercase shadow-xs`}
                              title={m.name}
                            >
                              {m.name.slice(0, 2)}
                            </div>
                          ))}
                          {group.members.length > 4 && (
                            <div className="inline-block h-7 w-7 rounded-full ring-2 ring-card bg-muted text-white text-[10px] font-bold flex items-center justify-center">
                              +{group.members.length - 4}
                            </div>
                          )}
                        </div>
                      </div>

                      <h3 className="font-extrabold text-base text-text group-hover:text-primary transition-colors">
                        {group.name}
                      </h3>
                      <p className="text-xs text-muted mt-1">
                        {t('group.memberCount_other', { count: group.members.length })} •{' '}
                        {t('group.expenseCount_other', { count: groupExpenses.length })}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-border/60 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-muted block uppercase font-bold tracking-wider">
                          {userBal > 0
                            ? t('dashboard.totalOwed')
                            : userBal < 0
                            ? t('dashboard.totalOwe')
                            : 'Status'}
                        </span>
                        <span
                          className={`text-sm font-black font-mono ${
                            userBal > 0
                              ? 'text-owed'
                              : userBal < 0
                              ? 'text-owe'
                              : 'text-muted'
                          }`}
                        >
                          {userBal === 0
                            ? 'Settled up'
                            : formatCurrency(Math.abs(userBal) / 100)}
                        </span>
                      </div>
                      <div className="w-8 h-8 rounded-xl bg-bg border border-border/60 flex items-center justify-center text-muted group-hover:text-primary group-hover:border-primary/40 group-hover:translate-x-1 transition-all">
                        <ArrowRight className="w-4 h-4" />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 1 Col: Recent Activity */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-text flex items-center gap-2">
              <Clock className="w-5 h-5 text-accent" />
              <span>{t('dashboard.recentActivity')}</span>
            </h2>
            <Link to="/history" className="text-xs font-bold text-primary hover:underline">
              View all
            </Link>
          </div>

          <div className="p-4 rounded-3xl bg-card border border-border shadow-soft space-y-3">
            {activities.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">
                {t('dashboard.noActivity')}
              </p>
            ) : (
              activities.slice(0, 6).map((activity) => (
                <div
                  key={activity.id}
                  className="p-3.5 rounded-2xl bg-bg border border-border/70 hover:border-primary/30 transition-all text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-text truncate max-w-[170px]">
                      {activity.groupName}
                    </span>
                    <span className="text-[10px] text-muted font-mono">{activity.timestamp}</span>
                  </div>
                  <p className="text-muted leading-relaxed font-medium">{activity.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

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
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-semibold"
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
                          ? 'border-primary bg-primary/10 text-primary shadow-xs'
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
