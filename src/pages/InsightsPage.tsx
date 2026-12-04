import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router-dom';
import {
  PieChart as PieChartIcon,
  TrendingUp,
  BarChart3,
  Calendar,
  Tag,
  DollarSign,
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

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text tracking-tight flex items-center gap-2.5">
            <PieChartIcon className="w-7 h-7 text-primary" />
            <span>{t('insights.title')}</span>
          </h1>
          <p className="text-sm text-muted mt-1">{t('insights.subtitle')}</p>
        </div>

        {/* Group Selector */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-muted uppercase">Scope:</label>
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

      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted block mb-1">
              Total Expenses Recorded
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-text">
              {formatCurrency(paiseToRupees(totalPaise))}
            </span>
            <span className="text-xs text-muted block mt-1">
              Across {filteredExpenses.length} transactions
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-primary/10 text-primary">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted block mb-1">
              {t('insights.highestCategory')}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-text truncate max-w-[180px] block">
              {t(`categories.${topCategory}`) || topCategory}
            </span>
            <span className="text-xs text-muted block mt-1">
              {formatCurrency(paiseToRupees(topCatAmount))} total
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-accent/10 text-accent">
            <Tag className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted block mb-1">
              {t('insights.averageMonthly')}
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold font-mono text-text">
              {formatCurrency(paiseToRupees(totalPaise / Math.max(monthlyData.length, 1)))}
            </span>
            <span className="text-xs text-muted block mt-1">Estimated monthly run rate</span>
          </div>
          <div className="p-3 rounded-2xl bg-owed/10 text-owed">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Donut Chart: By Category */}
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-text flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-primary" />
              <span>{t('insights.byCategory')}</span>
            </h3>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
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
                    borderRadius: '1rem',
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
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-bg border border-border text-xs"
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
        <div className="p-6 rounded-3xl bg-card border border-border shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-text flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-accent" />
              <span>{t('insights.byMonth')}</span>
            </h3>
            <span className="text-xs text-muted flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Last 4 Months
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 20, right: 20, left: 0, bottom: 5 }}>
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
                    borderRadius: '1rem',
                    color: 'var(--text)',
                    fontSize: '12px',
                    fontWeight: '600',
                  }}
                />
                <Bar dataKey="amount" fill="var(--primary)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="p-3 rounded-2xl bg-bg border border-border text-xs text-muted leading-relaxed">
            {peakMonth
              ? `Peak spending was in ${peakMonth.month} (${formatCurrency(peakMonth.amount)}), with ${t(`categories.${topCategory}`) || topCategory} as the largest category.`
              : 'Add expenses to visualize monthly spending trends.'}
          </div>
        </div>
      </div>
    </div>
  );
};
