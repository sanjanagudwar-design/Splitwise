import React, { useState } from 'react';
import {
  Utensils,
  Car,
  Zap,
  Film,
  ShoppingBag,
  Plane,
  Receipt,
  ArrowRightLeft,
  Pencil,
  Trash2,
  MessageSquare,
  Send,
  Paperclip,
  Repeat,
  ChevronDown,
} from 'lucide-react';
import { type Expense, type Group, type User } from '../../api/mockData';
import { api } from '../../api/client';
import { formatCurrency } from '../../lib/formatters';
import { AddExpenseModal } from './AddExpenseModal';

interface ExpenseLedgerListProps {
  expenses: Expense[];
  currentUserId: string;
  allUsers: User[];
  groups: Group[];
  emptyMessage?: string;
  onAddFirstClick?: () => void;
}

function getCategoryIcon(cat: Expense['category'], isSettlement: boolean) {
  if (isSettlement) return ArrowRightLeft;
  switch (cat) {
    case 'Food':
      return Utensils;
    case 'Transport':
      return Car;
    case 'Utilities':
      return Zap;
    case 'Entertainment':
      return Film;
    case 'Groceries':
    case 'Shopping':
      return ShoppingBag;
    case 'Travel':
      return Plane;
    default:
      return Receipt;
  }
}

function formatMonthHeading(dateStr: string): string {
  const [y, m] = dateStr.split('-');
  const year = Number(y);
  const month = Number(m);
  if (!year || !month) return dateStr;
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
    .format(new Date(year, month - 1, 1))
    .toUpperCase();
}

function formatDayParts(dateStr: string): { mon: string; day: string } {
  const [y, m, d] = dateStr.split('-');
  const dt = new Date(Number(y), Number(m) - 1, Number(d));
  if (Number.isNaN(dt.getTime())) return { mon: '---', day: '--' };
  return {
    mon: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(dt).toUpperCase(),
    day: String(dt.getDate()).padStart(2, '0'),
  };
}

export const ExpenseLedgerList: React.FC<ExpenseLedgerListProps> = ({
  expenses,
  currentUserId,
  allUsers,
  groups,
  emptyMessage = 'No expenses recorded yet.',
  onAddFirstClick,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const groupMap = new Map(groups.map((g) => [g.id, g]));

  const sorted = [...expenses].sort((a, b) => b.date.localeCompare(a.date));

  if (sorted.length === 0) {
    return (
      <div className="p-10 text-center rounded-2xl bg-card border border-dashed border-border space-y-3">
        <Receipt className="w-10 h-10 text-muted mx-auto stroke-1" />
        <p className="text-sm font-semibold text-text">{emptyMessage}</p>
        {onAddFirstClick && (
          <button onClick={onAddFirstClick} className="btn-coral text-xs font-bold">
            Add an expense
          </button>
        )}
      </div>
    );
  }

  // Group chronologically by Month Year
  const monthGroups: { heading: string; items: Expense[] }[] = [];
  sorted.forEach((exp) => {
    const heading = formatMonthHeading(exp.date);
    const last = monthGroups[monthGroups.length - 1];
    if (!last || last.heading !== heading) {
      monthGroups.push({ heading, items: [exp] });
    } else {
      last.items.push(exp);
    }
  });

  const handleDelete = (e: React.MouseEvent, exp: Expense) => {
    e.stopPropagation();
    if (confirm(`Delete "${exp.description}"? This updates all balances immediately.`)) {
      api.deleteExpense(exp.id);
    }
  };

  const handleCommentSubmit = (e: React.FormEvent, expenseId: string) => {
    e.preventDefault();
    const text = (commentDrafts[expenseId] || '').trim();
    if (!text) return;
    api.addExpenseComment(expenseId, text);
    setCommentDrafts({ ...commentDrafts, [expenseId]: '' });
  };

  return (
    <div className="space-y-4">
      {monthGroups.map((bucket) => (
        <div key={bucket.heading} className="space-y-1">
          {/* Splitwise Month Divider Header */}
          <div className="px-3 py-1.5 text-[11px] font-extrabold tracking-widest text-muted bg-bg/90 border-y border-border">
            {bucket.heading}
          </div>

          <div className="divide-y divide-border bg-card border-x border-b border-border rounded-b-xl overflow-hidden">
            {bucket.items.map((exp) => {
              const isSettlement = exp.description.toLowerCase().startsWith('settlement:');
              const Icon = getCategoryIcon(exp.category, isSettlement);
              const { mon, day } = formatDayParts(exp.date);
              const isExpanded = expandedId === exp.id;

              const myPaid = exp.paidBy.find((p) => p.userId === currentUserId);
              const mySplit = exp.splits.find((s) => s.userId === currentUserId);
              const netPaise = (myPaid?.amountPaise || 0) - (mySplit?.amountPaise || 0);
              const isInvolved = Boolean(
                (myPaid && myPaid.amountPaise > 0) || (mySplit && mySplit.amountPaise > 0)
              );

              const firstPayer = userMap.get(exp.paidBy[0]?.userId);
              const payerSummary =
                exp.paidBy.length > 1
                  ? `${exp.paidBy.length} people paid`
                  : firstPayer?.id === currentUserId
                  ? 'you paid'
                  : `${firstPayer?.name.split(' ')[0] || 'Someone'} paid`;

              const groupName =
                exp.groupId === 'non_group'
                  ? null
                  : groupMap.get(exp.groupId)?.name || null;

              return (
                <div key={exp.id} className="transition-colors">
                  {/* Main Splitwise Ledger Row */}
                  <div
                    onClick={() => setExpandedId(isExpanded ? null : exp.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpandedId(isExpanded ? null : exp.id);
                      }
                    }}
                    className="px-3 sm:px-4 py-3 flex items-center justify-between gap-2 sm:gap-3 hover:bg-bg/60 cursor-pointer"
                  >
                    {/* Date + Category Icon + Title */}
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div className="w-8 text-center shrink-0 leading-tight">
                        <span className="block text-[9px] font-bold text-muted">{mon}</span>
                        <span className="block text-sm font-black text-muted">{day}</span>
                      </div>

                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isSettlement
                            ? 'bg-emerald-500/15 text-[#16A34A]'
                            : 'bg-primary/10 text-primary'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs sm:text-sm font-bold text-text truncate">
                            {exp.description}
                          </h4>
                          {exp.recurrence && exp.recurrence !== 'none' && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[9px] font-bold uppercase shrink-0">
                              <Repeat className="w-2.5 h-2.5" />
                              {exp.recurrence}
                            </span>
                          )}
                          {(exp.comments?.length || 0) > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-muted shrink-0">
                              <MessageSquare className="w-3 h-3" />
                              {exp.comments?.length}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                          <span>
                            {payerSummary}{' '}
                            <span className="font-mono font-semibold text-text">
                              {formatCurrency(exp.amountPaise / 100)}
                            </span>
                          </span>
                          {groupName && (
                            <span className="hidden sm:inline text-[10px] px-1.5 py-0.2 rounded bg-bg border border-border">
                              {groupName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Lent / Borrowed Column + Expand Arrow */}
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right min-w-[78px]">
                        <span className="block text-[10px] text-muted leading-none">
                          {isSettlement
                            ? 'settled'
                            : !isInvolved
                            ? 'not involved'
                            : netPaise > 0
                            ? 'you lent'
                            : netPaise < 0
                            ? 'you borrowed'
                            : 'even'}
                        </span>
                        <span
                          className={`text-xs sm:text-sm font-mono font-black ${
                            netPaise > 0
                              ? 'text-[#16A34A]'
                              : netPaise < 0
                              ? 'text-[#EA580C]'
                              : 'text-muted'
                          }`}
                        >
                          {!isInvolved || netPaise === 0
                            ? '--'
                            : formatCurrency(Math.abs(netPaise) / 100)}
                        </span>
                      </div>

                      <ChevronDown
                        className={`w-4 h-4 text-muted transition-transform ${
                          isExpanded ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Classic Splitwise Expanded Expense Detail Drawer */}
                  {isExpanded && (
                    <div className="px-4 py-4 bg-bg/80 border-t border-border space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
                        <div className="space-y-0.5">
                          <span className="font-bold text-text text-sm">{exp.description}</span>
                          <p className="text-[11px] text-muted">
                            {formatCurrency(exp.amountPaise / 100)} • Added on {exp.date} • Split {exp.splitType}
                          </p>
                          {exp.notes && (
                            <p className="text-[11px] italic text-muted">Note: {exp.notes}</p>
                          )}
                          {exp.receiptUrl && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-primary font-semibold pt-0.5">
                              <Paperclip className="w-3 h-3" /> Receipt attached
                            </span>
                          )}
                        </div>

                        {!isSettlement && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingExpense(exp);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-border bg-card hover:border-primary text-text font-semibold flex items-center gap-1"
                            >
                              <Pencil className="w-3 h-3 text-primary" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDelete(e, exp)}
                              className="px-2.5 py-1.5 rounded-lg border border-border bg-card hover:border-danger text-danger font-semibold flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Payers & Participant Split Breakdown */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted block">
                            Paid By
                          </span>
                          {exp.paidBy.map((p) => {
                            const u = userMap.get(p.userId);
                            return (
                              <div key={p.userId} className="flex items-center justify-between">
                                <span className="font-semibold text-text">
                                  {u?.id === currentUserId ? 'You' : u?.name || 'Member'}
                                </span>
                                <span className="font-mono font-bold text-[#16A34A]">
                                  paid {formatCurrency(p.amountPaise / 100)}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted block">
                            Split Breakdown
                          </span>
                          {exp.splits.map((s) => {
                            const u = userMap.get(s.userId);
                            return (
                              <div key={s.userId} className="flex items-center justify-between">
                                <span className="font-semibold text-text">
                                  {u?.id === currentUserId ? 'You' : u?.name || 'Member'}
                                </span>
                                <span className="font-mono text-muted">
                                  owes {formatCurrency(s.amountPaise / 100)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Classic Splitwise Expense Comments Thread */}
                      <div className="pt-2 border-t border-border space-y-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          <span>Notes & Comments ({exp.comments?.length || 0})</span>
                        </span>

                        {exp.comments && exp.comments.length > 0 && (
                          <div className="space-y-1.5">
                            {exp.comments.map((cmt) => (
                              <div
                                key={cmt.id}
                                className="p-2 rounded-lg bg-card border border-border flex items-start justify-between gap-2"
                              >
                                <div>
                                  <span className="font-bold text-text mr-1.5">
                                    {cmt.userId === currentUserId ? 'You' : cmt.userName}:
                                  </span>
                                  <span className="text-muted">{cmt.text}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <form
                          onSubmit={(e) => handleCommentSubmit(e, exp.id)}
                          className="flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={commentDrafts[exp.id] || ''}
                            onChange={(e) =>
                              setCommentDrafts({ ...commentDrafts, [exp.id]: e.target.value })
                            }
                            placeholder="Add a comment..."
                            className="flex-1 px-3 py-1.5 rounded-lg border border-border bg-card text-text text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                          />
                          <button
                            type="submit"
                            disabled={!(commentDrafts[exp.id] || '').trim()}
                            className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold disabled:opacity-40 flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            <span>Post</span>
                          </button>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Edit Expense Modal */}
      {editingExpense && (
        <AddExpenseModal
          editingExpense={editingExpense}
          availableGroups={groups}
          isOpen={!!editingExpense}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </div>
  );
};
