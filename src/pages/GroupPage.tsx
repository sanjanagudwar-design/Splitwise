import React, { useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Share2,
  Receipt,
  Scale,
  Users,
  PieChart,
  ArrowRightLeft,
  Check,
  UserPlus,
  Sparkles,
  Tag,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useEvenlyData } from '../lib/useEvenlyData';
import { calculateBalances, getGroupTransactions } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees } from '../lib/formatters';
import { AddExpenseModal } from '../components/expense/AddExpenseModal';
import { ManageMembersModal } from '../components/group/ManageMembersModal';
import { ExpenseLedgerList } from '../components/expense/ExpenseLedgerList';
import { type Expense, type User } from '../api/mockData';

export const GroupPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { currentUser, groups, expenses: allExpenses, allUsers } = useEvenlyData();

  const [activeTab, setActiveTab] = useState<'expenses' | 'balances' | 'members' | 'insights'>('expenses');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const group = groups.find((g) => g.id === id);

  if (!group) {
    return (
      <div className="text-center py-16 space-y-4 rounded-xl bg-card border border-border">
        <p className="text-base font-semibold text-text">Group not found</p>
        <Link to="/dashboard" className="btn-primary text-xs font-bold">
          {t('common.back')} to Dashboard
        </Link>
      </div>
    );
  }

  const expenses = allExpenses.filter((e) => e.groupId === group.id);
  const balances = calculateBalances(expenses, group.members);
  const userBalance = balances[currentUser.id]?.netPaise || 0;
  const totalGroupSpentPaise = expenses
    .filter((e) => !e.description.toLowerCase().startsWith('settlement:'))
    .reduce((sum: number, e: Expense) => sum + e.amountPaise, 0);
  const simplifiedTxs = getGroupTransactions(expenses, group);

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div>
      {/* Classic Splitwise Group Header Band (Flush inside Center Paper Sheet) */}
      <div className="border-b border-[#DDDDDD] dark:border-border">
        <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[4px] bg-[#0F766E] text-white flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-text tracking-tight truncate">
                  {group.name}
                </h1>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#0F766E]/10 text-[#0F766E] shrink-0">
                  {group.category}
                </span>
              </div>
              <p className="text-xs text-muted">
                {group.members.length} members • Total spent{' '}
                <span className="font-mono font-bold text-text">
                  {formatCurrency(paiseToRupees(totalGroupSpentPaise))}
                </span>
              </p>
            </div>
          </div>

          {/* Iconic Splitwise Group Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              id="tour-add-expense-btn"
              className="px-3 py-1.5 rounded-[4px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#C2410C] transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add an expense</span>
            </button>
            <Link
              to="/settle-up"
              className="px-3 py-1.5 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#115E59] transition-colors flex items-center gap-1"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Settle up</span>
            </Link>
            <button
              type="button"
              onClick={() => setIsManageMembersOpen(true)}
              className="px-2.5 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-text text-xs font-semibold flex items-center gap-1"
              title="Manage Members"
            >
              <UserPlus className="w-3.5 h-3.5 text-primary" />
              <span className="hidden sm:inline">Members</span>
            </button>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="px-2 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-text text-xs font-semibold flex items-center gap-1"
              title={t('group.inviteLink')}
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-muted" />
              )}
            </button>
          </div>
        </div>

        {/* Balance Summary Strip + Mobile Simplify Debts Toggle */}
        <div className="px-4 py-2.5 bg-card flex flex-wrap items-center justify-between gap-3 text-xs border-b border-[#EEEEEE] dark:border-border">
          <div>
            {userBalance > 0 ? (
              <span className="font-bold text-[#16A34A]">
                Overall, you are owed{' '}
                <span className="font-mono font-black">{formatCurrency(userBalance / 100)}</span> in this group
              </span>
            ) : userBalance < 0 ? (
              <span className="font-bold text-[#EA580C]">
                Overall, you owe{' '}
                <span className="font-mono font-black">{formatCurrency(Math.abs(userBalance) / 100)}</span> in this group
              </span>
            ) : (
              <span className="font-semibold text-muted">You are settled up in {group.name}.</span>
            )}
          </div>

          <label className="xl:hidden flex items-center gap-2 cursor-pointer text-[11px] font-bold text-text">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Simplify debts:</span>
            <input
              type="checkbox"
              checked={group.simplifyDebts !== false}
              onChange={() => api.toggleGroupSimplifyDebts(group.id)}
              className="accent-primary"
            />
          </label>
        </div>

        {/* Splitwise Group Tabs */}
        <div className="flex items-center gap-1 px-3 bg-[#F9F9F9] dark:bg-slate-900/50 overflow-x-auto">
          {(
            [
              { id: 'expenses', label: 'Expenses', icon: Receipt },
              { id: 'balances', label: 'Balances', icon: Scale },
              { id: 'members', label: 'Members', icon: Users },
              { id: 'insights', label: 'Totals', icon: PieChart },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-[#0F766E] text-[#0F766E] bg-card'
                    : 'border-transparent text-muted hover:text-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Month-Grouped Expandable Splitwise Expense Ledger */}
      {activeTab === 'expenses' && (
        <ExpenseLedgerList
          expenses={expenses}
          currentUserId={currentUser.id}
          allUsers={allUsers}
          groups={groups}
          emptyMessage={t('group.emptyExpenses')}
          onAddFirstClick={() => setIsAddExpenseOpen(true)}
        />
      )}

      {/* TAB 2: Group Balances & Simplified / Pairwise Transfers */}
      {activeTab === 'balances' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-card border border-border shadow-sm divide-y divide-border overflow-hidden">
            {group.members.map((member: User) => {
              const bal = balances[member.id]?.netPaise || 0;
              return (
                <div key={member.id} className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full ${member.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase`}
                    >
                      {member.name.slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-text">
                        {member.name} {member.id === currentUser.id && '(You)'}
                      </p>
                      <p className="text-[11px] text-muted font-mono">{member.upiId || member.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="block text-[10px] font-bold uppercase text-muted">
                      {bal > 0 ? 'gets back' : bal < 0 ? 'owes' : 'settled'}
                    </span>
                    <span
                      className={`text-sm font-mono font-black ${
                        bal > 0 ? 'text-[#16A34A]' : bal < 0 ? 'text-[#EA580C]' : 'text-muted'
                      }`}
                    >
                      {bal === 0 ? '₹0.00' : formatCurrency(Math.abs(bal) / 100)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-card border border-border shadow-sm p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold uppercase tracking-wider text-muted">
                {group.simplifyDebts !== false ? 'Simplified Repayments' : 'Raw Pairwise Repayments'}
              </span>
              <Link to="/settle-up" className="font-bold text-primary hover:underline">
                Open UPI Settle Up ➔
              </Link>
            </div>
            {simplifiedTxs.length === 0 ? (
              <p className="text-xs text-muted py-2">All balances in this group are settled!</p>
            ) : (
              <div className="divide-y divide-border">
                {simplifiedTxs.map((tx, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between text-xs">
                    <span>
                      <strong className="text-text">{tx.fromUserName}</strong> owes{' '}
                      <strong className="text-text">{tx.toUserName}</strong>
                    </span>
                    <span className="font-mono font-black text-primary">
                      {formatCurrency(tx.amountPaise / 100)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Members */}
      {activeTab === 'members' && (
        <div className="rounded-xl bg-card border border-border shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h3 className="text-sm font-bold text-text">Group Members ({group.members.length})</h3>
            <button
              type="button"
              onClick={() => setIsManageMembersOpen(true)}
              className="btn-primary text-xs font-bold !py-1.5 !px-3.5 flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add / Edit Members</span>
            </button>
          </div>
          <div className="divide-y divide-border">
            {group.members.map((m: User) => (
              <div key={m.id} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-[11px] font-bold flex items-center justify-center uppercase`}
                  >
                    {m.name.slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-bold text-text">
                      {m.name} {m.id === currentUser.id && '(You)'}
                    </p>
                    <p className="text-muted">{m.email}</p>
                  </div>
                </div>
                <span className="font-mono text-[11px] px-2.5 py-1 rounded-lg bg-bg border border-border">
                  {m.upiId || 'No UPI'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Category Totals */}
      {activeTab === 'insights' && (
        <div className="rounded-xl bg-card border border-border shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-text">Group Spending by Category</span>
            <span className="font-mono font-black text-primary">
              {formatCurrency(paiseToRupees(totalGroupSpentPaise))}
            </span>
          </div>
          {(() => {
            const nonSettlements = expenses.filter((e) => !e.description.toLowerCase().startsWith('settlement:'));
            const byCategory: Record<string, number> = {};
            let totalCatPaise = 0;
            nonSettlements.forEach((e) => {
              byCategory[e.category] = (byCategory[e.category] || 0) + e.amountPaise;
              totalCatPaise += e.amountPaise;
            });
            const entries = Object.entries(byCategory).sort(([, a], [, b]) => b - a);
            if (entries.length === 0) {
              return <p className="text-xs text-muted py-4">No category expenses recorded yet.</p>;
            }
            return (
              <div className="space-y-3">
                {entries.map(([cat, paise]) => {
                  const pct = totalCatPaise > 0 ? Math.round((paise / totalCatPaise) * 100) : 0;
                  return (
                    <div key={cat} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-text">{t(`categories.${cat}`)}</span>
                        <span className="font-mono font-bold text-text">
                          {formatCurrency(paise / 100)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-bg border border-border overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {isAddExpenseOpen && (
        <AddExpenseModal
          group={group}
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
        />
      )}

      {isManageMembersOpen && (
        <ManageMembersModal
          group={group}
          isOpen={isManageMembersOpen}
          onClose={() => setIsManageMembersOpen(false)}
          onGroupUpdated={() => {}}
        />
      )}
    </div>
  );
};
