import React, { useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Plus,
  ArrowRightLeft,
  MessageCircle,
  QrCode,
  CheckCircle,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { useEvenlyData } from '../lib/useEvenlyData';
import { getFriendBalances } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees } from '../lib/formatters';
import { AddExpenseModal } from '../components/expense/AddExpenseModal';
import { ExpenseLedgerList } from '../components/expense/ExpenseLedgerList';

export const FriendPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { currentUser, groups, expenses, friends, allUsers } = useEvenlyData();

  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [settledNotice, setSettledNotice] = useState<string | null>(null);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const friend = allUsers.find((u) => u.id === id);
  if (!friend) {
    return (
      <div className="p-12 text-center rounded-xl bg-card border border-border space-y-3">
        <p className="text-base font-bold text-text">Friend not found</p>
        <Link to="/friends" className="btn-primary text-xs">
          Back to Friends
        </Link>
      </div>
    );
  }

  const summaries = getFriendBalances(currentUser.id, expenses, groups, friends);
  const summary = summaries.find((s) => s.friend.id === friend.id);
  const netPaise = summary?.netPaise || 0;

  // All expenses involving BOTH currentUser and this friend
  const sharedExpenses = expenses.filter((exp) => {
    const involvesMe =
      exp.paidBy.some((p) => p.userId === currentUser.id) ||
      exp.splits.some((s) => s.userId === currentUser.id);
    const involvesFriend =
      exp.paidBy.some((p) => p.userId === friend.id) ||
      exp.splits.some((s) => s.userId === friend.id);
    return involvesMe && involvesFriend;
  });

  const handleRecordDirectSettle = () => {
    if (netPaise === 0) return;
    const absPaise = Math.abs(netPaise);
    const fromId = netPaise < 0 ? currentUser.id : friend.id;
    const toId = netPaise < 0 ? friend.id : currentUser.id;
    // Settle in primary shared breakdown group if any, else non_group
    const targetGroupId = summary?.breakdown[0]?.groupId || 'non_group';

    api.recordSettlement(fromId, toId, absPaise, targetGroupId);
    confetti({
      particleCount: 90,
      spread: 65,
      origin: { y: 0.6 },
      colors: ['#0F766E', '#16A34A', '#EA580C'],
    });
    setShowSettleModal(false);
    setSettledNotice(`Recorded ${formatCurrency(absPaise / 100)} settlement with ${friend.name}!`);
    setTimeout(() => setSettledNotice(null), 4000);
  };

  const handleWhatsAppRemind = () => {
    const abs = Math.abs(netPaise);
    const amt = formatCurrency(paiseToRupees(abs));
    const msg =
      netPaise > 0
        ? `Hey ${friend.name.split(' ')[0]}! Reminder on Evenly to settle ${amt}. Pay via UPI: ${currentUser.upiId || 'rahul@okaxis'}`
        : `Hey ${friend.name.split(' ')[0]}! Paying you ${amt} via UPI to settle up on Evenly.`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const payUpiUrl = `upi://pay?pa=${
    netPaise < 0 ? friend.upiId || 'friend@okaxis' : currentUser.upiId || 'rahul@okaxis'
  }&pn=${encodeURIComponent(netPaise < 0 ? friend.name : currentUser.name)}&am=${paiseToRupees(
    Math.abs(netPaise)
  ).toFixed(2)}&cu=INR&tn=${encodeURIComponent('Evenly Settlement')}`;

  return (
    <div>
      {settledNotice && (
        <div className="mx-4 mt-3 p-3 rounded-[4px] bg-emerald-500/15 border border-emerald-500/30 text-[#16A34A] text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{settledNotice}</span>
        </div>
      )}

      {/* Splitwise Friend Header Band (Flush inside Center Paper Sheet) */}
      <div className="border-b border-[#DDDDDD] dark:border-border">
        <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/friends"
              className="md:hidden p-1.5 rounded border border-border bg-card text-muted hover:text-text"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div
              className={`w-9 h-9 rounded-full ${friend.avatarColor || 'bg-primary'} text-white text-xs font-black flex items-center justify-center uppercase shrink-0`}
            >
              {friend.name.slice(0, 2)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-text">{friend.name}</h1>
              <p className="text-xs font-mono text-muted">{friend.upiId || friend.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddExpenseOpen(true)}
              className="px-3 py-1.5 rounded-[4px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#C2410C] transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add an expense</span>
            </button>
            {netPaise !== 0 && (
              <button
                type="button"
                onClick={() => setShowSettleModal(true)}
                className="px-3 py-1.5 rounded-[4px] bg-[#0F766E] hover:bg-[#115E59] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#115E59] transition-colors flex items-center gap-1"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Settle up</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleWhatsAppRemind}
              className="px-2.5 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-xs font-semibold text-text flex items-center gap-1"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#16A34A]" />
              <span className="hidden sm:inline">Remind</span>
            </button>
          </div>
        </div>

        {/* Friend Balance Status Strip */}
        <div className="px-4 py-2.5 bg-card flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            {netPaise > 0 ? (
              <span className="font-bold text-[#16A34A]">
                {friend.name.split(' ')[0]} owes you{' '}
                <span className="font-mono font-black text-sm">
                  {formatCurrency(netPaise / 100)}
                </span>
              </span>
            ) : netPaise < 0 ? (
              <span className="font-bold text-[#EA580C]">
                You owe {friend.name.split(' ')[0]}{' '}
                <span className="font-mono font-black text-sm">
                  {formatCurrency(Math.abs(netPaise) / 100)}
                </span>
              </span>
            ) : (
              <span className="font-semibold text-muted">You and {friend.name.split(' ')[0]} are all settled up!</span>
            )}
          </div>
          <span className="text-[11px] text-muted">{sharedExpenses.length} shared expenses</span>
        </div>
      </div>

      {/* Month-Grouped Expandable Splitwise Ledger */}
      <ExpenseLedgerList
        expenses={sharedExpenses}
        currentUserId={currentUser.id}
        allUsers={allUsers}
        groups={groups}
        emptyMessage={`No expenses with ${friend.name} yet.`}
        onAddFirstClick={() => setIsAddExpenseOpen(true)}
      />

      {isAddExpenseOpen && (
        <AddExpenseModal
          availableGroups={groups}
          initialFriend={friend}
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
        />
      )}

      {/* Direct Settle Up UPI QR Modal */}
      {showSettleModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowSettleModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-card border border-border rounded-2xl overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-3.5 bg-[#0F766E] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <QrCode className="w-4 h-4" />
                  <span>Settle up with {friend.name.split(' ')[0]}</span>
                </h3>
                <button type="button" onClick={() => setShowSettleModal(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-6 text-center space-y-4">
                <div className="mx-auto w-48 h-48 p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
                  <QRCodeSVG value={payUpiUrl} size={160} />
                </div>
                <div>
                  <p className="text-xs text-muted">
                    {netPaise < 0 ? `Pay ${friend.name}` : `Receive from ${friend.name}`}
                  </p>
                  <p className="text-2xl font-mono font-black text-text">
                    {formatCurrency(Math.abs(netPaise) / 100)}
                  </p>
                  <p className="text-[11px] font-mono text-muted mt-0.5">
                    {netPaise < 0 ? friend.upiId || 'friend@okaxis' : currentUser.upiId || 'rahul@okaxis'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRecordDirectSettle}
                  className="w-full btn-primary text-xs font-bold !py-2.5"
                >
                  Record Cash / UPI Settlement
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
