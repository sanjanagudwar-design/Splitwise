import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X,
  Sparkles,
  Calendar,
  Tag,
  FileText,
  AlertCircle,
  Plus,
  Users,
  Paperclip,
  Check,
} from 'lucide-react';
import { type Group, type Expense } from '../../api/mockData';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { calculateSplits } from '../../lib/splitCalculator';
import { formatCurrency, rupeesToPaise } from '../../lib/formatters';

interface AddExpenseModalProps {
  group: Group;
  availableGroups?: Group[];
  isOpen: boolean;
  onClose: () => void;
  onExpenseAdded: (expense: Expense) => void;
}

const getTodayDate = () => new Date().toISOString().split('T')[0];

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  group,
  availableGroups,
  isOpen,
  onClose,
  onExpenseAdded,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [selectedGroupId, setSelectedGroupId] = useState<string>(group.id);
  const activeGroup =
    (availableGroups && availableGroups.find((g) => g.id === selectedGroupId)) || group;

  // Natural language query input
  const [smartPrompt, setSmartPrompt] = useState('');
  const [isParsingSmart, setIsParsingSmart] = useState(false);

  // Form states
  const [description, setDescription] = useState('');
  const [amountRupees, setAmountRupees] = useState<string>('');
  const [category, setCategory] = useState<Expense['category']>('Food');
  const [date, setDate] = useState<string>(getTodayDate);
  const [notes, setNotes] = useState('');
  const [receiptName, setReceiptName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  // Tip & GST Calculator Helper
  const [showTaxHelper, setShowTaxHelper] = useState(false);
  const [baseAmount, setBaseAmount] = useState<string>('');
  const [gstPercent, setGstPercent] = useState<number>(0);
  const [tipPercent, setTipPercent] = useState<number>(0);

  // Payers: default to current user (if in group) or first member paying 100%
  const defaultPayerId =
    user && activeGroup.members.some((m) => m.id === user.id)
      ? user.id
      : activeGroup.members[0]?.id || '';
  const [isMultiplePayers, setIsMultiplePayers] = useState(false);
  const [singlePayerId, setSinglePayerId] = useState<string>(defaultPayerId);
  const [customPayerAmounts, setCustomPayerAmounts] = useState<Record<string, number>>({});

  // Split participants: default to all members
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(
    activeGroup.members.map((m) => m.id)
  );
  const [splitType, setSplitType] = useState<'equal' | 'exact' | 'percentage' | 'shares'>('equal');
  const [customSplitValues, setCustomSplitValues] = useState<Record<string, number>>({});

  // Update participants/default payer when user switches group inside modal
  const handleGroupSwitch = (nextGroupId: string) => {
    setSelectedGroupId(nextGroupId);
    const nextGroup = availableGroups?.find((g) => g.id === nextGroupId);
    if (nextGroup) {
      const payer =
        user && nextGroup.members.some((m) => m.id === user.id)
          ? user.id
          : nextGroup.members[0]?.id || '';
      setSinglePayerId(payer);
      setSelectedMemberIds(nextGroup.members.map((m) => m.id));
      setCustomPayerAmounts({});
      setCustomSplitValues({});
    }
  };

  // Keyboard accessibility: Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalPaise = rupeesToPaise(parseFloat(amountRupees) || 0);

  // Validate multiple payers sum
  const totalPaidByPayersPaise = isMultiplePayers
    ? activeGroup.members.reduce(
        (sum, m) => sum + rupeesToPaise(Math.max(0, customPayerAmounts[m.id] || 0)),
        0
      )
    : totalPaise;
  const isPayerMismatch = isMultiplePayers && totalPaise > 0 && totalPaidByPayersPaise !== totalPaise;
  const payerDifferencePaise = totalPaise - totalPaidByPayersPaise;

  // Calculate live split preview
  const splitResult = calculateSplits(
    totalPaise,
    selectedMemberIds,
    splitType,
    customSplitValues
  );

  // Smart prompt parser simulation (to be connected to Claude API backend later)
  const handleSmartParse = () => {
    if (!smartPrompt.trim()) return;
    setIsParsingSmart(true);

    setTimeout(() => {
      const lower = smartPrompt.toLowerCase();
      // Extract amount
      const amountMatch = lower.match(/(?:₹|\brs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)/i);
      if (amountMatch) {
        setAmountRupees(amountMatch[1]);
      }

      // Detect description & category
      if (lower.includes('dinner') || lower.includes('lunch') || lower.includes('food') || lower.includes('restaurant')) {
        setDescription('Dinner & Food');
        setCategory('Food');
      } else if (lower.includes('cab') || lower.includes('uber') || lower.includes('petrol') || lower.includes('fuel')) {
        setDescription('Cab & Transport');
        setCategory('Transport');
      } else if (lower.includes('wifi') || lower.includes('electricity') || lower.includes('bill') || lower.includes('rent')) {
        setDescription('Utility Bill');
        setCategory('Utilities');
      } else if (lower.includes('movie') || lower.includes('drinks') || lower.includes('outing')) {
        setDescription('Outing & Entertainment');
        setCategory('Entertainment');
      } else {
        setDescription(smartPrompt.split('split')[0].trim() || 'Shared Expense');
      }

      // Check matched group members
      const matched = activeGroup.members.filter((m) =>
        lower.includes(m.name.toLowerCase().split(' ')[0])
      );
      if (matched.length > 0) {
        const userInGroup = user && activeGroup.members.some((m) => m.id === user.id);
        const combined = new Set([
          ...(userInGroup && user ? [user.id] : []),
          ...matched.map((m) => m.id),
        ]);
        setSelectedMemberIds(Array.from(combined).filter(Boolean));
      }

      setIsParsingSmart(false);
    }, 300);
  };

  const handleMemberToggle = (memberId: string) => {
    if (selectedMemberIds.includes(memberId)) {
      if (selectedMemberIds.length > 1) {
        setSelectedMemberIds(selectedMemberIds.filter((id) => id !== memberId));
      }
    } else {
      setSelectedMemberIds([...selectedMemberIds, memberId]);
    }
  };

  const sanitize = (str: string) => str.replace(/<[^>]*>?/gm, '').trim();

  const handleApplyTaxAndTip = () => {
    const base = parseFloat(baseAmount) || 0;
    if (base <= 0) return;
    const gstAmt = (base * gstPercent) / 100;
    const tipAmt = (base * tipPercent) / 100;
    const finalTotal = (base + gstAmt + tipAmt).toFixed(2);
    setAmountRupees(finalTotal);
    setShowTaxHelper(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileError(null);
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      setFileError('Invalid format. Accepted: JPG, PNG, WEBP, PDF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError('File size exceeds 5 MB limit.');
      return;
    }

    setReceiptName(file.name);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDesc = sanitize(description);
    const cleanNotes = notes ? sanitize(notes) : undefined;

    if (!cleanDesc || totalPaise <= 0 || !splitResult.isValid || isPayerMismatch) return;

    // Prepare paidBy
    let paidBy: { userId: string; amountPaise: number }[] = [];
    if (!isMultiplePayers) {
      paidBy = [{ userId: singlePayerId, amountPaise: totalPaise }];
    } else {
      paidBy = activeGroup.members
        .filter((m) => (customPayerAmounts[m.id] || 0) > 0)
        .map((m) => ({
          userId: m.id,
          amountPaise: rupeesToPaise(Math.max(0, customPayerAmounts[m.id] || 0)),
        }));
    }

    const created = api.addExpense({
      groupId: activeGroup.id,
      description: cleanDesc,
      amountPaise: totalPaise,
      category,
      date,
      paidBy,
      splits: splitResult.splits,
      splitType,
      notes: cleanNotes,
      receiptUrl: receiptName ? 'https://images.unsplash.com/photo-1554415707-9e49fe04e84d' : undefined,
    });

    onExpenseAdded(created);
    onClose();
  };

  const categories: Expense['category'][] = [
    'Food',
    'Transport',
    'Utilities',
    'Entertainment',
    'Groceries',
    'Shopping',
    'Travel',
    'General',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('expense.addNew')}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-card border border-border rounded-3xl shadow-2xl p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text">{t('expense.addNew')}</h2>
              {availableGroups && availableGroups.length > 1 ? (
                <select
                  value={activeGroup.id}
                  onChange={(e) => handleGroupSwitch(e.target.value)}
                  className="mt-0.5 text-xs font-semibold text-primary bg-transparent border-b border-primary/30 focus:outline-none cursor-pointer"
                >
                  {availableGroups.map((g) => (
                    <option key={g.id} value={g.id} className="bg-card text-text">
                      {g.name}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs text-muted">{activeGroup.name}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-2 rounded-xl text-muted hover:text-text hover:bg-bg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Smart Text Input at Top */}
        <div className="mb-6 p-3.5 rounded-2xl bg-primary/5 border border-primary/20 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Sparkles className="w-4 h-4" />
            <span>AI Natural Language Parser</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={smartPrompt}
              onChange={(e) => setSmartPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSmartParse())}
              placeholder={t('expense.smartInputPlaceholder')}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-border bg-card text-text placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <button
              type="button"
              onClick={handleSmartParse}
              disabled={isParsingSmart || !smartPrompt.trim()}
              className="px-3 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-50 transition-colors shrink-0"
            >
              {isParsingSmart ? 'Parsing...' : 'Parse'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Description & Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1">
                {t('expense.description')} *
              </label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('expense.descriptionPlaceholder')}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-text uppercase tracking-wider">
                  {t('expense.amount')} *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowTaxHelper(!showTaxHelper);
                    if (!baseAmount && amountRupees) setBaseAmount(amountRupees);
                  }}
                  className="text-[11px] font-bold text-accent hover:underline flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{showTaxHelper ? 'Hide GST/Tip' : '+ GST & Tip Calc'}</span>
                </button>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-muted">
                  ₹
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm font-mono font-bold focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
          </div>

          {/* Tax (GST) & Tip Calculator Helper Drawer */}
          {showTaxHelper && (
            <div className="p-3.5 rounded-2xl bg-accent/5 border border-accent/20 space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-accent">Tax (GST) & Tip Calculator</span>
                <span className="text-[11px] text-muted">Auto-computes final bill total</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted block mb-1">Pre-Tax Subtotal (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={baseAmount}
                    onChange={(e) => setBaseAmount(e.target.value)}
                    placeholder="1000"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-border bg-bg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted block mb-1">GST Rate</label>
                  <div className="flex gap-1">
                    {[0, 5, 12, 18].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setGstPercent(pct)}
                        className={`flex-1 py-1 rounded text-[11px] font-bold ${
                          gstPercent === pct ? 'bg-primary text-white' : 'bg-bg border border-border text-muted'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted block mb-1">Tip</label>
                  <div className="flex gap-1">
                    {[0, 5, 10].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setTipPercent(pct)}
                        className={`flex-1 py-1 rounded text-[11px] font-bold ${
                          tipPercent === pct ? 'bg-primary text-white' : 'bg-bg border border-border text-muted'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-accent/15">
                <span className="text-xs font-semibold text-text">
                  Total: ₹{((parseFloat(baseAmount) || 0) * (1 + (gstPercent + tipPercent) / 100)).toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={handleApplyTaxAndTip}
                  className="px-3 py-1 rounded-lg bg-accent text-white text-xs font-bold shadow-sm hover:opacity-90 transition-opacity"
                >
                  Apply to Amount
                </button>
              </div>
            </div>
          )}

          {/* Category & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-muted" />
                <span>{t('expense.category')}</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Expense['category'])}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`categories.${cat}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-muted" />
                <span>{t('expense.date')}</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </div>

          {/* Paid By (Supports Multiple Payers) */}
          <div className="p-4 rounded-2xl bg-bg border border-border space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-text uppercase tracking-wider">
                {t('expense.paidBy')}
              </label>
              <button
                type="button"
                onClick={() => setIsMultiplePayers(!isMultiplePayers)}
                className="text-xs text-primary font-semibold hover:underline"
              >
                {isMultiplePayers ? 'Single Payer' : t('expense.multiplePayers')}
              </button>
            </div>

            {!isMultiplePayers ? (
              <div className="flex flex-wrap gap-2">
                {activeGroup.members.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSinglePayerId(m.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      singlePayerId === m.id
                        ? 'bg-primary text-white shadow-sm ring-2 ring-primary/30'
                        : 'bg-card border border-border text-text hover:bg-card/70'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-[9px] font-bold flex items-center justify-center uppercase`}
                    >
                      {m.name.slice(0, 2)}
                    </div>
                    <span>{m.id === user?.id ? t('common.you') : m.name}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] text-muted">
                  Specify how much each person paid towards the total:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeGroup.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-card border border-border text-xs"
                    >
                      <span className="font-medium truncate max-w-[120px]">{m.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-muted">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0"
                          value={customPayerAmounts[m.id] || ''}
                          onChange={(e) =>
                            setCustomPayerAmounts({
                              ...customPayerAmounts,
                              [m.id]: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="w-20 px-2 py-1 rounded-lg border border-border bg-bg text-right font-mono font-semibold"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {isPayerMismatch && (
                  <div className="mt-2 p-2 rounded-xl bg-danger/10 border border-danger/20 text-danger text-xs font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {payerDifferencePaise > 0
                        ? `Payer mismatch: ₹${(payerDifferencePaise / 100).toFixed(2)} remaining to be assigned to payers.`
                        : `Payer mismatch: Total paid exceeds bill by ₹${(Math.abs(payerDifferencePaise) / 100).toFixed(2)}.`}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Member chips to select who is involved */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-text uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-muted" />
                <span>{t('expense.splitWith')} ({selectedMemberIds.length})</span>
              </label>
              <button
                type="button"
                onClick={() => setSelectedMemberIds(activeGroup.members.map((m) => m.id))}
                className="text-[11px] text-primary hover:underline font-semibold"
              >
                Select All
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeGroup.members.map((m) => {
                const isSelected = selectedMemberIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleMemberToggle(m.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-primary/10 border-2 border-primary text-primary'
                        : 'bg-bg border border-border text-muted opacity-60'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-[9px] font-bold flex items-center justify-center uppercase`}
                    >
                      {m.name.slice(0, 2)}
                    </div>
                    <span>{m.id === user?.id ? t('common.you') : m.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 ml-0.5 text-primary" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Split Type Switcher */}
          <div>
            <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-2">
              {t('expense.splitType')}
            </label>
            <div className="grid grid-cols-4 p-1 rounded-2xl bg-bg border border-border text-xs font-semibold">
              {(
                [
                  { type: 'equal', label: t('expense.splitEqual') },
                  { type: 'exact', label: t('expense.splitExact') },
                  { type: 'percentage', label: t('expense.splitPercentage') },
                  { type: 'shares', label: t('expense.splitShares') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.type}
                  type="button"
                  onClick={() => setSplitType(tab.type)}
                  className={`py-2 rounded-xl text-center transition-all ${
                    splitType === tab.type
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-muted hover:text-text'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Breakdown Preview */}
          <div className="p-4 rounded-2xl bg-card border border-border shadow-soft space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted block">
              {t('expense.livePreview')}
            </span>

            <div className="divide-y divide-border">
              {activeGroup.members
                .filter((m) => selectedMemberIds.includes(m.id))
                .map((m) => {
                  const split = splitResult.splits.find((s) => s.userId === m.id);
                  const sharePaise = split?.amountPaise || 0;

                  return (
                    <div
                      key={m.id}
                      className="py-2 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-6 h-6 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-[9px] font-bold flex items-center justify-center uppercase`}
                        >
                          {m.name.slice(0, 2)}
                        </div>
                        <span className="font-medium text-text">
                          {m.id === user?.id ? t('common.you') : m.name}
                        </span>
                      </div>

                      {/* Custom inputs if exact/percentage/shares */}
                      <div className="flex items-center gap-3">
                        {splitType === 'exact' && (
                          <div className="flex items-center gap-1">
                            <span className="text-muted">₹</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={customSplitValues[m.id] ? customSplitValues[m.id] / 100 : ''}
                              onChange={(e) =>
                                setCustomSplitValues({
                                  ...customSplitValues,
                                  [m.id]: Math.max(0, rupeesToPaise(parseFloat(e.target.value) || 0)),
                                })
                              }
                              placeholder="0"
                              className="w-20 px-2 py-1 rounded border border-border bg-bg text-right font-mono"
                            />
                          </div>
                        )}
                        {splitType === 'percentage' && (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.1"
                              value={customSplitValues[m.id] ?? ''}
                              onChange={(e) =>
                                setCustomSplitValues({
                                  ...customSplitValues,
                                  [m.id]: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              placeholder="0"
                              className="w-16 px-2 py-1 rounded border border-border bg-bg text-right font-mono"
                            />
                            <span className="text-muted">%</span>
                          </div>
                        )}
                        {splitType === 'shares' && (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min="0"
                              value={customSplitValues[m.id] ?? 1}
                              onChange={(e) => {
                                const parsed = parseInt(e.target.value, 10);
                                setCustomSplitValues({
                                  ...customSplitValues,
                                  [m.id]: Number.isNaN(parsed) ? 0 : Math.max(0, parsed),
                                });
                              }}
                              className="w-14 px-2 py-1 rounded border border-border bg-bg text-center font-mono"
                            />
                            <span className="text-muted">share(s)</span>
                          </div>
                        )}

                        <span className="font-mono font-bold text-text min-w-[70px] text-right">
                          {formatCurrency(sharePaise / 100)}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Mismatch Warning in Red */}
            {!splitResult.isValid && totalPaise > 0 && (
              <div className="mt-3 p-2.5 rounded-xl bg-danger/10 border border-danger/20 text-danger text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  {splitResult.remainingPaise > 0
                    ? t('expense.mismatchWarning', {
                        amount: (splitResult.remainingPaise / 100).toFixed(2),
                      })
                    : t('expense.mismatchExceeded', {
                        amount: (Math.abs(splitResult.remainingPaise) / 100).toFixed(2),
                      })}
                </span>
              </div>
            )}
          </div>

          {/* Notes & Optional Receipt Photo */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-muted" />
                <span>{t('expense.notes')}</span>
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('expense.notesPlaceholder')}
                className="w-full px-4 py-2 rounded-xl border border-border bg-bg text-text text-xs focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-text uppercase tracking-wider mb-1 flex items-center gap-1.5 cursor-pointer">
                <Paperclip className="w-3.5 h-3.5 text-muted" />
                <span>{t('expense.receipt')} (Max 5MB)</span>
              </label>
              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 rounded-xl border border-border bg-bg text-muted hover:text-text hover:bg-card text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>{receiptName || 'Choose file (JPG, PNG, PDF)...'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                {receiptName && (
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptName(null);
                      setFileError(null);
                    }}
                    className="text-xs text-danger hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              {fileError && (
                <p className="mt-1.5 text-xs text-danger font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{fileError}</span>
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-border flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-muted hover:bg-bg transition-colors"
            >
              {t('expense.cancel')}
            </button>
            <button
              type="submit"
              disabled={!splitResult.isValid || totalPaise <= 0 || !description.trim() || isPayerMismatch}
              className="btn-primary text-xs font-bold !py-2.5 !px-5 shadow-md"
            >
              {t('expense.saveExpense')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
