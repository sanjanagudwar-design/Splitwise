import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import {
  PieChart as PieChartIcon,
  BarChart3,
  Calendar,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, paiseToRupees } from '../lib/formatters';

const CATEGORY_COLORS: Record<string, string> = {
  Food: '#0F766E',         // Forest Teal
  Transport: '#0284C7',    // Ocean Blue
  Utilities: '#D97706',    // Warm Amber
  Entertainment: '#EA580C',// Coral Orange
  Groceries: '#16A34A',    // Emerald Green
  Shopping: '#7C3AED',     // Violet
  Travel: '#0D9488',       // Deep Cyan-Teal
  General: '#64748B',      // Slate
};

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  return new Intl.DateTimeFormat('en-IN', { month: 'short', year: '2-digit' }).format(
    new Date(year, month - 1, 1)
  );
}

export const InsightsPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const groups = api.getGroups();
  const allExpenses = api.getExpenses();

  // Exclude settlement transfers so repayments don't inflate actual spending analytics
  const filteredExpenses = (
    selectedGroupId === 'all'
      ? allExpenses
      : allExpenses.filter((e) => e.groupId === selectedGroupId)
  ).filter((e) => !e.description.toLowerCase().startsWith('settlement:'));

  // 1. Calculate spending by category
  const categoryTotals: Record<string, number> = {};
  filteredExpenses.forEach((e) => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amountPaise;
  });

  const categoryData = Object.entries(categoryTotals).map(([cat, paise]) => ({
    name: t(`categories.${cat}`) || cat,
    value: Math.round(paiseToRupees(paise)),
    color: CATEGORY_COLORS[cat] || '#0F766E',
    categoryKey: cat,
  }));

  // 2. Calculate monthly spending trends
  const monthlyTotals: Record<string, number> = {};
  filteredExpenses.forEach((e) => {
    const monthKey = e.date.slice(0, 7);
    monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + e.amountPaise;
  });

  const monthlyData = Object.entries(monthlyTotals)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mKey, paise]) => ({
      month: formatMonthLabel(mKey),
      amount: Math.round(paiseToRupees(paise)),
    }));

  const peakMonth = monthlyData.reduce<{ month: string; amount: number } | null>(
    (best, cur) => (!best || cur.amount > best.amount ? cur : best),
    null
  );

  const totalPaise = filteredExpenses.reduce((sum, e) => sum + e.amountPaise, 0);

  // Find highest category
  let topCategory = 'None';
  let topCatAmount = 0;
  Object.entries(categoryTotals).forEach(([cat, paise]) => {
    if (paise > topCatAmount) {
      topCatAmount = paise;
      topCategory = cat;
    }
  });

  const topCategoryDisplay =
    topCategory === 'None' ? '—' : t(`categories.${topCategory}`) || topCategory;

  return (
    <div>
      {/* Flush Splitwise Header Band */}
      <div className="px-4 py-3.5 bg-[#EEEEEE] dark:bg-slate-800/80 border-b border-[#DDDDDD] dark:border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text tracking-tight flex items-center gap-2">
            <PieChartIcon className="w-5 h-5 text-primary" />
            <span>{t('insights.title')}</span>
          </h1>
          <p className="text-xs text-muted mt-0.5">{t('insights.subtitle')}</p>
        </div>

        {/* Group Selector */}
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-bold text-muted uppercase">Scope:</label>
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

      {/* 3-Column Splitwise Metric Summary Strip */}
      <div className="grid grid-cols-3 divide-x divide-[#DDDDDD] dark:divide-border border-b border-[#DDDDDD] dark:border-border bg-card text-center">
        <div className="py-3 px-2">
          <span className="text-[11px] font-medium text-muted block">Total spent</span>
          <span className="text-sm sm:text-base font-bold font-mono text-text">
            {formatCurrency(paiseToRupees(totalPaise))}
          </span>
          <span className="text-[10px] text-muted block">{filteredExpenses.length} expenses</span>
        </div>

        <div className="py-3 px-2">
          <span className="text-[11px] font-medium text-muted block">Top category</span>
          <span className="text-sm sm:text-base font-bold text-text truncate block">
            {topCategoryDisplay}
          </span>
          <span className="text-[10px] text-muted block">
            {formatCurrency(paiseToRupees(topCatAmount))}
          </span>
        </div>

        <div className="py-3 px-2">
          <span className="text-[11px] font-medium text-muted block">Monthly avg</span>
          <span className="text-sm sm:text-base font-bold font-mono text-[#16A34A]">
            {formatCurrency(paiseToRupees(totalPaise / Math.max(monthlyData.length, 1)))}
          </span>
          <span className="text-[10px] text-muted block">Run rate</span>
        </div>
      </div>

      {/* Visual Charts Stack (Clean full width inside 560px Splitwise column) */}
      <div className="p-4 space-y-4">
        {filteredExpenses.length === 0 ? (
          <div className="p-8 rounded-[6px] border border-dashed border-[#CCCCCC] dark:border-border text-center space-y-2">
            <PieChartIcon className="w-8 h-8 text-muted mx-auto stroke-1" />
            <p className="text-sm font-semibold text-text">No expenses recorded yet</p>
            <p className="text-xs text-muted">
              Add shared expenses from Dashboard or a group to see category breakdowns and monthly trends.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {/* Donut Chart: By Category */}
            <div className="p-4 rounded-[6px] bg-card border border-[#DDDDDD] dark:border-border space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-text flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-primary" />
                  <span>{t('insights.byCategory')}</span>
                </h3>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val) || 0), 'Spent']}
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        borderColor: 'var(--border)',
                        borderRadius: '0.5rem',
                        color: 'var(--text)',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Category legend pills */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                {categoryData.map((item) => (
                  <div
                    key={item.categoryKey}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-bg border border-border text-xs"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-text font-medium">{item.name}</span>
                    <span className="text-muted font-mono">{formatCurrency(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bar Chart: By Month */}
            <div className="p-4 rounded-[6px] bg-card border border-[#DDDDDD] dark:border-border space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-text flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-accent" />
                  <span>{t('insights.byMonth')}</span>
                </h3>
                <span className="text-xs text-muted flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Monthly Trends
                </span>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 15, right: 15, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="month" stroke="var(--muted)" fontSize={12} tickLine={false} />
                    <YAxis
                      stroke="var(--muted)"
                      fontSize={12}
                      tickLine={false}
                      tickFormatter={(val) => `₹${val}`}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [formatCurrency(Number(val) || 0), 'Total Spent']}
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        borderColor: 'var(--border)',
                        borderRadius: '0.5rem',
                        color: 'var(--text)',
                        fontSize: '12px',
                        fontWeight: '600',
                      }}
                    />
                    <Bar dataKey="amount" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {peakMonth && (
                <div className="p-2.5 rounded bg-bg border border-border text-xs text-muted leading-relaxed">
                  Peak spending was in {peakMonth.month} ({formatCurrency(peakMonth.amount)}), with{' '}
                  {topCategoryDisplay} as the largest category.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
