import React, { useState } from 'react';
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
    // Include 3 other demo users
    const memberIds = allUsers.slice(0, 4).map((u) => u.id);
    const created = api.createGroup(newGroupName.trim(), newGroupCategory, memberIds);
    setNewGroupName('');
    setIsCreatingGroup(false);
    navigate(`/group/${created.id}`);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight">
            {t('dashboard.title')}
          </h1>
          <p className="text-sm text-muted mt-1">{t('dashboard.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            to="/settle-up"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-text hover:bg-bg text-sm font-semibold shadow-sm transition-colors"
          >
            <ArrowRightLeft className="w-4 h-4 text-accent" />
            <span>{t('nav.settleUp')}</span>
          </Link>
          <button
            onClick={() => setIsCreatingGroup(true)}
            className="btn-primary text-sm font-bold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{t('dashboard.createGroup')}</span>
          </button>
        </div>
      </div>

      {/* 3 Animated Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6" id="tour-summary-cards">
        {/* You are owed (Green) */}
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft relative overflow-hidden transition-all duration-200 hover:shadow-softHover">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('dashboard.totalOwed')}
            </span>
            <div className="p-2 rounded-xl bg-owed/10 text-owed">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl text-owed">
            <CountUp value={paiseToRupees(totalOwedPaise)} prefix="+" />
          </div>
          <p className="text-xs text-muted mt-2">
            {totalOwedPaise > 0 ? 'Your friends owe you this amount' : 'No one owes you right now'}
          </p>
        </div>

        {/* You owe (Orange) */}
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft relative overflow-hidden transition-all duration-200 hover:shadow-softHover">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('dashboard.totalOwe')}
            </span>
            <div className="p-2 rounded-xl bg-owe/10 text-owe">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl text-owe">
            <CountUp value={paiseToRupees(totalOwePaise)} prefix="-" />
          </div>
          <p className="text-xs text-muted mt-2">
            {totalOwePaise > 0 ? 'You need to pay your share' : 'You do not owe anything!'}
          </p>
        </div>

        {/* Net Balance */}
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft relative overflow-hidden transition-all duration-200 hover:shadow-softHover">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              {t('dashboard.netBalance')}
            </span>
            <div
              className={`p-2 rounded-xl ${
                netPaise > 0
                  ? 'bg-owed/10 text-owed'
                  : netPaise < 0
                  ? 'bg-owe/10 text-owe'
                  : 'bg-primary/10 text-primary'
              }`}
            >
              <Scale className="w-5 h-5" />
            </div>
          </div>
          <div
            className={`text-2xl sm:text-3xl ${
              netPaise > 0 ? 'text-owed' : netPaise < 0 ? 'text-owe' : 'text-text'
            }`}
          >
            <CountUp
              value={paiseToRupees(Math.abs(netPaise))}
              prefix={netPaise > 0 ? '+' : netPaise < 0 ? '-' : ''}
            />
          </div>
          <p className="text-xs text-muted mt-2 flex items-center gap-1">
            {netPaise === 0 ? (
              <>
                <CheckCircle className="w-3.5 h-3.5 text-owed" />
                <span>{t('dashboard.youAreSettledUp')}</span>
              </>
            ) : netPaise > 0 ? (
              'Overall positive balance'
            ) : (
              'Overall payment required'
            )}
          </p>
        </div>
      </div>

      {/* Main Grid: Groups & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Groups List */}
        <div className="lg:col-span-2 space-y-4" id="tour-groups-section">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-text flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <span>{t('dashboard.groupsTitle')}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                {groups.length}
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
                    className="p-5 rounded-2xl bg-card border border-border shadow-soft hover:shadow-softHover hover:border-primary/40 transition-all flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-primary px-2 py-0.5 rounded-md bg-primary/10">
                          {group.category}
                        </span>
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
                          {group.members.length > 4 && (
                            <div className="inline-block h-6 w-6 rounded-full ring-2 ring-card bg-muted text-white text-[9px] font-bold flex items-center justify-center">
                              +{group.members.length - 4}
                            </div>
                          )}
                        </div>
                      </div>

                      <h3 className="font-bold text-base text-text group-hover:text-primary transition-colors">
                        {group.name}
                      </h3>
                      <p className="text-xs text-muted mt-1">
                        {t('group.memberCount_other', { count: group.members.length })} •{' '}
                        {t('group.expenseCount_other', { count: groupExpenses.length })}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-border flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-muted block uppercase font-semibold">
                          {userBal > 0
                            ? t('dashboard.totalOwed')
                            : userBal < 0
                            ? t('dashboard.totalOwe')
                            : 'Status'}
                        </span>
                        <span
                          className={`text-sm font-bold font-mono ${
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
                      <div className="w-8 h-8 rounded-xl bg-bg flex items-center justify-center text-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all">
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
            <h2 className="text-lg font-bold text-text flex items-center gap-2">
              <Clock className="w-5 h-5 text-accent" />
              <span>{t('dashboard.recentActivity')}</span>
            </h2>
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
                  className="p-3 rounded-2xl bg-bg border border-border/70 hover:border-border transition-colors text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-text truncate max-w-[170px]">
                      {activity.groupName}
                    </span>
                    <span className="text-[10px] text-muted">{activity.timestamp}</span>
                  </div>
                  <p className="text-muted leading-relaxed">{activity.description}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Create Group Modal */}
      {isCreatingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-text mb-1">
              {t('dashboard.createGroup')}
            </h3>
            <p className="text-xs text-muted mb-4">
              Give your new group a memorable name and choose a category.
            </p>

            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5">
                  Group Name
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="e.g. Manali Trek, Flat 401, Dinner Club"
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1.5">
                  Category
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Trip', 'Apartment', 'Work', 'Other'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewGroupCategory(cat)}
                      className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all ${
                        newGroupCategory === cat
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-bg text-muted hover:text-text'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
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
    </div>
  );
};
