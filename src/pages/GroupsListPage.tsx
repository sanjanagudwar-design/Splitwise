import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Plus, ChevronRight, Tag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { useEvenlyData } from '../lib/useEvenlyData';
import { calculateBalances, getGroupTransactions, getUserOverallBalance } from '../lib/balanceUtils';
import { formatCurrency } from '../lib/formatters';

export const GroupsListPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { currentUser, groups, expenses, friends } = useEvenlyData();

  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupCategory, setNewGroupCategory] = useState<'Trip' | 'Apartment' | 'Work' | 'Other'>('Trip');

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const { netPaise } = getUserOverallBalance(currentUser.id, expenses, groups, friends);

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const memberIds = friends.slice(0, 3).map((u) => u.id);
    const created = api.createGroup(newGroupName.trim(), newGroupCategory, memberIds);
    setNewGroupName('');
    setIsCreatingGroup(false);
    navigate(`/group/${created.id}`);
  };

  return (
    <div>
      {/* Splitwise Android & Web Groups Overall Header Banner */}
      <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-muted">
            {netPaise > 0 ? (
              <>
                Overall, you are owed{' '}
                <span className="font-mono font-black text-[#16A34A]">
                  {formatCurrency(netPaise / 100)}
                </span>
              </>
            ) : netPaise < 0 ? (
              <>
                Overall, you owe{' '}
                <span className="font-mono font-black text-[#EA580C]">
                  {formatCurrency(Math.abs(netPaise) / 100)}
                </span>
              </>
            ) : (
              'Overall, you are settled up!'
            )}
          </p>
          <h1 className="text-xl font-bold text-text">Groups</h1>
        </div>

        <button
          type="button"
          onClick={() => setIsCreatingGroup(true)}
          className="px-3 py-1.5 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#115E59] transition-colors flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Start a new group</span>
        </button>
      </div>

      {/* Classic Splitwise Groups List with Member Breakdown Sub-lines */}
      <div className="divide-y divide-border">
        {groups.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted space-y-2">
            <p className="font-semibold text-text">No groups yet.</p>
            <p>Click &ldquo;Start a new group&rdquo; above to organize shared expenses for a trip or home.</p>
          </div>
        ) : (
        groups.map((group) => {
          const groupExpenses = expenses.filter((e) => e.groupId === group.id);
          const balances = calculateBalances(groupExpenses, group.members);
          const userBal = balances[currentUser.id]?.netPaise || 0;
          const groupTxs = getGroupTransactions(groupExpenses, group).filter(
            (tx) => tx.fromUserId === currentUser.id || tx.toUserId === currentUser.id
          );

          return (
            <Link
              key={group.id}
              to={`/group/${group.id}`}
              className="px-4 sm:px-6 py-4 flex items-start justify-between gap-3 hover:bg-bg/60 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#0F766E]/10 text-[#0F766E] border border-[#0F766E]/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Tag className="w-5 h-5" />
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm sm:text-base text-text truncate">
                      {group.name}
                    </h3>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-bg border border-border text-muted">
                      {group.category}
                    </span>
                  </div>

                  {groupTxs.length === 0 ? (
                    <p className="text-xs text-muted">No pending balances in this group</p>
                  ) : (
                    <div className="space-y-0.5 text-[11px] text-muted">
                      {groupTxs.slice(0, 3).map((tx, idx) => (
                        <p key={idx} className="truncate">
                          {tx.toUserId === currentUser.id ? (
                            <>
                              {tx.fromUserName.split(' ')[0]} owes you{' '}
                              <span className="font-mono font-bold text-[#16A34A]">
                                {formatCurrency(tx.amountPaise / 100)}
                              </span>
                            </>
                          ) : (
                            <>
                              You owe {tx.toUserName.split(' ')[0]}{' '}
                              <span className="font-mono font-bold text-[#EA580C]">
                                {formatCurrency(tx.amountPaise / 100)}
                              </span>
                            </>
                          )}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 pt-0.5">
                <div className="text-right">
                  {userBal === 0 ? (
                    <span className="text-xs text-muted font-medium">settled up</span>
                  ) : (
                    <>
                      <span
                        className={`block text-[10px] font-bold ${
                          userBal > 0 ? 'text-[#16A34A]' : 'text-[#EA580C]'
                        }`}
                      >
                        {userBal > 0 ? 'you are owed' : 'you owe'}
                      </span>
                      <span
                        className={`text-sm font-mono font-black ${
                          userBal > 0 ? 'text-[#16A34A]' : 'text-[#EA580C]'
                        }`}
                      >
                        {formatCurrency(Math.abs(userBal) / 100)}
                      </span>
                    </>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 text-muted" />
              </div>
            </Link>
          );
        })
        )}
      </div>

      {/* Create Group Modal */}
      {isCreatingGroup &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsCreatingGroup(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-card border border-border rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-3.5 bg-[#0F766E] text-white flex items-center justify-between">
                <h3 className="text-sm font-bold">{t('dashboard.createGroup')}</h3>
                <button type="button" onClick={() => setIsCreatingGroup(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateGroup} className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-muted uppercase tracking-wider mb-1">
                    Group Name *
                  </label>
                  <input
                    type="text"
                    autoFocus
                    required
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="e.g. Manali Trek, Flat 401, Dinner Club"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-muted uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Trip', 'Apartment', 'Work', 'Other'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewGroupCategory(cat)}
                        className={`py-2 px-3 rounded-xl border font-bold ${
                          newGroupCategory === cat
                            ? 'border-primary bg-primary/10 text-primary'
                            : 'border-border bg-bg text-muted'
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
                    className="px-4 py-2 rounded-xl font-semibold text-muted"
                  >
                    {t('expense.cancel')}
                  </button>
                  <button type="submit" className="btn-primary text-xs font-bold !py-2 !px-4">
                    {t('common.save')}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
