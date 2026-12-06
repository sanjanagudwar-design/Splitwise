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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEvenlyData } from '../lib/useEvenlyData';
import { formatCurrency, paiseToRupees } from '../lib/formatters';
import { type Expense, type User } from '../api/mockData';

export const HistoryPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { groups, expenses: allExpenses, allUsers } = useEvenlyData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [filterType, setFilterType] = useState<'all' | 'expense' | 'settlement'>('all');
  const [exportNotice, setExportNotice] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userMap = new Map<string, User>(allUsers.map((u) => [u.id, u]));
  groups.forEach((g) => g.members.forEach((m) => userMap.set(m.id, m)));
  userMap.set(user.id, user);

  // Combine and sort chronologically
  interface LedgerItem {
    id: string;
    type: 'expense' | 'settlement';
    title: string;
    amountPaise: number;
    category: Expense['category'];
    date: string;
    groupId: string;
    groupName: string;
    payerName: string;
    splitCount: number;
    notes?: string;
    hasReceipt: boolean;
    rawItem: Expense;
  }

  const ledger: LedgerItem[] = allExpenses.map((e) => {
    const isSettlement = e.description.toLowerCase().startsWith('settlement:');
    const group = groups.find((g) => g.id === e.groupId);
    const payer = userMap.get(e.paidBy[0]?.userId);

    return {
      id: e.id,
      type: isSettlement ? 'settlement' : 'expense',
      title: isSettlement
        ? e.description.replace('Settlement:', '').trim()
        : e.description,
      amountPaise: e.amountPaise,
      category: e.category,
      date: e.date,
      groupId: e.groupId,
      groupName: e.groupId === 'non_group' ? 'Non-group 1-on-1' : group?.name || 'Group',
      payerName: payer?.name || 'Someone',
      splitCount: e.splits.length,
      notes: e.notes,
      hasReceipt: !!e.receiptUrl,
      rawItem: e,
    };
  });

  // Sort descending by date
  ledger.sort((a, b) => b.date.localeCompare(a.date));

  // Filter items
  const filteredLedger = ledger.filter((item) => {
    // Group filter
    if (selectedGroupId !== 'all' && item.groupId !== selectedGroupId) {
      return false;
    }
    // Type filter
    if (filterType === 'expense' && item.type !== 'expense') return false;
    if (filterType === 'settlement' && item.type !== 'settlement') return false;
    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchGroup = item.groupName.toLowerCase().includes(q);
      const matchPayer = item.payerName.toLowerCase().includes(q);
      if (!matchTitle && !matchGroup && !matchPayer) return false;
    }
    return true;
  });

  // Summary statistics
  const totalVolumePaise = filteredLedger.reduce((sum, item) => sum + item.amountPaise, 0);
  const totalSettledPaise = filteredLedger
    .filter((i) => i.type === 'settlement')
    .reduce((sum, item) => sum + item.amountPaise, 0);
  const totalExpenseCount = filteredLedger.filter((i) => i.type === 'expense').length;

  // 1-Click CSV Exporter (with formula injection sanitization & blob cleanup)
  const escapeCsvCell = (val: string) => {
    const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Type', 'Category', 'Description', 'Group', 'Amount (INR)', 'Paid By', 'Participants'];
    const rows = filteredLedger.map((item) => [
      escapeCsvCell(item.date),
      escapeCsvCell(item.type === 'settlement' ? 'UPI Settlement' : 'Expense'),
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
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight flex items-center gap-2.5">
            <HistoryIcon className="w-7 h-7 text-primary" />
            <span>{t('history.title')}</span>
          </h1>
          <p className="text-sm text-muted mt-1">{t('history.subtitle')}</p>
        </div>

        <button
          onClick={handleExportCSV}
          className="btn-primary text-xs font-bold !py-2.5 !px-5 shadow-sm flex items-center gap-2 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>{t('history.exportCsv')}</span>
        </button>
      </div>

      {exportNotice && (
        <div className="p-3.5 rounded-2xl bg-owed/15 border border-owed/30 text-owed text-xs font-bold flex items-center gap-2 shadow-sm animate-in slide-in-from-top-2 duration-150">
          <CheckCircle className="w-4 h-4" />
          <span>Export successful! CSV file saved to your downloads.</span>
        </div>
      )}

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border shadow-soft">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block mb-1">
            {t('history.totalVolume')}
          </span>
          <span className="text-2xl font-extrabold font-mono text-text">
            {formatCurrency(paiseToRupees(totalVolumePaise))}
          </span>
          <span className="text-xs text-muted block mt-1">Across {filteredLedger.length} events</span>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-soft">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block mb-1">
            {t('history.totalExpenses')}
          </span>
          <span className="text-2xl font-extrabold font-mono text-primary">
            {totalExpenseCount}
          </span>
          <span className="text-xs text-muted block mt-1">Bills and outings recorded</span>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-soft">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block mb-1">
            {t('history.totalSettled')}
          </span>
          <span className="text-2xl font-extrabold font-mono text-owed">
            {formatCurrency(paiseToRupees(totalSettledPaise))}
          </span>
          <span className="text-xs text-muted block mt-1">Cleared via instant UPI</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-card border border-border shadow-soft space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('history.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-bg text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>

          {/* Group Filter */}
          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-4 h-4 text-muted" />
            <select
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40"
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

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/60">
          {(
            [
              { id: 'all', label: t('history.filterAll') },
              { id: 'expense', label: t('history.filterExpenses') },
              { id: 'settlement', label: t('history.filterSettlements') },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              onClick={() => setFilterType(chip.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                filterType === chip.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-bg border border-border text-muted hover:text-text'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Feed */}
      <div className="space-y-3">
        {filteredLedger.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-card border border-dashed border-border space-y-2">
            <HistoryIcon className="w-10 h-10 text-muted mx-auto stroke-1" />
            <p className="text-sm font-semibold text-text">{t('history.emptyHistory')}</p>
          </div>
        ) : (
          filteredLedger.map((item) => {
            const isSettlement = item.type === 'settlement';

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 rounded-2xl bg-card border border-border shadow-soft flex items-center justify-between gap-4 transition-all hover:border-primary/40"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isSettlement
                        ? 'bg-owed/10 text-owed'
                        : 'bg-primary/10 text-primary'
                    }`}
                  >
                    {isSettlement ? (
                      <ArrowRightLeft className="w-5 h-5" />
                    ) : (
                      <Tag className="w-5 h-5" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted px-2 py-0.5 rounded-md bg-bg border border-border">
                        {item.groupName}
                      </span>
                      {isSettlement && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-owed px-2 py-0.5 rounded-md bg-owed/10">
                          UPI Settle-Up
                        </span>
                      )}
                      {item.hasReceipt && (
                        <span className="text-[10px] font-semibold text-muted flex items-center gap-1">
                          <Paperclip className="w-3 h-3" /> Receipt
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-sm sm:text-base text-text truncate">
                      {item.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted mt-0.5">
                      <span>{t('history.payerLabel', { name: item.payerName })}</span>
                      <span>•</span>
                      <span>{t('history.splitLabel', { count: item.splitCount })}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {item.date}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Amount */}
                <div className="text-right shrink-0">
                  <span
                    className={`text-base sm:text-lg font-mono font-extrabold ${
                      isSettlement ? 'text-owed' : 'text-text'
                    }`}
                  >
                    {formatCurrency(paiseToRupees(item.amountPaise))}
                  </span>
                  <span className="text-[10px] text-muted block uppercase font-semibold">
                    {isSettlement ? 'Cleared' : 'Total'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
