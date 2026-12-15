import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  List,
  BarChart3,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEvenlyData } from '../lib/useEvenlyData';
import { getFriendBalances, getUserOverallBalance } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees } from '../lib/formatters';
import { CountUp } from '../components/ui/CountUp';
import { AddExpenseModal } from '../components/expense/AddExpenseModal';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { currentUser, groups, expenses, friends } = useEvenlyData();

  const [viewMode, setViewMode] = useState<'list' | 'chart'>('list');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const friendSummaries = getFriendBalances(currentUser.id, expenses, groups, friends);
  const { netPaise, totalOwedPaise, totalOwePaise } = getUserOverallBalance(
    currentUser.id,
    expenses,
    groups,
    friends
  );

  const youOweList = friendSummaries
    .filter((f) => f.netPaise < 0)
    .sort((a, b) => a.netPaise - b.netPaise);
  const owedToYouList = friendSummaries
    .filter((f) => f.netPaise > 0)
    .sort((a, b) => b.netPaise - a.netPaise);

  const maxAbsPaise = Math.max(1, ...friendSummaries.map((f) => Math.abs(f.netPaise)));

  const handleWhatsAppRemind = (friendName: string, amountPaise: number) => {
    const amt = formatCurrency(paiseToRupees(amountPaise));
    const msg = `Hey ${friendName.split(' ')[0]}! Friendly reminder from Evenly to settle ${amt}.${
      currentUser.upiId
        ? `\nPay via UPI: upi://pay?pa=${currentUser.upiId}&pn=${encodeURIComponent(
            currentUser.name
          )}&am=${paiseToRupees(amountPaise).toFixed(2)}&cu=INR`
        : ''
    }`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div>
      {/* CLASSIC SPLITWISE CENTER SHEET (Flush inside Layout paper column) */}
      <div>
        {/* Top Grey Header Block (Dashboard + Action Buttons + 3-Column Summary Strip) */}
        <div className="bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border">
          {/* Title & Signature Action Buttons */}
          <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-bold text-text tracking-tight">
              Dashboard
            </h1>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(true)}
                className="px-3 py-1.5 rounded-[4px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#C2410C] transition-colors"
              >
                Add an expense
              </button>
              <Link
                to="/settle-up"
                id="tour-settle-link"
                className="px-3 py-1.5 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#115E59] transition-colors"
              >
                Settle up
              </Link>
            </div>
          </div>

          {/* 3-Column Balance Summary Bar */}
          <div
            id="tour-summary-cards"
            className="grid grid-cols-3 divide-x divide-[#DDDDDD] dark:divide-border border-t border-[#DDDDDD] dark:border-border text-center"
          >
            <div className="py-2 px-2">
              <span className="text-[12px] font-normal text-[#999999] dark:text-muted block">total balance</span>
              <div
                className={`text-sm sm:text-[15px] font-bold font-mono ${
                  netPaise > 0
                    ? 'text-[#16A34A]'
                    : netPaise < 0
                    ? 'text-[#EA580C]'
                    : 'text-muted'
                }`}
              >
                <CountUp
                  value={paiseToRupees(Math.abs(netPaise))}
                  prefix={netPaise > 0 ? '+' : netPaise < 0 ? '-' : ''}
                />
              </div>
            </div>

            <div className="py-2 px-2">
              <span className="text-[12px] font-normal text-[#999999] dark:text-muted block">you owe</span>
              <div className="text-sm sm:text-[15px] font-bold font-mono text-[#EA580C]">
                <CountUp value={paiseToRupees(totalOwePaise)} />
              </div>
            </div>

            <div className="py-2 px-2">
              <span className="text-[12px] font-normal text-[#999999] dark:text-muted block">you are owed</span>
              <div className="text-sm sm:text-[15px] font-bold font-mono text-[#16A34A]">
                <CountUp value={paiseToRupees(totalOwedPaise)} />
              </div>
            </div>
          </div>
        </div>

        {/* Sub-header Bar: YOU OWE | [view as list / view as chart] | YOU ARE OWED */}
        <div
          id="tour-groups-section"
          className="px-3 sm:px-4 py-2 border-b border-[#EEEEEE] dark:border-border/80 flex items-center justify-between gap-2 bg-card"
        >
          <span className="text-[10px] sm:text-[12px] font-bold uppercase tracking-wide text-[#999999] dark:text-muted whitespace-nowrap">
            YOU OWE
          </span>

          <div className="inline-flex rounded-[4px] border border-[#CCCCCC] dark:border-border overflow-hidden text-[11px] font-medium shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-2 sm:px-2.5 py-0.5 flex items-center gap-1 whitespace-nowrap transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#EEEEEE] dark:bg-slate-700 text-text font-semibold shadow-inner'
                  : 'bg-card text-muted hover:text-text'
              }`}
            >
              <List className="w-3 h-3 shrink-0" />
              <span className="sm:hidden">list</span>
              <span className="hidden sm:inline">view as list</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`px-2 sm:px-2.5 py-0.5 border-l border-[#CCCCCC] dark:border-border flex items-center gap-1 whitespace-nowrap transition-colors ${
                viewMode === 'chart'
                  ? 'bg-[#EEEEEE] dark:bg-slate-700 text-text font-semibold shadow-inner'
                  : 'bg-card text-muted hover:text-text'
              }`}
            >
              <BarChart3 className="w-3 h-3 shrink-0" />
              <span className="sm:hidden">chart</span>
              <span className="hidden sm:inline">view as chart</span>
            </button>
          </div>

          <span className="text-[10px] sm:text-[12px] font-bold uppercase tracking-wide text-[#999999] dark:text-muted text-right whitespace-nowrap">
            YOU ARE OWED
          </span>
        </div>

        {/* Content Body */}
        {viewMode === 'list' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border min-h-[300px]">
            {/* LEFT COLUMN: YOU OWE */}
            <div className="p-4 space-y-4">
              {youOweList.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted space-y-1.5">
                  <CheckCircle2 className="w-7 h-7 text-[#16A34A] mx-auto opacity-75" />
                  <p className="font-semibold text-text">You do not owe anything</p>
                </div>
              ) : (
                youOweList.map((item) => (
                  <div key={item.friend.id} className="space-y-1">
                    <Link
                      to={`/friend/${item.friend.id}`}
                      className="flex items-center gap-2.5 group"
                    >
                      <div
                        className={`w-8 h-8 rounded-full ${item.friend.avatarColor || 'bg-primary'} text-white text-[10px] font-bold flex items-center justify-center uppercase shrink-0`}
                      >
                        {item.friend.name.slice(0, 2)}
                      </div>
                      <div className="min-w-0 leading-tight">
                        <span className="text-[13px] font-bold text-text group-hover:underline block truncate">
                          {item.friend.name}
                        </span>
                        <span className="text-xs font-bold text-[#EA580C]">
                          you owe{' '}
                          <span className="font-mono">
                            {formatCurrency(Math.abs(item.netPaise) / 100)}
                          </span>
                        </span>
                      </div>
                    </Link>

                    {/* Indented group breakdown sub-lines (Classic Splitwise!) */}
                    {item.breakdown.length > 0 && (
                      <ul className="pl-10 space-y-0.5 text-[11px] text-muted">
                        {item.breakdown.map((b) => (
                          <li key={b.groupId} className="truncate">
                            You {b.netPaise < 0 ? 'owe' : 'get back'}{' '}
                            <span
                              className={`font-mono font-semibold ${
                                b.netPaise < 0 ? 'text-[#EA580C]' : 'text-[#16A34A]'
                              }`}
                            >
                              {formatCurrency(Math.abs(b.netPaise) / 100)}
                            </span>{' '}
                            for &ldquo;{b.label}&rdquo;
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* RIGHT COLUMN: YOU ARE OWED */}
            <div className="p-4 space-y-4">
              {owedToYouList.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted space-y-1.5">
                  <CheckCircle2 className="w-7 h-7 text-muted mx-auto opacity-50" />
                  <p className="font-semibold text-text">You are not owed anything</p>
                </div>
              ) : (
                owedToYouList.map((item) => (
                  <div key={item.friend.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/friend/${item.friend.id}`}
                        className="flex items-center gap-2.5 group min-w-0"
                      >
                        <div
                          className={`w-8 h-8 rounded-full ${item.friend.avatarColor || 'bg-primary'} text-white text-[10px] font-bold flex items-center justify-center uppercase shrink-0`}
                        >
                          {item.friend.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0 leading-tight">
                          <span className="text-[13px] font-bold text-text group-hover:underline block truncate">
                            {item.friend.name}
                          </span>
                          <span className="text-xs font-bold text-[#16A34A]">
                            owes you{' '}
                            <span className="font-mono">
                              {formatCurrency(item.netPaise / 100)}
                            </span>
                          </span>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleWhatsAppRemind(item.friend.name, item.netPaise)}
                        title="Send WhatsApp reminder"
                        className="p-1.5 rounded hover:bg-bg text-muted hover:text-[#16A34A] transition-colors shrink-0"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {item.breakdown.length > 0 && (
                      <ul className="pl-10 space-y-0.5 text-[11px] text-muted">
                        {item.breakdown.map((b) => (
                          <li key={b.groupId} className="truncate">
                            {item.friend.name.split(' ')[0]}{' '}
                            {b.netPaise > 0 ? 'owes you' : 'gets back'}{' '}
                            <span
                              className={`font-mono font-semibold ${
                                b.netPaise > 0 ? 'text-[#16A34A]' : 'text-[#EA580C]'
                              }`}
                            >
                              {formatCurrency(Math.abs(b.netPaise) / 100)}
                            </span>{' '}
                            for &ldquo;{b.label}&rdquo;
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* SIGNATURE SPLITWISE BI-DIRECTIONAL CENTER-AXIS BALANCE CHART */
          <div className="p-5 sm:p-6 min-h-[300px] space-y-3">
            {friendSummaries.filter((f) => f.netPaise !== 0).length === 0 ? (
              <div className="py-12 text-center text-xs text-muted">
                All balances are settled — nothing to chart!
              </div>
            ) : (
              friendSummaries
                .filter((f) => f.netPaise !== 0)
                .sort((a, b) => b.netPaise - a.netPaise)
                .map((item) => {
                  const pct = Math.max(8, Math.round((Math.abs(item.netPaise) / maxAbsPaise) * 95));
                  const isPositive = item.netPaise > 0;

                  return (
                    <Link
                      key={item.friend.id}
                      to={`/friend/${item.friend.id}`}
                      className="grid grid-cols-2 items-center group py-1 hover:bg-bg/60 rounded transition-colors"
                    >
                      {/* LEFT HALF: YOU OWE (Bars grow right-to-left from center axis) */}
                      <div className="flex items-center justify-end pr-2 border-r-2 border-border min-h-[28px]">
                        {!isPositive ? (
                          <div className="w-full flex items-center justify-end gap-2">
                            <span className="text-[11px] font-semibold text-text truncate">
                              {item.friend.name.split(' ')[0]}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-[#EA580C] shrink-0">
                              -{formatCurrency(Math.abs(item.netPaise) / 100)}
                            </span>
                            <div
                              className="h-5 bg-[#EA580C] rounded-l shrink-0 transition-all"
                              style={{ width: `${Math.round(pct * 0.55)}%` }}
                            />
                          </div>
                        ) : (
                          <span className="text-[11px] font-semibold text-muted group-hover:text-text pr-2 truncate">
                            {item.friend.name}
                          </span>
                        )}
                      </div>

                      {/* RIGHT HALF: YOU ARE OWED (Bars grow left-to-right from center axis) */}
                      <div className="flex items-center justify-start pl-2 min-h-[28px]">
                        {isPositive ? (
                          <div className="w-full flex items-center justify-start gap-2">
                            <div
                              className="h-5 bg-[#16A34A] rounded-r shrink-0 transition-all"
                              style={{ width: `${Math.round(pct * 0.55)}%` }}
                            />
                            <span className="text-[11px] font-mono font-bold text-[#16A34A] shrink-0">
                              +{formatCurrency(item.netPaise / 100)}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </Link>
                  );
                })
            )}
          </div>
        )}

        {/* Helpful Quick-Start Strip when fresh account has no expenses yet */}
        {expenses.length === 0 && (
          <div className="mx-4 mb-4 p-4 rounded-[6px] border border-[#DDDDDD] dark:border-border bg-[#FAFAFA] dark:bg-slate-800/40 space-y-2.5">
            <p className="text-xs font-bold text-text">Get started with Evenly in 3 steps</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <Link
                to="/friends"
                className="px-3 py-2 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:border-[#0F766E] text-text font-semibold text-center transition-colors"
              >
                1. + Add a friend
              </Link>
              <Link
                to="/groups"
                className="px-3 py-2 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:border-[#0F766E] text-text font-semibold text-center transition-colors"
              >
                2. Create a group
              </Link>
              <button
                type="button"
                onClick={() => setIsAddExpenseOpen(true)}
                className="px-3 py-2 rounded-[4px] bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-center transition-colors"
              >
                3. Add first expense
              </button>
            </div>
          </div>
        )}
      </div>

      {isAddExpenseOpen && (
        <AddExpenseModal
          availableGroups={groups}
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
        />
      )}
    </div>
  );
};
