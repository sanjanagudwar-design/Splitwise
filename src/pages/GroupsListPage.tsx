import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Users, Plus, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { calculateBalances } from '../lib/balanceUtils';
import { formatCurrency } from '../lib/formatters';

export const GroupsListPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<'Trip' | 'Apartment' | 'Work' | 'Other'>('Trip');

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const groups = api.getGroups();
  const allExpenses = api.getExpenses();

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

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight flex items-center gap-2.5">
            <Users className="w-7 h-7 text-primary" />
            <span>{t('dashboard.groupsTitle')}</span>
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage your trips, flatmate expenses, and group outings.
          </p>
        </div>
        <button
          onClick={() => setIsCreatingGroup(true)}
          className="btn-primary text-sm font-bold flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{t('dashboard.createGroup')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {groups.map((group) => {
          const groupExpenses = allExpenses.filter((e) => e.groupId === group.id);
          const balances = calculateBalances(groupExpenses, group.members);
          const userBal = balances[user.id]?.netPaise || 0;

          return (
            <Link
              key={group.id}
              to={`/group/${group.id}`}
              className="p-6 rounded-3xl bg-card border border-border shadow-soft hover:shadow-softHover hover:border-primary/40 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-1 rounded-lg bg-primary/10">
                    {group.category}
                  </span>
                  <div className="flex -space-x-2">
                    {group.members.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className={`w-7 h-7 rounded-full ring-2 ring-card ${m.avatarColor || 'bg-primary'} text-white text-[10px] font-bold flex items-center justify-center uppercase`}
                        title={m.name}
                      >
                        {m.name.slice(0, 2)}
                      </div>
                    ))}
                    {group.members.length > 4 && (
                      <div className="w-7 h-7 rounded-full ring-2 ring-card bg-muted text-white text-[10px] font-bold flex items-center justify-center">
                        +{group.members.length - 4}
                      </div>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-lg text-text group-hover:text-primary transition-colors">
                  {group.name}
                </h3>
                <p className="text-xs text-muted mt-1.5">
                  {t('group.memberCount_other', { count: group.members.length })} •{' '}
                  {t('group.expenseCount_other', { count: groupExpenses.length })}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-border flex items-center justify-between">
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
