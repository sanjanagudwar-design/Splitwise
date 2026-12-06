import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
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
  Copy,
  Share2,
  Info,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useEvenlyData } from '../lib/useEvenlyData';
import {
  calculatePairwiseDebts,
  getGroupTransactions,
  type SimplifiedTransaction,
} from '../lib/balanceUtils';
import { formatCurrency, paiseToRupees } from '../lib/formatters';

type GroupedTransaction = SimplifiedTransaction & { groupId: string; groupName: string };

export const SettleUpPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { groups, expenses: allExpenses, allUsers } = useEvenlyData();

  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');
  const [selectedTxForQr, setSelectedTxForQr] = useState<GroupedTransaction | null>(null);
  const [confirmingTx, setConfirmingTx] = useState<GroupedTransaction | null>(null);
  const [receiptTx, setReceiptTx] = useState<{ tx: GroupedTransaction; receiptId: string; date: string } | null>(null);
  const [showAlgoModal, setShowAlgoModal] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Keyboard accessibility: Escape key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedTxForQr(null);
        setConfirmingTx(null);
        setReceiptTx(null);
        setShowAlgoModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Filter groups
  const targetGroups =
    selectedGroupId === 'all'
      ? groups
      : selectedGroupId === 'non_group'
      ? []
      : groups.filter((g) => g.id === selectedGroupId);

  // Compute simplified/pairwise debts across target groups + non-group 1-on-1 expenses
  const transactions: (SimplifiedTransaction & { groupId: string; groupName: string })[] = [];

  targetGroups.forEach((g) => {
    const gExpenses = allExpenses.filter((e) => e.groupId === g.id);
    const simplified = getGroupTransactions(gExpenses, g);
    simplified.forEach((tx) => {
      transactions.push({
        ...tx,
        groupId: g.id,
        groupName: g.name,
      });
    });
  });

  if (selectedGroupId === 'all' || selectedGroupId === 'non_group') {
    const nonGroupExp = allExpenses.filter((e) => e.groupId === 'non_group');
    const nonGroupTxs = calculatePairwiseDebts(nonGroupExp, allUsers);
    nonGroupTxs.forEach((tx) => {
      transactions.push({
        ...tx,
        groupId: 'non_group',
        groupName: 'Non-group 1-on-1',
      });
    });
  }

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
      colors: ['#0F766E', '#16A34A', '#EA580C', '#0D9488'],
    });

    const receiptData = {
      tx: confirmingTx,
      receiptId: `EVN-${Date.now().toString().slice(-6)}`,
      date: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setToastMessage(t('settle.successToast'));
    setReceiptTx(receiptData);
    setConfirmingTx(null);
    setSelectedTxForQr(null);
    setRefreshKey((k) => k + 1);

    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSendWhatsAppReminder = (tx: GroupedTransaction) => {
    const upiUrl = getUpiUrl(tx);
    const amountFormatted = formatCurrency(paiseToRupees(tx.amountPaise));
    const text = `Hey ${tx.fromUserName.split(' ')[0]}! 👋 Friendly reminder from Evenly to settle ${amountFormatted} for ${tx.groupName}.\n\nPay directly via UPI:\n${upiUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleCopyReminder = (tx: GroupedTransaction) => {
    const upiUrl = getUpiUrl(tx);
    const amountFormatted = formatCurrency(paiseToRupees(tx.amountPaise));
    const text = `Hey ${tx.fromUserName.split(' ')[0]}! 👋 Friendly reminder from Evenly to settle ${amountFormatted} for ${tx.groupName}. Pay via UPI: ${upiUrl}`;
    navigator.clipboard.writeText(text);
    setToastMessage(t('settle.reminderCopied'));
    setTimeout(() => setToastMessage(null), 3000);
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
            <option value="all">All Groups &amp; Friends</option>
            <option value="non_group">Non-group 1-on-1</option>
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
        <div className="flex-1 text-xs sm:text-sm text-text leading-relaxed">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-1">
            <span className="font-bold text-primary">Smart Debt Minimization Active</span>
            <button
              type="button"
              onClick={() => setShowAlgoModal(true)}
              className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 shrink-0"
            >
              <Info className="w-3.5 h-3.5" />
              <span>How Algorithm Simplifies Debts (Proof & Math)</span>
            </button>
          </div>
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
                <div className="mt-6 pt-4 border-t border-border space-y-2">
                  <div className="flex items-center gap-2">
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

                  {/* 1-Click WhatsApp Reminder & Copy Bar */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSendWhatsAppReminder(tx)}
                      className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-600/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                      title={t('settle.remindWhatsApp')}
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                      </svg>
                      <span>{t('settle.remindWhatsApp')}</span>
                    </button>

                    <button
                      onClick={() => handleCopyReminder(tx)}
                      className="py-1.5 px-3 rounded-xl border border-border bg-bg hover:bg-card text-muted hover:text-text text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      title={t('settle.copyReminder')}
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{t('settle.copyReminder')}</span>
                    </button>
                  </div>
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

      {/* Settlement Receipt Modal */}
      {receiptTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2 text-owed">
                <CheckCircle className="w-6 h-6" />
                <span className="font-bold text-base text-text">Settlement Receipt</span>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                className="p-1 rounded-lg text-muted hover:text-text hover:bg-bg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-bg border border-border space-y-3 font-mono text-xs">
              <div className="flex justify-between text-muted">
                <span>Receipt ID:</span>
                <span className="text-text font-bold">{receiptTx.receiptId}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Date & Time:</span>
                <span className="text-text">{receiptTx.date}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Group Circle:</span>
                <span className="text-text font-semibold">{receiptTx.tx.groupName}</span>
              </div>
              <div className="pt-2 border-t border-border flex justify-between items-center text-sm font-bold">
                <span className="text-muted">Settled Amount:</span>
                <span className="text-primary text-lg">
                  {formatCurrency(paiseToRupees(receiptTx.tx.amountPaise))}
                </span>
              </div>
              <div className="pt-2 border-t border-border text-[11px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted">From (Debtor):</span>
                  <span className="text-text font-semibold">{receiptTx.tx.fromUserName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">To (Creditor):</span>
                  <span className="text-text font-semibold">{receiptTx.tx.toUserName}</span>
                </div>
                {receiptTx.tx.toUserUpi && (
                  <div className="flex justify-between">
                    <span className="text-muted">UPI Reference:</span>
                    <span className="text-accent">{receiptTx.tx.toUserUpi}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  const summary = `🧾 Evenly Settlement Receipt\nID: ${receiptTx.receiptId}\nAmount: ${formatCurrency(paiseToRupees(receiptTx.tx.amountPaise))}\nFrom: ${receiptTx.tx.fromUserName}\nTo: ${receiptTx.tx.toUserName}\nGroup: ${receiptTx.tx.groupName}\nDate: ${receiptTx.date}\nStatus: Settled via Evenly`;
                  navigator.clipboard.writeText(summary);
                  setToastMessage('Receipt summary copied to clipboard!');
                  setTimeout(() => setToastMessage(null), 3000);
                }}
                className="py-2.5 px-3 rounded-xl border border-border bg-bg hover:bg-card text-text text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Receipt</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const summary = `🧾 *Evenly Settlement Receipt*\n*ID*: ${receiptTx.receiptId}\n*Amount*: ${formatCurrency(paiseToRupees(receiptTx.tx.amountPaise))}\n*From*: ${receiptTx.tx.fromUserName}\n*To*: ${receiptTx.tx.toUserName}\n*Group*: ${receiptTx.tx.groupName}\n*Status*: Paid & Settled ✅`;
                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(summary)}`, '_blank');
                }}
                className="py-2.5 px-3 rounded-xl bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-700 dark:text-emerald-400 border border-emerald-600/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share WhatsApp</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setReceiptTx(null)}
              className="w-full btn-primary text-xs font-bold !py-2.5 shadow-md"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Interactive Algorithm Proof & Math Modal */}
      {showAlgoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-text">Debt Simplification Algorithm</h3>
                  <p className="text-xs text-muted">Bipartite Greedy Net Balance Minimization</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAlgoModal(false)}
                className="p-1 rounded-lg text-muted hover:text-text hover:bg-bg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Algorithm Metrics */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-bg border border-border">
                <span className="text-[10px] uppercase font-bold text-muted block mb-1">Max Potential Debts</span>
                <span className="text-lg font-mono font-black text-text">
                  {targetGroups.reduce((acc, g) => acc + (g.members.length * (g.members.length - 1)) / 2, 0)}
                </span>
                <span className="text-[10px] text-muted block">O(V²) pairwise</span>
              </div>
              <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                <span className="text-[10px] uppercase font-bold text-primary block mb-1">Evenly Optimized</span>
                <span className="text-lg font-mono font-black text-primary">
                  {transactions.length}
                </span>
                <span className="text-[10px] text-primary block">≤ V - 1 edges</span>
              </div>
              <div className="p-3 rounded-2xl bg-owed/10 border border-owed/20">
                <span className="text-[10px] uppercase font-bold text-owed block mb-1">Efficiency Gain</span>
                <span className="text-lg font-mono font-black text-owed">
                  {(() => {
                    const maxDebts = targetGroups.reduce((acc, g) => acc + (g.members.length * (g.members.length - 1)) / 2, 0);
                    if (maxDebts === 0) return '0%';
                    const reduction = Math.max(0, Math.round(((maxDebts - transactions.length) / maxDebts) * 100));
                    return `${reduction}%`;
                  })()}
                </span>
                <span className="text-[10px] text-owed block">Fewer transfers</span>
              </div>
            </div>

            {/* Step by Step Mathematical Proof */}
            <div className="space-y-3 text-xs text-text leading-relaxed">
              <h4 className="font-bold text-sm text-text">How it Works Under the Hood:</h4>
              <div className="p-3 rounded-xl bg-bg border border-border space-y-2">
                <p>
                  <strong className="text-primary">1. Net Balance Reduction:</strong> For each member <em>i</em>, Evenly computes net balance 
                  <code className="mx-1 px-1.5 py-0.5 rounded bg-card border border-border text-primary font-mono">B_i = Paid_i - Share_i</code>.
                  The fundamental conservation invariant holds: <code className="mx-1 px-1.5 py-0.5 rounded bg-card border border-border text-owed font-mono">∑ B_i ≡ 0</code>.
                </p>
                <p>
                  <strong className="text-primary">2. Bipartite Partitioning:</strong> Members are partitioned into <em>Debtors</em> (<em>B_i &lt; 0</em>) and <em>Creditors</em> (<em>B_i &gt; 0</em>). Zero-balance members are omitted.
                </p>
                <p>
                  <strong className="text-primary">3. Greedy Two-Pointer Matching:</strong> Both lists are sorted descending. At each iteration, the maximum debtor pays the maximum creditor:
                  <code className="mx-1 px-1.5 py-0.5 rounded bg-card border border-border text-accent font-mono">Settle = min(|Debtor|, Creditor)</code>.
                  At least one member is fully satisfied at every step.
                </p>
                <p>
                  <strong className="text-primary">4. Complexity & Guarantees:</strong> Running time is <code className="mx-1 px-1.5 py-0.5 rounded bg-card border border-border font-mono font-bold">O(V log V)</code> due to sorting. Produces at most <code className="mx-1 px-1.5 py-0.5 rounded bg-card border border-border font-mono font-bold">V - 1</code> total transactions, fully resolving circular debts (e.g. A→B→C→A).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAlgoModal(false)}
              className="w-full btn-primary text-xs font-bold !py-2.5 shadow-md"
            >
              Close Explanation
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
