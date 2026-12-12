import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  X,
  Plus,
  Sparkles,
  Calendar,
  FileText,
  Paperclip,
  AlertCircle,
  Check,
  Users,
  Tag,
  Repeat,
  Trash2,
  ReceiptText,
} from 'lucide-react';
import { type Group, type Expense, type User } from '../../api/mockData';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useEvenlyData } from '../../lib/useEvenlyData';
import { calculateSplits } from '../../lib/splitCalculator';
import { formatCurrency, rupeesToPaise } from '../../lib/formatters';

interface ItemizedLine {
  id: string;
  name: string;
  priceRupees: string;
  memberIds: string[];
}

interface AddExpenseModalProps {
  group?: Group;
  availableGroups?: Group[];
  initialFriend?: User;
  editingExpense?: Expense;
  isOpen: boolean;
  onClose: () => void;
  onExpenseAdded?: (expense: Expense) => void;
}

const getTodayDate = () => new Date().toISOString().split('T')[0];

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  group,
  availableGroups,
  initialFriend,
  editingExpense,
  isOpen,
  onClose,
  onExpenseAdded,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { allUsers, groups: liveGroups } = useEvenlyData();
  const allGroups = availableGroups && availableGroups.length > 0 ? availableGroups : liveGroups;

  const [showQuickFriend, setShowQuickFriend] = useState(false);
  const [quickFriendName, setQuickFriendName] = useState('');
  const [quickFriendEmail, setQuickFriendEmail] = useState('');
  const [quickFriendError, setQuickFriendError] = useState<string | null>(null);

  const initialGroupId = editingExpense
    ? editingExpense.groupId
    : group
    ? group.id
    : 'non_group';

  const [selectedGroupId, setSelectedGroupId] = useState<string>(initialGroupId);
  const activeGroup =
    selectedGroupId === 'non_group'
      ? undefined
      : allGroups.find((g) => g.id === selectedGroupId) || group;

  // Candidate participants: group members if inside a group, else all friends + current user
  const candidateMembers: User[] = activeGroup
    ? activeGroup.members
    : allUsers;

  // Smart natural-language bar
  const [smartPrompt, setSmartPrompt] = useState('');
  const [isParsingSmart, setIsParsingSmart] = useState(false);

  // Core expense fields
  const [description, setDescription] = useState(editingExpense?.description || '');
  const [amountRupees, setAmountRupees] = useState<string>(
    editingExpense ? (editingExpense.amountPaise / 100).toString() : ''
  );
  const [category, setCategory] = useState<Expense['category']>(
    editingExpense?.category || 'Food'
  );
  const [date, setDate] = useState<string>(editingExpense?.date || getTodayDate);
  const [notes, setNotes] = useState(editingExpense?.notes || '');
  const [recurrence, setRecurrence] = useState<'none' | 'weekly' | 'monthly'>(
    editingExpense?.recurrence || 'none'
  );
  const [receiptName, setReceiptName] = useState<string | null>(
    editingExpense?.receiptUrl ? 'attached-receipt.jpg' : null
  );
  const [fileError, setFileError] = useState<string | null>(null);

  // GST & Tip helper
  const [showTaxHelper, setShowTaxHelper] = useState(false);
  const [baseAmount, setBaseAmount] = useState<string>('');
  const [gstPercent, setGstPercent] = useState<number>(0);
  const [tipPercent, setTipPercent] = useState<number>(0);

  // Payers
  const [isMultiplePayers, setIsMultiplePayers] = useState<boolean>(
    editingExpense ? editingExpense.paidBy.length > 1 : false
  );
  const [showPayerEditor, setShowPayerEditor] = useState<boolean>(false);
  const defaultSinglePayer = editingExpense
    ? editingExpense.paidBy[0]?.userId || user?.id || candidateMembers[0]?.id || ''
    : user && candidateMembers.some((m) => m.id === user.id)
    ? user.id
    : candidateMembers[0]?.id || '';
  const [singlePayerId, setSinglePayerId] = useState<string>(defaultSinglePayer);
  const [customPayerAmounts, setCustomPayerAmounts] = useState<Record<string, number>>(() => {
    if (!editingExpense) return {};
    const map: Record<string, number> = {};
    editingExpense.paidBy.forEach((p) => {
      map[p.userId] = p.amountPaise / 100;
    });
    return map;
  });

  // Split participants
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>(() => {
    if (editingExpense) {
      return editingExpense.splits.map((s) => s.userId);
    }
    if (initialFriend && user) {
      return [user.id, initialFriend.id];
    }
    if (activeGroup) {
      return activeGroup.members.map((m) => m.id);
    }
    return user ? [user.id] : [];
  });

  const [splitType, setSplitType] = useState<
    'equal' | 'exact' | 'percentage' | 'shares' | 'adjustment' | 'itemized'
  >(editingExpense?.splitType || 'equal');

  const [customSplitValues, setCustomSplitValues] = useState<Record<string, number>>(() => {
    if (!editingExpense) return {};
    const map: Record<string, number> = {};
    editingExpense.splits.forEach((s) => {
      if (editingExpense.splitType === 'percentage') map[s.userId] = s.percentage ?? 0;
      else if (editingExpense.splitType === 'shares') map[s.userId] = s.shares ?? 1;
      else if (editingExpense.splitType === 'exact' || editingExpense.splitType === 'itemized') {
        map[s.userId] = s.amountPaise;
      }
    });
    return map;
  });

  // Itemized receipt builder state
  const [items, setItems] = useState<ItemizedLine[]>([
    {
      id: 'item_1',
      name: 'Main Dish / Item 1',
      priceRupees: '',
      memberIds: selectedMemberIds,
    },
  ]);
  const [itemizedTaxPct, setItemizedTaxPct] = useState<number>(5);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleGroupSwitch = (nextGroupId: string) => {
    setSelectedGroupId(nextGroupId);
    if (nextGroupId === 'non_group') {
      const defaults = initialFriend && user ? [user.id, initialFriend.id] : user ? [user.id] : [];
      setSelectedMemberIds(defaults);
      if (user) setSinglePayerId(user.id);
    } else {
      const nextGroup = allGroups.find((g) => g.id === nextGroupId);
      if (nextGroup) {
        const payer =
          user && nextGroup.members.some((m) => m.id === user.id)
            ? user.id
            : nextGroup.members[0]?.id || '';
        setSinglePayerId(payer);
        setSelectedMemberIds(nextGroup.members.map((m) => m.id));
      }
    }
    setCustomPayerAmounts({});
    setCustomSplitValues({});
  };

  // Compute itemized breakdown when splitType === 'itemized'
  const computeItemizedMap = (): {
    perUserPaise: Record<string, number>;
    totalPaise: number;
  } => {
    const perUserPaise: Record<string, number> = {};
    selectedMemberIds.forEach((id) => {
      perUserPaise[id] = 0;
    });

    let subtotalPaise = 0;
    items.forEach((item) => {
      const itemPaise = rupeesToPaise(Math.max(0, parseFloat(item.priceRupees) || 0));
      if (itemPaise <= 0) return;
      const participants = item.memberIds.filter((id) => selectedMemberIds.includes(id));
      const targets = participants.length > 0 ? participants : selectedMemberIds;
      if (targets.length === 0) return;

      subtotalPaise += itemPaise;
      const base = Math.floor(itemPaise / targets.length);
      const rem = itemPaise % targets.length;
      targets.forEach((uid, idx) => {
        perUserPaise[uid] = (perUserPaise[uid] || 0) + base + (idx < rem ? 1 : 0);
      });
    });

    const taxMultiplier = 1 + Math.max(0, itemizedTaxPct) / 100;
    const totalWithTaxPaise = Math.round(subtotalPaise * taxMultiplier);
    if (subtotalPaise > 0 && totalWithTaxPaise > subtotalPaise) {
      let allocated = 0;
      const entries = Object.entries(perUserPaise);
      entries.forEach(([uid, sub]) => {
        const scaled = Math.floor((sub * totalWithTaxPaise) / subtotalPaise);
        perUserPaise[uid] = scaled;
        allocated += scaled;
      });
      const rem = totalWithTaxPaise - allocated;
      const activeIds = entries.filter(([, v]) => v > 0).map(([id]) => id);
      const fallbackIds = activeIds.length > 0 ? activeIds : selectedMemberIds;
      for (let i = 0; i < rem && fallbackIds.length > 0; i++) {
        const uid = fallbackIds[i % fallbackIds.length];
        perUserPaise[uid] = (perUserPaise[uid] || 0) + 1;
      }
    }

    return { perUserPaise, totalPaise: totalWithTaxPaise };
  };

  const itemizedData = splitType === 'itemized' ? computeItemizedMap() : null;
  const totalPaise =
    splitType === 'itemized' && itemizedData
      ? itemizedData.totalPaise
      : rupeesToPaise(Math.max(0, parseFloat(amountRupees) || 0));

  const totalPaidByPayersPaise = isMultiplePayers
    ? candidateMembers.reduce(
        (sum, m) => sum + rupeesToPaise(Math.max(0, customPayerAmounts[m.id] || 0)),
        0
      )
    : totalPaise;
  const isPayerMismatch =
    isMultiplePayers && totalPaise > 0 && totalPaidByPayersPaise !== totalPaise;
  const payerDifferencePaise = totalPaise - totalPaidByPayersPaise;

  const splitResult = calculateSplits(
    totalPaise,
    selectedMemberIds,
    splitType,
    splitType === 'itemized' && itemizedData ? itemizedData.perUserPaise : customSplitValues
  );

  const handleSmartParse = () => {
    if (!smartPrompt.trim()) return;
    setIsParsingSmart(true);

    setTimeout(() => {
      const lower = smartPrompt.toLowerCase();
      const amountMatch = lower.match(/(?:₹|\brs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)/i);
      if (amountMatch) setAmountRupees(amountMatch[1]);

      if (lower.includes('dinner') || lower.includes('lunch') || lower.includes('food') || lower.includes('coffee')) {
        setDescription(smartPrompt.split('split')[0].trim() || 'Dinner & Food');
        setCategory('Food');
      } else if (lower.includes('cab') || lower.includes('uber') || lower.includes('petrol') || lower.includes('fuel')) {
        setDescription(smartPrompt.split('split')[0].trim() || 'Cab & Transport');
        setCategory('Transport');
      } else if (lower.includes('wifi') || lower.includes('electricity') || lower.includes('bill') || lower.includes('rent')) {
        setDescription(smartPrompt.split('split')[0].trim() || 'Utility Bill');
        setCategory('Utilities');
      } else {
        setDescription(smartPrompt.split('split')[0].trim() || 'Shared Expense');
      }

      const matched = candidateMembers.filter((m) =>
        lower.includes(m.name.toLowerCase().split(' ')[0])
      );
      if (matched.length > 0) {
        const userInCandidates = user && candidateMembers.some((m) => m.id === user.id);
        const combined = new Set([
          ...(userInCandidates && user ? [user.id] : []),
          ...matched.map((m) => m.id),
        ]);
        setSelectedMemberIds(Array.from(combined).filter(Boolean));
      }

      setIsParsingSmart(false);
    }, 200);
  };

  const handleQuickAddFriend = () => {
    const cleanName = quickFriendName.trim();
    const cleanEmail = quickFriendEmail.trim();
    if (!cleanName || !cleanEmail) {
      setQuickFriendError('Name and email are required.');
      return;
    }
    try {
      const added = api.addFriend({ name: cleanName, email: cleanEmail });
      setSelectedMemberIds((prev) => Array.from(new Set([...prev, added.id])));
      setQuickFriendName('');
      setQuickFriendEmail('');
      setQuickFriendError(null);
      setShowQuickFriend(false);
    } catch (err: unknown) {
      setQuickFriendError(err instanceof Error ? err.message : 'Could not add friend');
    }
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
    const finalTotal = (base * (1 + (gstPercent + tipPercent) / 100)).toFixed(2);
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

    let paidBy: { userId: string; amountPaise: number }[] = [];
    if (!isMultiplePayers) {
      paidBy = [{ userId: singlePayerId, amountPaise: totalPaise }];
    } else {
      paidBy = candidateMembers
        .filter((m) => (customPayerAmounts[m.id] || 0) > 0)
        .map((m) => ({
          userId: m.id,
          amountPaise: rupeesToPaise(Math.max(0, customPayerAmounts[m.id] || 0)),
        }));
    }

    const payload: Omit<Expense, 'id' | 'createdAt'> = {
      groupId: selectedGroupId,
      description: cleanDesc,
      amountPaise: totalPaise,
      category,
      date,
      paidBy,
      splits: splitResult.splits,
      splitType,
      notes: cleanNotes,
      recurrence,
      receiptUrl: receiptName
        ? editingExpense?.receiptUrl || 'https://images.unsplash.com/photo-1554415707-9e49fe04e84d'
        : undefined,
    };

    const saved = editingExpense
      ? api.updateExpense(editingExpense.id, payload)
      : api.addExpense(payload);

    onExpenseAdded?.(saved);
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

  const singlePayerUser = candidateMembers.find((m) => m.id === singlePayerId);
  const splitLabelMap: Record<typeof splitType, string> = {
    equal: 'equally',
    exact: 'unequally',
    percentage: 'by %',
    shares: 'by shares',
    adjustment: '+/- adj',
    itemized: 'by items',
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingExpense ? 'Edit expense' : t('expense.addNew')}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden my-6 max-h-[92vh] flex flex-col"
      >
        {/* Classic Splitwise Solid Teal Dialog Header */}
        <div className="px-5 py-3.5 bg-[#0F766E] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            <h2 className="text-base font-extrabold tracking-tight">
              {editingExpense ? 'Edit expense' : t('expense.addNew')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          {/* "With you and:" Scope + Participant Chips */}
          <div className="p-3 rounded-xl bg-bg border border-border space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-muted flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-primary" />
                <span>With you and:</span>
              </span>
              <select
                value={selectedGroupId}
                onChange={(e) => handleGroupSwitch(e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-border bg-card text-text text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="non_group">No group (1-on-1 / Friends)</option>
                {allGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Group: {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {candidateMembers.map((m) => {
                const isSelected = selectedMemberIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleMemberToggle(m.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-card border border-border text-muted hover:text-text'
                    }`}
                  >
                    <span>{m.id === user?.id ? t('common.you') : m.name.split(' ')[0]}</span>
                    {isSelected && <Check className="w-3 h-3" />}
                  </button>
                );
              })}

              {selectedGroupId === 'non_group' && (
                <button
                  type="button"
                  onClick={() => {
                    setQuickFriendError(null);
                    setShowQuickFriend((s) => !s);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border border-dashed border-[#0F766E]/50 text-[#0F766E] hover:bg-[#0F766E]/10 transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add friend</span>
                </button>
              )}
            </div>

            {showQuickFriend && selectedGroupId === 'non_group' && (
              <div className="pt-2 border-t border-border space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={quickFriendName}
                    onChange={(e) => setQuickFriendName(e.target.value)}
                    placeholder="Friend's name"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-card text-text text-xs focus:outline-none focus:border-primary"
                  />
                  <input
                    type="email"
                    value={quickFriendEmail}
                    onChange={(e) => setQuickFriendEmail(e.target.value)}
                    placeholder="Friend's email"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-border bg-card text-text text-xs focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddFriend}
                    className="px-3 py-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold shrink-0"
                  >
                    Add
                  </button>
                </div>
                {quickFriendError && (
                  <p className="text-[11px] text-danger font-medium">{quickFriendError}</p>
                )}
              </div>
            )}
          </div>

          {/* Optional Quick Natural-Language Helper */}
          {!editingExpense && (
            <div className="flex items-center gap-2 p-2 rounded-xl bg-primary/5 border border-primary/20">
              <Sparkles className="w-4 h-4 text-primary shrink-0 ml-1" />
              <input
                type="text"
                value={smartPrompt}
                onChange={(e) => setSmartPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSmartParse())}
                placeholder="Quick fill: e.g. Dinner 1200 with Priya and Soham"
                className="flex-1 bg-transparent text-xs text-text placeholder:text-muted/70 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSmartParse}
                disabled={isParsingSmart || !smartPrompt.trim()}
                className="px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-bold disabled:opacity-40"
              >
                Auto-fill
              </button>
            </div>
          )}

          {/* Classic Splitwise Description + Bold Amount Block */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-muted uppercase tracking-wider mb-1">
                {t('expense.description')} *
              </label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter a description"
                className="w-full px-3.5 py-2.5 rounded-xl border-b-2 border-border focus:border-primary bg-bg text-text text-sm font-semibold focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-muted uppercase tracking-wider">
                  {t('expense.amount')} *
                </label>
                {splitType !== 'itemized' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowTaxHelper(!showTaxHelper);
                      if (!baseAmount && amountRupees) setBaseAmount(amountRupees);
                    }}
                    className="text-[11px] font-bold text-accent hover:underline"
                  >
                    {showTaxHelper ? 'Hide GST' : '+ GST & Tip'}
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-black text-muted">
                  ₹
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  readOnly={splitType === 'itemized'}
                  value={
                    splitType === 'itemized'
                      ? (totalPaise / 100).toFixed(2)
                      : amountRupees
                  }
                  onChange={(e) => setAmountRupees(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-7 pr-3 py-2.5 rounded-xl border-b-2 border-border focus:border-primary bg-bg text-text text-base font-mono font-black focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* GST & Tip Helper */}
          {showTaxHelper && splitType !== 'itemized' && (
            <div className="p-3 rounded-xl bg-accent/5 border border-accent/25 space-y-2.5 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                    Subtotal (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={baseAmount}
                    onChange={(e) => setBaseAmount(e.target.value)}
                    placeholder="1000"
                    className="w-full px-2 py-1 rounded-lg border border-border bg-card font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                    GST %
                  </label>
                  <div className="flex gap-1">
                    {[0, 5, 12, 18].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setGstPercent(pct)}
                        className={`flex-1 py-1 rounded font-bold ${
                          gstPercent === pct ? 'bg-primary text-white' : 'bg-card border border-border text-muted'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted block mb-1">
                    Tip %
                  </label>
                  <div className="flex gap-1">
                    {[0, 5, 10].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setTipPercent(pct)}
                        className={`flex-1 py-1 rounded font-bold ${
                          tipPercent === pct ? 'bg-primary text-white' : 'bg-card border border-border text-muted'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-bold text-text">
                  Total: ₹{((parseFloat(baseAmount) || 0) * (1 + (gstPercent + tipPercent) / 100)).toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={handleApplyTaxAndTip}
                  className="px-3 py-1 rounded-lg bg-accent text-white font-bold"
                >
                  Apply
                </button>
              </div>
            </div>
          )}

          {/* Classic Splitwise Pill Sentence: "Paid by [you] and split [equally]" */}
          <div className="p-3 rounded-xl bg-bg border border-border flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium text-text">
            <span>Paid by</span>
            <button
              type="button"
              onClick={() => setShowPayerEditor(!showPayerEditor)}
              className="px-2.5 py-1 rounded-full bg-card border border-primary/40 text-primary font-bold hover:bg-primary/10 transition-colors"
            >
              {isMultiplePayers
                ? 'multiple people'
                : singlePayerUser?.id === user?.id
                ? 'you'
                : singlePayerUser?.name.split(' ')[0] || 'select'}
            </button>
            <span>and split</span>
            <span className="px-2.5 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary font-bold">
              {splitLabelMap[splitType]}
            </span>
            {totalPaise > 0 && splitType === 'equal' && selectedMemberIds.length > 0 && (
              <span className="text-muted ml-1">
                ({formatCurrency(totalPaise / 100 / selectedMemberIds.length)}/person)
              </span>
            )}
          </div>

          {/* Payer Editor Drawer */}
          {showPayerEditor && (
            <div className="p-3.5 rounded-xl bg-bg border border-border space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted">
                  Choose Payer(s)
                </span>
                <button
                  type="button"
                  onClick={() => setIsMultiplePayers(!isMultiplePayers)}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  {isMultiplePayers ? 'Switch to single payer' : 'Multiple people paid'}
                </button>
              </div>

              {!isMultiplePayers ? (
                <div className="flex flex-wrap gap-1.5">
                  {candidateMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSinglePayerId(m.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                        singlePayerId === m.id
                          ? 'bg-primary text-white'
                          : 'bg-card border border-border text-text'
                      }`}
                    >
                      {m.id === user?.id ? t('common.you') : m.name}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {candidateMembers.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between p-2 rounded-lg bg-card border border-border text-xs"
                      >
                        <span className="font-medium truncate max-w-[110px]">{m.name}</span>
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
                            className="w-20 px-2 py-1 rounded border border-border bg-bg text-right font-mono font-semibold"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  {isPayerMismatch && (
                    <p className="text-xs text-danger font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>
                        {payerDifferencePaise > 0
                          ? `₹${(payerDifferencePaise / 100).toFixed(2)} left to assign to payers.`
                          : `Paid exceeds total by ₹${(Math.abs(payerDifferencePaise) / 100).toFixed(2)}.`}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 6 Splitwise Split Modes */}
          <div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-xl bg-bg border border-border text-[11px] font-bold">
              {(
                [
                  { type: 'equal', label: '= Equal' },
                  { type: 'exact', label: '1.23 Exact' },
                  { type: 'percentage', label: '% Pct' },
                  { type: 'shares', label: 'Shares' },
                  { type: 'adjustment', label: '+/- Adj' },
                  { type: 'itemized', label: 'Itemized' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.type}
                  type="button"
                  onClick={() => setSplitType(tab.type)}
                  className={`py-1.5 px-1 rounded-lg transition-all truncate ${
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

          {/* Itemized Receipt Line-Item Builder */}
          {splitType === 'itemized' && (
            <div className="p-3.5 rounded-xl bg-bg border border-border space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text flex items-center gap-1.5">
                  <ReceiptText className="w-4 h-4 text-primary" />
                  <span>Receipt Line Items</span>
                </span>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="text-muted font-semibold">Tax & Tip %:</span>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={itemizedTaxPct}
                    onChange={(e) => setItemizedTaxPct(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-12 px-1.5 py-0.5 rounded border border-border bg-card text-center font-mono font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div key={item.id} className="p-2.5 rounded-lg bg-card border border-border space-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx].name = e.target.value;
                          setItems(next);
                        }}
                        placeholder="Item name (e.g. Paneer Tikka)"
                        className="flex-1 px-2 py-1 rounded border border-border bg-bg text-text font-medium"
                      />
                      <div className="flex items-center gap-1">
                        <span className="text-muted">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.priceRupees}
                          onChange={(e) => {
                            const next = [...items];
                            next[idx].priceRupees = e.target.value;
                            setItems(next);
                          }}
                          placeholder="0"
                          className="w-20 px-2 py-1 rounded border border-border bg-bg text-right font-mono font-bold"
                        />
                      </div>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItems(items.filter((i) => i.id !== item.id))}
                          className="p-1 text-muted hover:text-danger"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {candidateMembers
                        .filter((m) => selectedMemberIds.includes(m.id))
                        .map((m) => {
                          const checked = item.memberIds.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                const next = [...items];
                                const cur = next[idx].memberIds;
                                next[idx].memberIds = checked
                                  ? cur.filter((id) => id !== m.id)
                                  : [...cur, m.id];
                                setItems(next);
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                checked
                                  ? 'bg-primary/15 text-primary border border-primary/40'
                                  : 'bg-bg border border-border text-muted'
                              }`}
                            >
                              {m.id === user?.id ? 'You' : m.name.split(' ')[0]}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setItems([
                    ...items,
                    {
                      id: `item_${Date.now()}`,
                      name: `Item ${items.length + 1}`,
                      priceRupees: '',
                      memberIds: selectedMemberIds,
                    },
                  ])
                }
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add another item</span>
              </button>
            </div>
          )}

          {/* Live Per-Person Split Preview */}
          <div className="p-3.5 rounded-xl bg-card border border-border space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">
              {t('expense.livePreview')}
            </span>

            <div className="divide-y divide-border">
              {candidateMembers
                .filter((m) => selectedMemberIds.includes(m.id))
                .map((m) => {
                  const split = splitResult.splits.find((s) => s.userId === m.id);
                  const sharePaise = split?.amountPaise || 0;

                  return (
                    <div key={m.id} className="py-2 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-6 h-6 rounded-full ${m.avatarColor || 'bg-primary'} text-white text-[9px] font-bold flex items-center justify-center uppercase`}
                        >
                          {m.name.slice(0, 2)}
                        </div>
                        <span className="font-semibold text-text">
                          {m.id === user?.id ? t('common.you') : m.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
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
                            <span className="text-muted">sh</span>
                          </div>
                        )}
                        {splitType === 'adjustment' && (
                          <div className="flex items-center gap-1">
                            <span className="text-muted font-mono">+/-₹</span>
                            <input
                              type="number"
                              step="0.01"
                              value={customSplitValues[m.id] ? customSplitValues[m.id] / 100 : ''}
                              onChange={(e) =>
                                setCustomSplitValues({
                                  ...customSplitValues,
                                  [m.id]: rupeesToPaise(parseFloat(e.target.value) || 0),
                                })
                              }
                              placeholder="0"
                              className="w-16 px-2 py-1 rounded border border-border bg-bg text-right font-mono"
                            />
                          </div>
                        )}

                        <span className="font-mono font-bold text-text min-w-[68px] text-right">
                          {formatCurrency(sharePaise / 100)}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>

            {!splitResult.isValid && totalPaise > 0 && (
              <div className="mt-2 p-2 rounded-lg bg-danger/10 border border-danger/20 text-danger text-xs font-semibold flex items-center gap-1.5">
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

          {/* Date, Category & Recurrence Metadata Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[10px] font-bold text-muted uppercase flex items-center gap-1 mb-1">
                <Calendar className="w-3 h-3" /> Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-border bg-bg text-text text-xs font-semibold"
              />
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted uppercase flex items-center gap-1 mb-1">
                <Tag className="w-3 h-3" /> Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Expense['category'])}
                className="w-full px-2.5 py-2 rounded-xl border border-border bg-bg text-text text-xs font-semibold"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`categories.${cat}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted uppercase flex items-center gap-1 mb-1">
                <Repeat className="w-3 h-3" /> Repeat
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as 'none' | 'weekly' | 'monthly')}
                className="w-full px-2.5 py-2 rounded-xl border border-border bg-bg text-text text-xs font-semibold"
              >
                <option value="none">Never</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          {/* Notes & Receipt */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <FileText className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-border bg-bg text-text text-xs"
              />
            </div>
            <div>
              <label className="w-full px-3 py-2 rounded-xl border border-border bg-bg text-muted hover:text-text text-xs font-medium cursor-pointer flex items-center gap-1.5 truncate">
                <Paperclip className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{receiptName || 'Attach receipt (JPG/PNG/PDF)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              {fileError && <p className="text-[11px] text-danger mt-1">{fileError}</p>}
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-border flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-muted hover:bg-bg"
            >
              {t('expense.cancel')}
            </button>
            <button
              type="submit"
              disabled={
                !splitResult.isValid ||
                totalPaise <= 0 ||
                !description.trim() ||
                isPayerMismatch
              }
              className="btn-primary text-xs font-bold !py-2.5 !px-5 shadow-md"
            >
              {editingExpense ? 'Save changes' : t('expense.saveExpense')}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
