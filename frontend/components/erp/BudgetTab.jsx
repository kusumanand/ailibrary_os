'use client';
import React from 'react';
import { IndianRupee, Layers, Clock, AlertTriangle, CheckCircle2, TrendingUp, Edit2, ShoppingBag } from 'lucide-react';

export default function BudgetTab({
  budgetSummary,
  recentPos = [],
  isLoading,
  onEditBudget,
  canManage,
  currencySymbol = '₹'
}) {
  const total = parseFloat(budgetSummary?.totalBudget) || 1000000;
  const committed = parseFloat(budgetSummary?.committedAmount) || 0;
  const spent = parseFloat(budgetSummary?.spentAmount) || 0;
  const used = committed + spent;
  const remaining = Math.max(0, total - used);
  const utilizationPct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  const fiscalYear = budgetSummary?.fiscalYear || '2026-2027';

  const getProgressColor = () => {
    if (utilizationPct > 90) return 'bg-rose-500';
    if (utilizationPct > 75) return 'bg-amber-500';
    return 'bg-purple-600';
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Fiscal Year & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/10 text-purple-600 dark:text-purple-400 font-mono">
              Fiscal Period: {fiscalYear}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              Active Budget
            </span>
          </div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
            {budgetSummary?.name || `Annual Procurement Budget ${fiscalYear}`}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time financial balance, committed purchase orders, and remaining procurement envelope.
          </p>
        </div>

        {canManage && (
          <button
            onClick={onEditBudget}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-sm transition shrink-0 cursor-pointer"
          >
            <Edit2 size={13} /> Edit Budget Allocation
          </button>
        )}
      </div>

      {/* 3 Large Visual Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total Budget */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Total Allocation</span>
            <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <IndianRupee size={16} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
            {currencySymbol}{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-400">Approved procurement ceiling</p>
        </div>

        {/* Used Budget */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Used / Committed</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Clock size={16} />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 font-mono">
            {currencySymbol}{used.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>POs: {currencySymbol}{committed.toLocaleString()}</span>
            <span>•</span>
            <span>Settled: {currencySymbol}{spent.toLocaleString()}</span>
          </div>
        </div>

        {/* Remaining Budget */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase">
            <span>Remaining Balance</span>
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${remaining <= (total * 0.15) ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'}`}>
              <Layers size={16} />
            </div>
          </div>
          <p className={`text-2xl font-extrabold font-mono ${remaining <= (total * 0.15) ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {currencySymbol}{remaining.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-400">
            {100 - utilizationPct}% available for future orders
          </p>
        </div>
      </div>

      {/* Utilization Progress Bar */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <TrendingUp size={14} className="text-purple-600 dark:text-purple-400" />
            Budget Utilization Rate
          </span>
          <span className={`font-mono text-xs px-2 py-0.5 rounded-full ${utilizationPct > 90 ? 'bg-rose-500/10 text-rose-600' : utilizationPct > 75 ? 'bg-amber-500/10 text-amber-600' : 'bg-purple-500/10 text-purple-600 dark:text-purple-400'}`}>
            {utilizationPct}% Utilized
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${getProgressColor()}`}
            style={{ width: `${utilizationPct}%` }}
          />
        </div>

        {utilizationPct > 90 && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>Warning: Over 90% of your annual procurement allocation is utilized or committed.</span>
          </div>
        )}
      </div>

      {/* Recent Orders Linked to Budget */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <ShoppingBag size={14} className="text-purple-600 dark:text-purple-400" />
            Recent Orders Drawing from Budget
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-[#0b1329]/50 border-b border-slate-100 dark:border-slate-800 text-[10px] font-extrabold text-slate-400 uppercase">
                <th className="py-2.5 px-4">PO Number</th>
                <th className="py-2.5 px-4">Vendor</th>
                <th className="py-2.5 px-4">Description</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4 text-right">Amount</th>
                <th className="py-2.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
              {recentPos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No purchase orders recorded for this fiscal cycle.
                  </td>
                </tr>
              ) : (
                recentPos.slice(0, 5).map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">{po.poNumber}</td>
                    <td className="py-3 px-4 text-slate-800 dark:text-slate-200">{po.vendor}</td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{po.items}</td>
                    <td className="py-3 px-4 text-slate-400">{po.date || new Date(po.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {currencySymbol}{(po.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold ${po.status === 'received' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-indigo-500/10 text-indigo-600'}`}>
                        {po.status ? po.status.toUpperCase() : 'ORDERED'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
