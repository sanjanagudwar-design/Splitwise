import React, { useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Plus,
  Share2,
  Receipt,
  Scale,
  Users,
  PieChart,
  ArrowRightLeft,
  Calendar,
  Trash2,
  Check,
  Tag,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { calculateBalances } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees } from '../lib/formatters';
import { AddExpenseModal } from '../components/expense/AddExpenseModal';
import { ManageMembersModal } from '../components/group/ManageMembersModal';
import { type Expense, type User } from '../api/mockData';
import { UserPlus } from 'lucide-react';

export const GroupPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<'expenses' | 'balances' | 'members' | 'insights'>('expenses');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const group = api.getGroupById(id || '');

  if (!group) {
    return (
      <div className="text-center py-16 space-y-4">
        <p className="text-base font-semibold text-text">Group not found</p>
        <Link to="/dashboard" className="btn-primary text-xs font-bold">
          {t('common.back')} to Dashboard
        </Link>
      </div>
    );
  }

  const expenses = api.getExpenses(group.id);
  const balances = calculateBalances(expenses, group.members);
  const userBalance = balances[user.id]?.netPaise || 0;

  const totalGroupSpentPaise = expenses.reduce((sum: number, e: Expense) => sum + e.amountPaise, 0);
  const userSharePaise = balances[user.id]?.sharePaise || 0;

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDeleteExpense = (expenseId: string) => {
    if (confirm(t('expense.deleteConfirm'))) {
      api.deleteExpense(expenseId);
      setRefreshKey((k) => k + 1);
    }
  };

  return (
    <div key={refreshKey} className="space-y-6 animate-in fade-in duration-200">
      {/* Back button & Actions */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsManageMembersOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-text hover:bg-bg text-xs font-semibold shadow-sm transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-primary" />
            <span>Manage Members</span>
          </button>

          <button
            onClick={handleCopyInvite}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-text hover:bg-bg text-xs font-semibold shadow-sm transition-colors"
            title={t('group.inviteLink')}
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-owed" />
                <span className="text-owed">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-muted" />
                <span>{t('group.inviteLink')}</span>
              </>
            )}
          </button>

          <Link
            to="/settle-up"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-border bg-card text-text hover:bg-bg text-xs font-semibold shadow-sm transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-accent" />
            <span>{t('group.settleUp')}</span>
          </Link>

          <button
            onClick={() => setIsAddExpenseOpen(true)}
            className="btn-primary text-xs font-bold !py-1.5 !px-3.5 flex items-center gap-1.5"
            id="tour-add-expense-btn"
          >
            <Plus className="w-4 h-4" />
            <span>{t('group.addExpense')}</span>
          </button>
        </div>
      </div>

      {/* Group Header Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-card via-card to-primary/5 border border-border shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-3 py-1 rounded-xl bg-primary/10 border border-primary/20">
              {group.category}
            </span>
            <span className="text-xs font-semibold text-muted">
              {t('group.memberCount_other', { count: group.members.length })}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-text tracking-tight">
            {group.name}
          </h1>

          <div className="flex items-center gap-2 pt-1">
            <div className="flex -space-x-2">
              {group.members.map((m: User) => (
                <div
                  key={m.id}
                  className={`w-8 h-8 rounded-full ring-2 ring-card ${m.avatarColor || 'bg-primary'} text-white text-[11px] font-bold flex items-center justify-center uppercase shadow-xs`}
                  title={`${m.name} (${m.email})`}
                >
                  {m.name.slice(0, 2)}
                </div>
              ))}
            </div>
            <span className="text-xs text-muted font-medium ml-1">
              {group.members.map((m: User) => m.name.split(' ')[0]).join(', ')}
            </span>
          </div>
        </div>

        {/* Financial Highlights */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-border md:pl-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted block mb-0.5">
              {t('group.totalSpent')}
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-text">
              {formatCurrency(paiseToRupees(totalGroupSpentPaise))}
            </span>
          </div>

          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted block mb-0.5">
              {t('group.yourShare')}
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono text-text">
              {formatCurrency(paiseToRupees(userSharePaise))}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted block mb-0.5">
              Your Net Balance
            </span>
            <span
              className={`text-xl sm:text-2xl font-black font-mono ${
                userBalance > 0
                  ? 'text-owed'
                  : userBalance < 0
                  ? 'text-owe'
                  : 'text-muted'
              }`}
            >
              {userBalance === 0
                ? 'Settled up'
                : `${userBalance > 0 ? '+' : '-'}${formatCurrency(
                    Math.abs(userBalance) / 100
                  )}`}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border overflow-x-auto pb-px">
        {(
          [
            { id: 'expenses', label: t('group.expensesTab'), icon: Receipt },
            { id: 'balances', label: t('group.balancesTab'), icon: Scale },
            { id: 'members', label: t('group.membersTab'), icon: Users },
            { id: 'insights', label: t('group.insightsTab'), icon: PieChart },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                isActive
                  ? 'border-primary text-primary bg-primary/5 rounded-t-xl'
                  : 'border-transparent text-muted hover:text-text hover:bg-card/40'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.id === 'expenses' && (
                <span className="ml-1 text-xs px-2 py-0.5 rounded-full bg-border text-muted font-bold">
                  {expenses.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}

      {/* 1. Expenses Tab */}
      {activeTab === 'expenses' && (
        <div className="space-y-3">
          {expenses.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-card border border-dashed border-border space-y-3">
              <Receipt className="w-12 h-12 text-muted mx-auto stroke-1" />
              <p className="text-sm font-semibold text-text">{t('group.emptyExpenses')}</p>
              <button
                onClick={() => setIsAddExpenseOpen(true)}
                className="btn-primary text-xs font-bold"
              >
                {t('group.addExpense')}
              </button>
            </div>
          ) : (
            expenses.map((expense: Expense) => {
              const mySplit = expense.splits.find((s) => s.userId === user.id);
              const myPaid = expense.paidBy.find((p) => p.userId === user.id);
              const primaryPayer =
                group.members.find((m: User) => m.id === expense.paidBy[0]?.userId)?.name || 'Someone';
              const payerLabel =
                expense.paidBy.length > 1
                  ? `${primaryPayer.split(' ')[0]} +${expense.paidBy.length - 1}`
                  : primaryPayer;
              const netForExpense = (myPaid?.amountPaise || 0) - (mySplit?.amountPaise || 0);
              const isInvolved = Boolean((myPaid && myPaid.amountPaise > 0) || (mySplit && mySplit.amountPaise > 0));

              return (
                <div
                  key={expense.id}
                  className="p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-soft flex items-center justify-between gap-4 hover:border-primary/30 transition-all"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Tag className="w-5 h-5" />
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm sm:text-base font-bold text-text truncate">
                        {expense.description}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-0.5">
                        <span className="font-medium text-text">
                          {payerLabel} paid {formatCurrency(expense.amountPaise / 100)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {expense.date}
                        </span>
                        {expense.notes && (
                          <>
                            <span>•</span>
                            <span className="italic truncate max-w-[150px]">{expense.notes}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Your balance on this specific bill */}
                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <span className="text-[10px] text-muted block uppercase font-semibold">
                        {netForExpense > 0 ? 'You lent' : netForExpense < 0 ? 'You owe' : 'Your share'}
                      </span>
                      <span
                        className={`text-sm sm:text-base font-mono font-bold ${
                          netForExpense > 0
                            ? 'text-owed'
                            : netForExpense < 0
                            ? 'text-owe'
                            : 'text-muted'
                        }`}
                      >
                        {!isInvolved
                          ? 'Not involved'
                          : netForExpense === 0
                          ? 'Settled'
                          : `${netForExpense > 0 ? '+' : '-'}${formatCurrency(Math.abs(netForExpense) / 100)}`}
                      </span>
                    </div>

                    <button
                      onClick={() => handleDeleteExpense(expense.id)}
                      className="p-2 rounded-xl text-muted hover:text-danger hover:bg-danger/10 transition-colors"
                      title={t('expense.deleteExpense')}
                      aria-label={t('expense.deleteExpense')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 2. Balances Tab */}
      {activeTab === 'balances' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {group.members.map((member: User) => {
            const bal = balances[member.id]?.netPaise || 0;
            return (
              <div
                key={member.id}
                className="p-5 rounded-2xl bg-card border border-border shadow-soft flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full ${member.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase shadow-sm`}
                  >
                    {member.name.slice(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-text">
                      {member.name} {member.id === user.id && `(${t('common.you')})`}
                    </h4>
                    <p className="text-xs text-muted font-mono">{member.upiId || 'No UPI ID'}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-muted block uppercase font-semibold">
                    {bal > 0 ? 'Gets back' : bal < 0 ? 'Owes' : 'Settled'}
                  </span>
                  <span
                    className={`text-sm sm:text-base font-mono font-bold ${
                      bal > 0 ? 'text-owed' : bal < 0 ? 'text-owe' : 'text-muted'
                    }`}
                  >
                    {bal === 0 ? '₹0.00' : formatCurrency(Math.abs(bal) / 100)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Members Tab */}
      {activeTab === 'members' && (
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
            <div>
              <h3 className="text-base font-bold text-text">
                {t('group.membersTab')} ({group.members.length})
              </h3>
              <p className="text-xs text-muted">People who can split expenses and settle dues in this group</p>
            </div>
            <button
              onClick={() => setIsManageMembersOpen(true)}
              className="btn-primary text-xs font-bold !py-2 !px-4 flex items-center gap-1.5 self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add / Edit Members</span>
            </button>
          </div>
          <div className="divide-y divide-border">
            {group.members.map((m: User) => (
              <div key={m.id} className="py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase shadow-sm`}
                  >
                    {m.name.slice(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-text">
                      {m.name} {m.id === user.id && `(${t('common.you')})`}
                    </h4>
                    <p className="text-xs text-muted">{m.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-semibold text-text bg-bg px-2.5 py-1 rounded-lg border border-border">
                    {m.upiId || 'No UPI set'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Insights Tab */}
      {activeTab === 'insights' && (
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-text">{t('group.insightsTab')}</h3>
              <p className="text-xs text-muted">
                Spending breakdown by category for {group.name} (excluding settlements):
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-primary">
              Total: {formatCurrency(paiseToRupees(expenses.filter((e) => !e.description.toLowerCase().startsWith('settlement:')).reduce((s, e) => s + e.amountPaise, 0)))}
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
              return (
                <p className="text-xs text-muted py-6 text-center">
                  No category spending recorded yet for this group.
                </p>
              );
            }
            return (
              <div className="space-y-3">
                {entries.map(([cat, paise]) => {
                  const pct = totalCatPaise > 0 ? Math.round((paise / totalCatPaise) * 100) : 0;
                  return (
                    <div key={cat} className="p-3.5 rounded-xl bg-bg border border-border space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-text">{t(`categories.${cat}`)}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-muted">{pct}%</span>
                          <span className="font-mono font-bold text-text">
                            {formatCurrency(paise / 100)}
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-card border border-border overflow-hidden">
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

      {/* Floating Add Expense Action Button */}
      <button
        onClick={() => setIsAddExpenseOpen(true)}
        className="fixed bottom-36 md:bottom-20 right-4 md:right-6 z-40 px-4 md:px-5 py-3 rounded-full bg-primary text-white shadow-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center gap-2 font-bold text-xs md:text-sm focus:outline-none focus:ring-4 focus:ring-primary/30"
      >
        <Plus className="w-5 h-5" />
        <span>{t('group.addExpense')}</span>
      </button>

      {/* Add Expense Modal */}
      {isAddExpenseOpen && (
        <AddExpenseModal
          group={group}
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
          onExpenseAdded={() => {
            setRefreshKey((k) => k + 1);
          }}
        />
      )}

      {/* Manage Members Modal */}
      {isManageMembersOpen && (
        <ManageMembersModal
          group={group}
          isOpen={isManageMembersOpen}
          onClose={() => setIsManageMembersOpen(false)}
          onGroupUpdated={() => {
            setRefreshKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
};
