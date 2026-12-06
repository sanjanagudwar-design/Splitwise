import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { QrCode, ArrowRightLeft, PieChart, Sparkles, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../../api/client';
import { useEvenlyData } from '../../lib/useEvenlyData';
import {
  calculateBalances,
  getFriendBalances,
  getGroupTransactions,
} from '../../lib/balanceUtils';
import { formatCurrency } from '../../lib/formatters';

export const SplitwiseRightRail: React.FC = () => {
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const { currentUser, groups, expenses, friends } = useEvenlyData();

  const isGroupView = location.pathname.startsWith('/group/') && id;
  const isFriendView = location.pathname.startsWith('/friend/') && id;

  const activeGroup = isGroupView ? groups.find((g) => g.id === id) : undefined;
  const friendSummaries = getFriendBalances(currentUser.id, expenses, groups, friends);
  const activeFriendSummary = isFriendView
    ? friendSummaries.find((f) => f.friend.id === id)
    : undefined;

  return (
    <aside className="hidden lg:flex flex-col w-[205px] shrink-0 space-y-4 text-xs">
      {/* 1. Group Balances + Simplify Debts Toggle (when inside a Group) */}
      {activeGroup && (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-1.5">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Group Balances
            </h3>
            <Link to="/settle-up" className="text-[11px] font-bold text-[#0F766E] hover:underline">
              Settle
            </Link>
          </div>

          {(() => {
            const gExpenses = expenses.filter((e) => e.groupId === activeGroup.id);
            const balances = calculateBalances(gExpenses, activeGroup.members);
            const simplified = getGroupTransactions(gExpenses, activeGroup);

            return (
              <>
                <div className="space-y-2.5">
                  {activeGroup.members.map((m) => {
                    const net = balances[m.id]?.netPaise || 0;
                    return (
                      <div key={m.id} className="flex items-center gap-2">
                        <div
                          className={`w-7 h-7 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-[10px] font-bold flex items-center justify-center uppercase shrink-0`}
                        >
                          {m.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0 leading-tight">
                          <span className="font-bold text-text block truncate">
                            {m.id === currentUser.id ? 'You' : m.name.split(' ')[0]}
                          </span>
                          <span
                            className={`text-[11px] font-semibold block ${
                              net > 0 ? 'text-[#16A34A]' : net < 0 ? 'text-[#EA580C]' : 'text-muted'
                            }`}
                          >
                            {net === 0
                              ? 'settled up'
                              : `${net > 0 ? 'gets back' : 'owes'} ${formatCurrency(
                                  Math.abs(net) / 100
                                )}`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2.5 border-t border-border space-y-1.5">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold text-text flex items-center gap-1 text-[11px]">
                      <Sparkles className="w-3 h-3 text-[#0F766E]" />
                      <span>Simplify debts</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={activeGroup.simplifyDebts !== false}
                      onChange={() => api.toggleGroupSimplifyDebts(activeGroup.id)}
                      className="accent-[#0F766E]"
                    />
                  </label>
                  <p className="text-[10px] text-muted leading-snug">
                    {activeGroup.simplifyDebts !== false
                      ? `${simplified.length} optimized transfer${simplified.length === 1 ? '' : 's'}.`
                      : `${simplified.length} raw pairwise debt${simplified.length === 1 ? '' : 's'}.`}
                  </p>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* 2. Friend Summary (when viewing a Friend 1-on-1) */}
      {activeFriendSummary && (
        <div className="space-y-2.5 pb-3 border-b border-border">
          <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
            Your Balance
          </h3>
          <div>
            <p className="text-xs text-muted">
              {activeFriendSummary.netPaise > 0
                ? `${activeFriendSummary.friend.name.split(' ')[0]} owes you`
                : activeFriendSummary.netPaise < 0
                ? `You owe ${activeFriendSummary.friend.name.split(' ')[0]}`
                : 'Settled up!'}
            </p>
            <p
              className={`text-lg font-black font-mono ${
                activeFriendSummary.netPaise > 0
                  ? 'text-[#16A34A]'
                  : activeFriendSummary.netPaise < 0
                  ? 'text-[#EA580C]'
                  : 'text-muted'
              }`}
            >
              {formatCurrency(Math.abs(activeFriendSummary.netPaise) / 100)}
            </p>
          </div>
          {activeFriendSummary.breakdown.length > 0 && (
            <div className="space-y-1 text-[11px]">
              {activeFriendSummary.breakdown.map((b) => (
                <div key={b.groupId} className="flex items-center justify-between">
                  <span className="text-muted truncate max-w-[120px]">{b.label}</span>
                  <span
                    className={`font-mono font-bold ${
                      b.netPaise > 0 ? 'text-[#16A34A]' : 'text-[#EA580C]'
                    }`}
                  >
                    {b.netPaise > 0 ? '+' : '-'}
                    {formatCurrency(Math.abs(b.netPaise) / 100)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Classic Splitwise Right-Rail Utility Box: Instant UPI Receive */}
      <div className="space-y-2.5">
        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
          Instant UPI Receive
        </h3>
        <div className="p-3 rounded-lg bg-card border border-border shadow-sm space-y-2.5">
          <div className="p-2 rounded bg-white border border-slate-200 flex items-center justify-center">
            <QRCodeSVG
              value={`upi://pay?pa=${currentUser.upiId || 'rahul@okaxis'}&pn=${encodeURIComponent(currentUser.name)}&cu=INR`}
              size={92}
            />
          </div>
          <div className="flex items-center justify-between gap-1 text-[11px]">
            <span className="font-mono font-bold text-text truncate">
              {currentUser.upiId || 'rahul@okaxis'}
            </span>
            <Link to="/profile" className="text-[#0F766E] font-bold hover:underline shrink-0">
              Edit
            </Link>
          </div>
          <Link
            to="/settle-up"
            className="w-full py-1.5 rounded bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-xs flex items-center justify-center gap-1 transition-colors"
          >
            <ArrowRightLeft className="w-3 h-3" />
            <span>Settle Up</span>
          </Link>
        </div>
      </div>

      {/* 4. Spending Charts Shortcut (Splitwise Style Card) */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
          Evenly Tools
        </h3>
        <Link
          to="/insights"
          className="p-2.5 rounded-lg bg-card border border-border hover:border-[#0F766E]/50 shadow-sm flex items-center gap-2.5 transition-colors group"
        >
          <div className="w-7 h-7 rounded bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center shrink-0">
            <PieChart className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-text block group-hover:text-[#0F766E]">
              Spending Charts
            </span>
            <span className="text-[10px] text-muted block truncate">
              Categories &amp; trends
            </span>
          </div>
        </Link>

        <div className="p-2.5 rounded-lg bg-card border border-border text-[10px] text-muted flex items-center gap-2">
          <QrCode className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
          <span>Zero-paise loss verified</span>
          <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0 ml-auto" />
        </div>
      </div>
    </aside>
  );
};
