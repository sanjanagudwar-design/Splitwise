import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Receipt, Search, Download, Plus, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useEvenlyData } from '../lib/useEvenlyData';
import { ExpenseLedgerList } from '../components/expense/ExpenseLedgerList';
import { AddExpenseModal } from '../components/expense/AddExpenseModal';

export const AllExpensesPage: React.FC = () => {
  const { user } = useAuth();
  const { currentUser, groups, expenses, allUsers } = useEvenlyData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState(false);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const filtered = expenses.filter((exp) => {
    if (selectedGroupId !== 'all' && exp.groupId !== selectedGroupId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!exp.description.toLowerCase().includes(q) && !exp.category.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const escapeCsvCell = (val: string) => {
    const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const handleExportCSV = () => {
    const groupMap = new Map(groups.map((g) => [g.id, g.name]));
    const headers = ['Date', 'Category', 'Description', 'Group', 'Amount (INR)'];
    const rows = filtered.map((item) => [
      escapeCsvCell(item.date),
      escapeCsvCell(item.category),
      escapeCsvCell(item.description),
      escapeCsvCell(item.groupId === 'non_group' ? 'Non-group' : groupMap.get(item.groupId) || 'Group'),
      (item.amountPaise / 100).toFixed(2),
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `evenly-expenses-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportNotice(true);
    setTimeout(() => setExportNotice(false), 3000);
  };

  return (
    <div>
      <div className="border-b border-[#DDDDDD] dark:border-border">
        <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-bold text-text">All expenses</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-2.5 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card hover:bg-bg text-xs font-semibold text-text flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="px-3 py-1.5 rounded-[4px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-[13px] font-medium border-b-2 border-[#C2410C] transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add an expense</span>
            </button>
          </div>
        </div>

        <div className="p-3 flex flex-col sm:flex-row gap-2 bg-card">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter expenses by title or category..."
              className="w-full pl-8 pr-3 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card text-xs sm:text-sm focus:outline-none focus:border-[#0F766E]"
            />
          </div>
          <select
            value={selectedGroupId}
            onChange={(e) => setSelectedGroupId(e.target.value)}
            className="px-3 py-1.5 rounded-[4px] border border-[#CCCCCC] dark:border-border bg-card text-xs font-semibold text-text"
          >
            <option value="all">All groups & non-group</option>
            <option value="non_group">Non-group expenses</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {exportNotice && (
        <div className="mx-4 mt-3 p-3 rounded-[4px] bg-emerald-500/15 border border-emerald-500/30 text-[#16A34A] text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>CSV exported cleanly!</span>
        </div>
      )}

      <ExpenseLedgerList
        expenses={filtered}
        currentUserId={currentUser.id}
        allUsers={allUsers}
        groups={groups}
        onAddFirstClick={() => setIsAddOpen(true)}
      />

      {isAddOpen && (
        <AddExpenseModal
          availableGroups={groups}
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
        />
      )}
    </div>
  );
};
