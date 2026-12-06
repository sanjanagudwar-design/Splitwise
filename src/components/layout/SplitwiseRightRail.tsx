import React from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { QrCode, ArrowRightLeft, PieChart, Sparkles } from 'lucide-react';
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
    <aside className="hidden xl:flex flex-col w-64 shrink-0 space-y-5 text-xs">
      {/* 1. Group Balances + Simplify Debts Toggle (when inside a Group) */}
      {activeGroup && (
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm space-y-3.5">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted">
              Group Balances
            </h3>
            <Link to="/settle-up" className="text-[11px] font-bold text-primary hover:underline">
              Settle up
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
                      <div key={m.id} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-6 h-6 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-[9px] font-bold flex items-center justify-center uppercase shrink-0`}
                          >
                            {m.name.slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-text block truncate">
                              {m.id === currentUser.id ? 'You' : m.name.split(' ')[0]}
                            </span>
                            <span className="text-[10px] text-muted block leading-tight">
                              {net > 0 ? 'gets back' : net < 0 ? 'owes' : 'settled up'}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`font-mono font-bold shrink-0 ${
                            net > 0 ? 'text-[#16A34A]' : net < 0 ? 'text-[#EA580C]' : 'text-muted'
                          }`}
                        >
                          {net === 0 ? '₹0' : formatCurrency(Math.abs(net) / 100)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Classic Splitwise "Simplify group debts" Switch */}
                <div className="pt-3 border-t border-border space-y-2">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="font-bold text-text flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      <span>Simplify group debts</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={activeGroup.simplifyDebts !== false}
                      onChange={() => api.toggleGroupSimplifyDebts(activeGroup.id)}
                      className="sr-only peer"
                    />
                    <div className="w-8 h-4.5 bg-border rounded-full peer peer-checked:bg-primary relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:after:translate-x-3.5" />
                  </label>
                  <p className="text-[10px] text-muted leading-snug">
                    {activeGroup.simplifyDebts !== false
                      ? `Active: condensed to ${simplified.length} optimal payment${simplified.length === 1 ? '' : 's'}.`
                      : `Off: showing ${simplified.length} raw pairwise debt${simplified.length === 1 ? '' : 's'}.`}
                  </p>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* 2. Friend Summary Rail (when viewing a Friend 1-on-1) */}
      {activeFriendSummary && (
        <div className="p-4 rounded-xl bg-card border border-border shadow-sm space-y-3">
          <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted border-b border-border pb-2">
            Your Balance
          </h3>
          <div>
            <p className="text-xs text-muted">
              {activeFriendSummary.netPaise > 0
                ? `${activeFriendSummary.friend.name.split(' ')[0]} owes you`
                : activeFriendSummary.netPaise < 0
                ? `You owe ${activeFriendSummary.friend.name.split(' ')[0]}`
                : 'All settled up!'}
            </p>
            <p
              className={`text-xl font-black font-mono mt-0.5 ${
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
            <div className="pt-2 border-t border-border space-y-1.5">
              {activeFriendSummary.breakdown.map((b) => (
                <div key={b.groupId} className="flex items-center justify-between text-[11px]">
                  <span className="text-muted truncate max-w-[130px]">{b.label}</span>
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

      {/* 3. Personal UPI Instant Receive QR Card */}
      <div className="p-4 rounded-xl bg-card border border-border shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-muted flex items-center gap-1">
            <QrCode className="w-3.5 h-3.5 text-primary" />
            <span>Your UPI ID</span>
          </h3>
          <Link to="/profile" className="text-[10px] font-bold text-primary hover:underline">
            Edit
          </Link>
        </div>
        <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
          <QRCodeSVG
            value={`upi://pay?pa=${currentUser.upiId || 'rahul@okaxis'}&pn=${encodeURIComponent(currentUser.name)}&cu=INR`}
            size={112}
          />
        </div>
        <p className="text-[11px] font-mono font-bold text-center text-text truncate">
          {currentUser.upiId || 'rahul.sharma@okaxis'}
        </p>
        <Link
          to="/settle-up"
          className="w-full py-2 rounded-xl bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors"
        >
          <ArrowRightLeft className="w-3.5 h-3.5" />
          <span>Go to Settle Up</span>
        </Link>
      </div>

      {/* 4. Spending Charts Shortcut */}
      <Link
        to="/insights"
        className="p-3.5 rounded-xl bg-card border border-border hover:border-primary/40 shadow-sm flex items-center justify-between transition-colors group"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <PieChart className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-text block group-hover:text-primary">
              Spending Trends
            </span>
            <span className="text-[10px] text-muted">Category & monthly charts</span>
          </div>
        </div>
      </Link>
    </aside>
  );
};
