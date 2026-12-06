import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Plus,
  ArrowRightLeft,
  List,
  BarChart3,
  CheckCircle2,
  MessageCircle,
  Users,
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

  const maxAbsPaise = Math.max(
    1,
    ...friendSummaries.map((f) => Math.abs(f.netPaise))
  );

  const handleWhatsAppRemind = (friendName: string, amountPaise: number, upiId?: string) => {
    const amt = formatCurrency(paiseToRupees(amountPaise));
    const msg = `Hey ${friendName.split(' ')[0]}! Friendly reminder from Evenly to settle ${amt}.${
      currentUser.upiId ? `\nPay via UPI: upi://pay?pa=${currentUser.upiId}&pn=${encodeURIComponent(currentUser.name)}&am=${paiseToRupees(amountPaise).toFixed(2)}&cu=INR` : ''
    }`;
    void upiId;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-5">
      {/* MAIN SPLITWISE CENTER PANEL */}
      <div className="rounded-xl bg-card border border-border shadow-sm overflow-hidden">
        {/* Classic Splitwise Dashboard Header Bar */}
        <div className="px-4 sm:px-6 py-4 bg-bg/60 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-black text-text tracking-tight">
            Dashboard
          </h1>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              className="btn-coral text-xs sm:text-sm font-bold !py-2 !px-3.5 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add an expense</span>
            </button>
            <Link
              to="/settle-up"
              id="tour-settle-link"
              className="btn-primary text-xs sm:text-sm font-bold !py-2 !px-3.5 flex items-center gap-1.5"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>Settle up</span>
            </Link>
          </div>
        </div>

        {/* Classic 3-Column Balance Strip */}
        <div
          id="tour-summary-cards"
          className="grid grid-cols-3 divide-x divide-border border-b border-border bg-card text-center"
        >
          <div className="py-4 px-2 sm:px-4">
            <span className="text-[11px] font-bold text-muted block mb-0.5">total balance</span>
            <div
              className={`text-sm sm:text-xl font-black font-mono ${
                netPaise > 0 ? 'text-[#16A34A]' : netPaise < 0 ? 'text-[#EA580C]' : 'text-muted'
              }`}
            >
              <CountUp
                value={paiseToRupees(Math.abs(netPaise))}
                prefix={netPaise > 0 ? '+' : netPaise < 0 ? '-' : ''}
              />
            </div>
          </div>

          <div className="py-4 px-2 sm:px-4">
            <span className="text-[11px] font-bold text-muted block mb-0.5">you owe</span>
            <div className="text-sm sm:text-xl font-black font-mono text-[#EA580C]">
              <CountUp value={paiseToRupees(totalOwePaise)} />
            </div>
          </div>

          <div className="py-4 px-2 sm:px-4">
            <span className="text-[11px] font-bold text-muted block mb-0.5">you are owed</span>
            <div className="text-sm sm:text-xl font-black font-mono text-[#16A34A]">
              <CountUp value={paiseToRupees(totalOwedPaise)} />
            </div>
          </div>
        </div>

        {/* Classic Splitwise "YOU OWE / YOU ARE OWED" Sub-Header + View Toggle */}
        <div className="px-4 sm:px-6 py-2.5 bg-bg/40 border-b border-border flex items-center justify-between text-xs">
          <div className="hidden md:grid grid-cols-2 flex-1 font-extrabold uppercase tracking-wider text-muted text-[11px]">
            <span>YOU OWE</span>
            <span className="pl-6">YOU ARE OWED</span>
          </div>
          <span className="md:hidden font-extrabold uppercase tracking-wider text-muted text-[11px]">
            BALANCES
          </span>

          <div className="flex items-center rounded-lg border border-border bg-card p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-colors ${
                viewMode === 'list' ? 'bg-primary text-white' : 'text-muted hover:text-text'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>view as list</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-colors ${
                viewMode === 'chart' ? 'bg-primary text-white' : 'text-muted hover:text-text'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>view as chart</span>
            </button>
          </div>
        </div>

        {/* Content Body: List Mode vs Chart Mode */}
        {viewMode === 'list' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border">
            {/* LEFT COLUMN: YOU OWE */}
            <div className="p-4 sm:p-5 space-y-3">
              <span className="md:hidden text-[11px] font-extrabold uppercase tracking-wider text-muted block">
                YOU OWE
              </span>

              {youOweList.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted space-y-1.5">
                  <CheckCircle2 className="w-7 h-7 text-[#16A34A] mx-auto opacity-80" />
                  <p className="font-semibold text-text">You do not owe anything!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {youOweList.map((item) => (
                    <Link
                      key={item.friend.id}
                      to={`/friend/${item.friend.id}`}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-bg transition-colors group"
                    >
                      <div
                        className={`w-9 h-9 rounded-full ${item.friend.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase shrink-0 mt-0.5`}
                      >
                        {item.friend.name.slice(0, 2)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-bold text-text group-hover:text-primary truncate">
                            {item.friend.name}
                          </span>
                          <span className="text-xs font-mono font-black text-[#EA580C] shrink-0">
                            you owe {formatCurrency(Math.abs(item.netPaise) / 100)}
                          </span>
                        </div>
                        <div className="mt-1 space-y-0.5 text-[11px] text-muted">
                          {item.breakdown.map((b) => (
                            <p key={b.groupId} className="truncate">
                              You {b.netPaise < 0 ? 'owe' : 'get back'}{' '}
                              <span className="font-mono font-semibold text-text">
                                {formatCurrency(Math.abs(b.netPaise) / 100)}
                              </span>{' '}
                              for &ldquo;{b.label}&rdquo;
                            </p>
                          ))}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: YOU ARE OWED */}
            <div className="p-4 sm:p-5 space-y-3">
              <span className="md:hidden text-[11px] font-extrabold uppercase tracking-wider text-muted block">
                YOU ARE OWED
              </span>

              {owedToYouList.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted space-y-1.5">
                  <CheckCircle2 className="w-7 h-7 text-muted mx-auto opacity-60" />
                  <p className="font-semibold text-text">You are not owed any money.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {owedToYouList.map((item) => (
                    <div
                      key={item.friend.id}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-bg transition-colors group"
                    >
                      <div
                        className={`w-9 h-9 rounded-full ${item.friend.avatarColor || 'bg-primary'} text-white text-xs font-bold flex items-center justify-center uppercase shrink-0 mt-0.5`}
                      >
                        {item.friend.name.slice(0, 2)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <Link
                            to={`/friend/${item.friend.id}`}
                            className="text-sm font-bold text-text hover:text-primary truncate"
                          >
                            {item.friend.name}
                          </Link>
                          <span className="text-xs font-mono font-black text-[#16A34A] shrink-0">
                            owes you {formatCurrency(item.netPaise / 100)}
                          </span>
                        </div>
                        <div className="mt-1 space-y-0.5 text-[11px] text-muted">
                          {item.breakdown.map((b) => (
                            <p key={b.groupId} className="truncate">
                              {item.friend.name.split(' ')[0]}{' '}
                              {b.netPaise > 0 ? 'owes you' : 'gets back'}{' '}
                              <span className="font-mono font-semibold text-text">
                                {formatCurrency(Math.abs(b.netPaise) / 100)}
                              </span>{' '}
                              for &ldquo;{b.label}&rdquo;
                            </p>
                          ))}
                        </div>
                        <div className="mt-1.5 flex items-center gap-3 text-[11px] font-bold">
                          <Link
                            to={`/friend/${item.friend.id}`}
                            className="text-primary hover:underline"
                          >
                            View details
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              handleWhatsAppRemind(
                                item.friend.name,
                                item.netPaise,
                                item.friend.upiId
                              )
                            }
                            className="text-[#16A34A] hover:underline flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>Remind</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Chart View Mode (Splitwise Balance Chart) */
          <div className="p-5 sm:p-6 space-y-3">
            {friendSummaries.filter((f) => f.netPaise !== 0).length === 0 ? (
              <p className="text-center text-xs text-muted py-8">
                Everyone is settled up — no open balances to chart!
              </p>
            ) : (
              friendSummaries
                .filter((f) => f.netPaise !== 0)
                .sort((a, b) => b.netPaise - a.netPaise)
                .map((item) => {
                  const pct = Math.max(8, Math.round((Math.abs(item.netPaise) / maxAbsPaise) * 100));
                  const isPositive = item.netPaise > 0;
                  return (
                    <Link
                      key={item.friend.id}
                      to={`/friend/${item.friend.id}`}
                      className="block p-2.5 rounded-xl hover:bg-bg transition-colors space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-text">{item.friend.name}</span>
                        <span
                          className={`font-mono font-black ${
                            isPositive ? 'text-[#16A34A]' : 'text-[#EA580C]'
                          }`}
                        >
                          {isPositive ? '+' : '-'}
                          {formatCurrency(Math.abs(item.netPaise) / 100)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-bg border border-border rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isPositive ? 'bg-[#16A34A]' : 'bg-[#EA580C]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </Link>
                  );
                })
            )}
          </div>
        )}
      </div>

      {/* Compact Active Groups Strip (also satisfies tour #tour-groups-section & tablet access) */}
      <div
        id="tour-groups-section"
        className="rounded-xl bg-card border border-border shadow-sm p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-muted flex items-center gap-1.5">
            <Users className="w-4 h-4 text-primary" />
            <span>Your Active Groups ({groups.length})</span>
          </h2>
          <Link to="/groups" className="text-xs font-bold text-primary hover:underline">
            View all groups
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {groups.map((g) => (
            <Link
              key={g.id}
              to={`/group/${g.id}`}
              className="p-3 rounded-xl bg-bg border border-border hover:border-primary/50 transition-colors flex items-center justify-between text-xs"
            >
              <div className="min-w-0">
                <span className="font-bold text-text block truncate">{g.name}</span>
                <span className="text-[10px] text-muted">{g.members.length} members</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-card border border-border text-primary shrink-0">
                Open
              </span>
            </Link>
          ))}
        </div>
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
