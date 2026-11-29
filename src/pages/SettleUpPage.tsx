import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import {
  ArrowRightLeft,
  CheckCircle,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { simplifyDebts, type SimplifiedTransaction } from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees } from '../lib/formatters';

type GroupedTransaction = SimplifiedTransaction & { groupId: string; groupName: string };

export const SettleUpPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [selectedTxForQr, setSelectedTxForQr] = useState<GroupedTransaction | null>(null);
  const [confirmingTx, setConfirmingTx] = useState<GroupedTransaction | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  if (!user) {
    navigate('/login');
    return null;
  }

  const groups = api.getGroups();
  const allExpenses = api.getExpenses();

  // Filter groups
  const targetGroups =
    selectedGroupId === 'all'
      ? groups
      : groups.filter((g) => g.id === selectedGroupId);

  // Compute simplified debts across target groups
  const transactions: (SimplifiedTransaction & { groupId: string; groupName: string })[] = [];

  targetGroups.forEach((g) => {
    const gExpenses = allExpenses.filter((e) => e.groupId === g.id);
    const simplified = simplifyDebts(gExpenses, g.members);
    simplified.forEach((tx) => {
      transactions.push({
        ...tx,
        groupId: g.id,
        groupName: g.name,
      });
    });
  });

  const handleMarkAsPaid = () => {
    if (!confirmingTx) return;

    api.recordSettlement(
      confirmingTx.fromUserId,
      confirmingTx.toUserId,
      confirmingTx.amountPaise,
      confirmingTx.groupId
    );

    // Fire celebratory confetti!
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#4F46E5', '#06B6D4', '#16A34A', '#F59E0B'],
    });

    setToastMessage(t('settle.successToast'));
    setConfirmingTx(null);
    setSelectedTxForQr(null);
    setRefreshKey((k) => k + 1);

    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const getUpiUrl = (tx: SimplifiedTransaction) => {
    const upi = tx.toUserUpi || 'payee@okaxis';
    const amountRupees = paiseToRupees(tx.amountPaise).toFixed(2);
    return `upi://pay?pa=${upi}&pn=${encodeURIComponent(tx.toUserName)}&am=${amountRupees}&cu=INR&tn=${encodeURIComponent('Evenly Settlement')}`;
  };

  return (
    <div key={refreshKey} className="space-y-6 animate-in fade-in duration-200">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-owed/15 border border-owed/30 text-owed font-bold text-sm flex items-center gap-2 shadow-lg animate-in slide-in-from-top-4 duration-200">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight flex items-center gap-2.5">
            <ArrowRightLeft className="w-7 h-7 text-accent" />
            <span>{t('settle.title')}</span>
          </h1>
          <p className="text-sm text-muted mt-1">{t('settle.subtitle')}</p>
        </div>

        {/* Group Selector Dropdown */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-muted uppercase">Group:</label>
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-border bg-card text-text text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 shadow-sm"
          >
            <option value="all">All Groups</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Debt Simplification Explanation Banner */}
      <div className="p-4 rounded-3xl bg-primary/5 border border-primary/20 flex items-start gap-3.5">
        <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0 mt-0.5">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="text-xs sm:text-sm text-text leading-relaxed">
          <span className="font-bold block text-primary mb-0.5">Smart Debt Minimization Active</span>
          Evenly automatically condenses complex circular debts into the minimum possible transactions.
          Scan any recipient's UPI QR code with GPay, PhonePe, or Paytm to settle instantly with zero fees.
        </div>
      </div>

      {/* Simplified Transactions List */}
      {transactions.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-card border border-dashed border-border space-y-3">
          <ShieldCheck className="w-14 h-14 text-owed mx-auto stroke-1" />
          <h3 className="text-lg font-bold text-text">{t('dashboard.youAreSettledUp')}</h3>
          <p className="text-xs text-muted max-w-sm mx-auto">
            All debts in this circle are currently at equilibrium. No pending payments required!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" id="tour-settle-list">
          {transactions.map((tx, idx) => {
            const isMePayer = tx.fromUserId === user.id;
            const isMeReceiver = tx.toUserId === user.id;

            return (
              <div
                key={idx}
                className={`p-6 rounded-3xl bg-card border shadow-soft flex flex-col justify-between transition-all hover:shadow-softHover ${
                  isMePayer
                    ? 'border-owe/40 ring-1 ring-owe/20'
                    : isMeReceiver
                    ? 'border-owed/40 ring-1 ring-owed/20'
                    : 'border-border'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted px-2.5 py-0.5 rounded-lg bg-bg border border-border">
                      {tx.groupName}
                    </span>
                    {isMePayer && (
                      <span className="text-xs font-bold text-owe bg-owe/10 px-2 py-0.5 rounded-full">
                        You pay
                      </span>
                    )}
                    {isMeReceiver && (
                      <span className="text-xs font-bold text-owed bg-owed/10 px-2 py-0.5 rounded-full">
                        You receive
                      </span>
                    )}
                  </div>

                  {/* Flow description */}
                  <div className="flex items-center justify-between gap-2 py-2">
                    <div className="text-left">
                      <p className="text-xs text-muted">From</p>
                      <p className="text-sm font-bold text-text truncate max-w-[120px]">
                        {isMePayer ? `${t('common.you')} (${tx.fromUserName})` : tx.fromUserName}
                      </p>
                    </div>

                    <div className="flex flex-col items-center">
                      <span className="text-xs font-mono font-extrabold text-text">
                        {formatCurrency(paiseToRupees(tx.amountPaise))}
                      </span>
                      <ArrowRightLeft className="w-4 h-4 text-primary my-1" />
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-muted">To</p>
                      <p className="text-sm font-bold text-text truncate max-w-[120px]">
                        {isMeReceiver ? `${t('common.you')} (${tx.toUserName})` : tx.toUserName}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-muted font-mono flex items-center justify-between">
                    <span>UPI ID: {tx.toUserUpi || 'Not set'}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-6 pt-4 border-t border-border flex items-center gap-2">
                  <button
                    onClick={() => setSelectedTxForQr(tx)}
                    className="flex-1 py-2 px-3 rounded-xl border border-border bg-bg hover:bg-card text-text text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <QrCode className="w-4 h-4 text-primary" />
                    <span>{t('settle.scanQr')}</span>
                  </button>

                  <button
                    onClick={() => setConfirmingTx(tx)}
                    className="py-2 px-3.5 rounded-xl btn-primary text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{t('settle.markAsPaid')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Code Modal (Guaranteed white background for QR code) */}
      {selectedTxForQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-card border border-border rounded-3xl p-6 shadow-2xl text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <div className="text-left">
                <h3 className="text-base font-bold text-text">{t('settle.scanQr')}</h3>
                <p className="text-xs text-muted">Pay {selectedTxForQr.toUserName}</p>
              </div>
              <button
                onClick={() => setSelectedTxForQr(null)}
                className="text-xs font-bold text-muted hover:text-text p-1"
              >
                ✕
              </button>
            </div>

            {/* QR Code inside strict white container */}
            <div className="mx-auto w-56 h-56 p-4 rounded-2xl bg-white shadow-md flex items-center justify-center">
              <QRCodeSVG
                value={getUpiUrl(selectedTxForQr)}
                size={192}
                level="M"
                includeMargin={false}
              />
            </div>

            <div className="space-y-1">
              <span className="text-2xl font-mono font-black text-text">
                {formatCurrency(paiseToRupees(selectedTxForQr.amountPaise))}
              </span>
              <p className="text-xs text-muted font-mono">{selectedTxForQr.toUserUpi}</p>
            </div>

            {/* Direct UPI deep link button */}
            <a
              href={getUpiUrl(selectedTxForQr)}
              className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-bold flex items-center justify-center gap-2 hover:bg-primary-hover shadow-sm transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>{t('settle.openUpiApp')}</span>
              <ExternalLink className="w-3.5 h-3.5 ml-0.5 opacity-80" />
            </a>

            <button
              onClick={() => {
                setConfirmingTx(selectedTxForQr);
                setSelectedTxForQr(null);
              }}
              className="w-full py-2 text-xs font-semibold text-primary hover:underline"
            >
              Already paid? {t('settle.markAsPaid')}
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-text">{t('settle.confirmTitle')}</h3>
            <p className="text-sm text-muted leading-relaxed">
              {t('settle.confirmPrompt', {
                amount: formatCurrency(paiseToRupees(confirmingTx.amountPaise)),
                payer: confirmingTx.fromUserName,
                receiver: confirmingTx.toUserName,
              })}
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmingTx(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-muted hover:bg-bg transition-colors"
              >
                {t('expense.cancel')}
              </button>
              <button
                type="button"
                onClick={handleMarkAsPaid}
                className="btn-primary text-xs font-bold !py-2 !px-4 shadow-md"
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
