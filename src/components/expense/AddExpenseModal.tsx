import React, { useState } from 'react';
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
  isOpen: boolean;
  onClose: () => void;
  onExpenseAdded: (expense: Expense) => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  group,
  isOpen,
  onClose,
  onExpenseAdded,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  // Natural language query input
  const [smartPrompt, setSmartPrompt] = useState('');
  const [isParsingSmart, setIsParsingSmart] = useState(false);

  // Form states
  const [description, setDescription] = useState('');
  const [amountRupees, setAmountRupees] = useState<string>('');
  const [category, setCategory] = useState<Expense['category']>('Food');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [receiptName, setReceiptName] = useState<string | null>(null);

  // Payers: default to current user paying 100%
  const [isMultiplePayers, setIsMultiplePayers] = useState(false);
  const [singlePayerId, setSinglePayerId] = useState<string>(user?.id || group.members[0]?.id);
  const [customPayerAmounts, setCustomPayerAmounts] = useState<Record<string, number>>({});

  // Split participants: default to all members
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(
    group.members.map((m) => m.id)
  );
  const [splitType, setSplitType] = useState<'equal' | 'exact' | 'percentage' | 'shares'>('equal');
  const [customSplitValues, setCustomSplitValues] = useState<Record<string, number>>({});

  if (!isOpen) return null;

  const totalPaise = rupeesToPaise(parseFloat(amountRupees) || 0);

  // Validate multiple payers sum
  const totalPaidByPayersPaise = isMultiplePayers
    ? group.members.reduce(
        (sum, m) => sum + rupeesToPaise(customPayerAmounts[m.id] || 0),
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
      const matched = group.members.filter((m) =>
        lower.includes(m.name.toLowerCase().split(' ')[0])
      );
      if (matched.length > 0) {
        // Ensure user is also included if "with" or "split"
        const combined = new Set([
          user?.id || '',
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || totalPaise <= 0 || !splitResult.isValid || isPayerMismatch) return;

    // Prepare paidBy
    let paidBy: { userId: string; amountPaise: number }[] = [];
    if (!isMultiplePayers) {
      paidBy = [{ userId: singlePayerId, amountPaise: totalPaise }];
    } else {
      paidBy = group.members
        .filter((m) => (customPayerAmounts[m.id] || 0) > 0)
        .map((m) => ({
          userId: m.id,
          amountPaise: rupeesToPaise(customPayerAmounts[m.id] || 0),
        }));
    }

    const created = api.addExpense({
      groupId: group.id,
      description: description.trim(),
      amountPaise: totalPaise,
      category,
      date,
      paidBy,
      splits: splitResult.splits,
      splitType,
      notes: notes.trim() || undefined,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div className="w-full max-w-xl bg-card border border-border rounded-3xl shadow-2xl p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-text">{t('expense.addNew')}</h2>
              <p className="text-xs text-muted">{group.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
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
              <label className="block text-xs font-semibold text-text uppercase tracking-wider mb-1">
                {t('expense.amount')} *
              </label>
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
                {group.members.map((m) => (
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
                  {group.members.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-2 rounded-xl bg-card border border-border text-xs"
                    >
                      <span className="font-medium truncate max-w-[120px]">{m.name}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-muted">₹</span>
                        <input
                          type="number"
                          placeholder="0"
                          value={customPayerAmounts[m.id] || ''}
                          onChange={(e) =>
                            setCustomPayerAmounts({
                              ...customPayerAmounts,
                              [m.id]: parseFloat(e.target.value) || 0,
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
                onClick={() => setSelectedMemberIds(group.members.map((m) => m.id))}
                className="text-[11px] text-primary hover:underline font-semibold"
              >
                Select All
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {group.members.map((m) => {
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
              {group.members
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
                              value={customSplitValues[m.id] ? customSplitValues[m.id] / 100 : ''}
                              onChange={(e) =>
                                setCustomSplitValues({
                                  ...customSplitValues,
                                  [m.id]: rupeesToPaise(parseFloat(e.target.value) || 0),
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
                              value={customSplitValues[m.id] || ''}
                              onChange={(e) =>
                                setCustomSplitValues({
                                  ...customSplitValues,
                                  [m.id]: parseFloat(e.target.value) || 0,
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
                              min="1"
                              value={customSplitValues[m.id] || 1}
                              onChange={(e) =>
                                setCustomSplitValues({
                                  ...customSplitValues,
                                  [m.id]: parseInt(e.target.value, 10) || 1,
                                })
                              }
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
                <span>{t('expense.receipt')}</span>
              </label>
              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 rounded-xl border border-border bg-bg text-muted hover:text-text hover:bg-card text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>{receiptName || 'Choose image file...'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setReceiptName(e.target.files[0].name);
                      }
                    }}
                    className="hidden"
                  />
                </label>
                {receiptName && (
                  <button
                    type="button"
                    onClick={() => setReceiptName(null)}
                    className="text-xs text-danger hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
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
