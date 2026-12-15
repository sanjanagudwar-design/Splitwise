import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import {
  History as HistoryIcon,
  Search,
  Download,
  Filter,
  ArrowRightLeft,
  Calendar,
  Tag,
  Paperclip,
  CheckCircle,
  Users,
  Trash2,
  Pencil,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEvenlyData } from '../lib/useEvenlyData';
import { formatCurrency, paiseToRupees } from '../lib/formatters';
import { type Expense, type User } from '../api/mockData';

export const HistoryPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { groups, expenses: allExpenses, allUsers, activities } = useEvenlyData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'settlement' | 'activity'>('all');
  const [exportNotice, setExportNotice] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userMap = new Map<string, User>(allUsers.map((u) => [u.id, u]));
  groups.forEach((g) => g.members.forEach((m) => userMap.set(m.id, m)));
  userMap.set(user.id, user);

  interface LedgerItem {
    id: string;
    kind: 'expense' | 'settlement' | 'activity';
    activityType?: string;
    title: string;
    amountPaise: number;
    category: Expense['category'] | 'Activity';
    date: string;
    sortKey: string;
    groupId: string;
    groupName: string;
    payerName: string;
    splitCount: number;
    notes?: string;
    hasReceipt: boolean;
  }

  // 1. Live expense & settlement rows
  const expenseItems: LedgerItem[] = allExpenses.map((e) => {
    const isSettlement = e.description.toLowerCase().startsWith('settlement:');
    const group = groups.find((g) => g.id === e.groupId);
    const payer = userMap.get(e.paidBy[0]?.userId);

    return {
      id: `exp_${e.id}`,
      kind: isSettlement ? 'settlement' : 'expense',
      title: isSettlement
        ? e.description.replace('Settlement:', '').trim()
        : e.description,
      amountPaise: e.amountPaise,
      category: e.category,
      date: e.date,
      sortKey: e.createdAt || `${e.date}T12:00:00Z`,
      groupId: e.groupId,
      groupName: e.groupId === 'non_group' ? 'Non-group 1-on-1' : group?.name || 'Group',
      payerName: payer?.name || 'Someone',
      splitCount: e.splits.length,
      notes: e.notes,
      hasReceipt: !!e.receiptUrl,
    };
  });

  // 2. Persistent activity log entries (group creations, edits, deletions, member additions)
  // Avoid duplicating active expense_added/settlement rows already shown above unless viewing Activity filter
  const activityItems: LedgerItem[] = activities
    .filter(
      (act) =>
        act.type === 'group_created' ||
        act.type === 'member_added' ||
        act.type === 'expense_deleted' ||
        act.type === 'expense_updated' ||
        filterType === 'activity'
    )
    .map((act) => ({
      id: `act_${act.id}`,
      kind: 'activity',
      activityType: act.type,
      title: act.description,
      amountPaise: act.amountPaise || 0,
      category: 'Activity',
      date: act.createdAt ? act.createdAt.split('T')[0] : act.timestamp,
      sortKey: act.createdAt || act.timestamp,
      groupId: act.groupId,
      groupName: act.groupName || 'Workspace',
      payerName: act.userName,
      splitCount: 0,
      hasReceipt: false,
    }));

  const combined: LedgerItem[] =
    filterType === 'activity'
      ? activityItems
      : [...expenseItems, ...activityItems];

  combined.sort((a, b) => b.sortKey.localeCompare(a.sortKey));

  const filteredLedger = combined.filter((item) => {
    if (selectedGroupId !== 'all' && item.groupId !== selectedGroupId) {
      return false;
    }
    if (filterType === 'expense' && item.kind !== 'expense') return false;
    if (filterType === 'settlement' && item.kind !== 'settlement') return false;
    if (filterType === 'activity' && item.kind !== 'activity') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchGroup = item.groupName.toLowerCase().includes(q);
      const matchPayer = item.payerName.toLowerCase().includes(q);
      if (!matchTitle && !matchGroup && !matchPayer) return false;
    }
    return true;
  });

  const totalVolumePaise = expenseItems.reduce((sum, item) => sum + item.amountPaise, 0);
  const totalSettledPaise = expenseItems
    .filter((i) => i.kind === 'settlement')
    .reduce((sum, item) => sum + item.amountPaise, 0);
  const totalExpenseCount = expenseItems.filter((i) => i.kind === 'expense').length;

  const escapeCsvCell = (val: string) => {
    const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Description', 'Group', 'Amount (INR)', 'User', 'Participants'];
    const rows = filteredLedger.map((item) => [
      escapeCsvCell(item.date),
      escapeCsvCell(
        item.kind === 'settlement'
          ? 'UPI Settlement'
          : item.kind === 'activity'
          ? item.activityType || 'Activity'
          : 'Expense'
      ),
      escapeCsvCell(item.category),
      escapeCsvCell(item.title),
      escapeCsvCell(item.groupName),
      (item.amountPaise / 100).toFixed(2),
      escapeCsvCell(item.payerName),
      item.splitCount,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `evenly-ledger-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 3000);
  };

  return (
    <div>
      {/* Classic Splitwise Recent Activity Header */}
      <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text tracking-tight">Recent activity</h1>
          <p className="text-xs text-muted mt-0.5">
            {filteredLedger.length} events • Settled{' '}
            <span className="font-mono font-bold text-[#16A34A]">
              {formatCurrency(paiseToRupees(totalSettledPaise))}
            </span>
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-3 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-text text-xs font-semibold flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t('history.exportCsv')}</span>
        </button>
      </div>

      {exportNotice && (
        <div className="mx-4 mt-3 p-3 rounded-[4px] bg-owed/15 border border-owed/30 text-owed text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>Export successful! CSV file saved to your downloads.</span>
        </div>
      )}

      {/* Compact Filter Strip */}
      <div className="p-3 border-b border-[#EEEEEE] dark:border-border bg-card space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('history.searchPlaceholder')}
              className="w-full pl-8 pr-3 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card text-text text-xs focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-3.5 h-3.5 text-muted" />
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="px-2.5 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card text-text text-xs font-semibold focus:outline-none focus:border-[#0F766E]"
            >
              <option value="all">All Groups</option>
              <option value="non_group">Non-group 1-on-1</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: t('history.filterAll') },
                { id: 'expense', label: t('history.filterExpenses') },
                { id: 'settlement', label: t('history.filterSettlements') },
                { id: 'activity', label: 'Audit Log' },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                onClick={() => setFilterType(chip.id)}
                className={`px-2.5 py-1 rounded-[3px] text-[11px] font-semibold transition-colors ${
                  filterType === chip.id
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-[#F6F6F6] dark:bg-slate-800 border border-[#DDDDDD] dark:border-border text-muted hover:text-text'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-muted font-mono">
            Volume: {formatCurrency(paiseToRupees(totalVolumePaise))} ({totalExpenseCount} expenses)
          </span>
        </div>
      </div>

      {/* Flat Splitwise Chronological Activity Feed */}
      <div className="divide-y divide-[#EEEEEE] dark:divide-border">
        {filteredLedger.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <HistoryIcon className="w-9 h-9 text-muted mx-auto stroke-1" />
            <p className="text-sm font-semibold text-text">{t('history.emptyHistory')}</p>
          </div>
        ) : (
          filteredLedger.map((item) => {
            const isSettlement = item.kind === 'settlement';
            const isDeleted = item.activityType === 'expense_deleted';
            const isUpdated = item.activityType === 'expense_updated';
            const isGroupEvent =
              item.activityType === 'group_created' || item.activityType === 'member_added';

            return (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#FAFAFA] dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-[4px] flex items-center justify-center shrink-0 border ${
                      isSettlement
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-[#16A34A]'
                        : isDeleted
                        ? 'bg-red-500/10 border-red-500/20 text-danger'
                        : isGroupEvent
                        ? 'bg-[#0F766E]/10 border-[#0F766E]/20 text-[#0F766E]'
                        : 'bg-[#F6F6F6] dark:bg-slate-800 border-[#DDDDDD] dark:border-border text-muted'
                    }`}
                  >
                    {isSettlement ? (
                      <ArrowRightLeft className="w-4 h-4" />
                    ) : isDeleted ? (
                      <Trash2 className="w-4 h-4" />
                    ) : isUpdated ? (
                      <Pencil className="w-4 h-4" />
                    ) : isGroupEvent ? (
                      <Users className="w-4 h-4" />
                    ) : (
                      <Tag className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-text truncate">
                      {item.title}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted mt-0.5">
                      <span>
                        {item.kind === 'activity'
                          ? item.payerName
                          : t('history.payerLabel', { name: item.payerName })}
                      </span>
                      <span>•</span>
                      <span className="px-1.5 py-0.2 rounded bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E5E5] dark:border-border text-[10px]">
                        {item.groupName}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {item.date}
                      </span>
                      {item.hasReceipt && (
                        <span className="flex items-center gap-0.5 text-[#0F766E]">
                          <Paperclip className="w-3 h-3" /> Receipt
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Amount */}
                {item.amountPaise > 0 && (
                  <div className="text-right shrink-0">
                    <span
                      className={`text-sm font-mono font-bold ${
                        isSettlement
                          ? 'text-[#16A34A]'
                          : isDeleted
                          ? 'text-muted line-through'
                          : 'text-text'
                      }`}
                    >
                      {formatCurrency(paiseToRupees(item.amountPaise))}
                    </span>
                    <span className="text-[10px] text-muted block uppercase">
                      {isSettlement
                        ? 'Settled'
                        : isDeleted
                        ? 'Deleted'
                        : isUpdated
                        ? 'Updated'
                        : `${item.splitCount} split`}
                    </span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
