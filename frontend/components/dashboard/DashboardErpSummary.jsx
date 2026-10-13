'use client';
import React from 'react';
import { ShoppingBag, ArrowRight, Truck, IndianRupee, PieChart, CheckCircle2 } from 'lucide-react';

const formatRupee = (val) => {
  const n = Number(val || 0);
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
};

export default function DashboardErpSummary({
  erp = {},
  overview = {},
  navigate
}) {
  const activeVendors = Number(erp.activeVendors) || 0;
  const pendingOrders = Number(erp.pendingOrders) || 0;
  const approvedOrders = Number(erp.approvedOrders) || 0;
  const fiscalBudget = Number(erp.fiscalBudget || overview.currentBudget) || 0;
  const budgetSpent = Number(erp.budgetSpent || overview.budgetSpent) || 0;
  const budgetRemaining = Math.max(0, fiscalBudget - budgetSpent);
  const spentPercent = fiscalBudget > 0 ? Math.min(100, Math.round((budgetSpent / fiscalBudget) * 100)) : 0;

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <ShoppingBag size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              ERP &amp; Procurement Summary
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Fiscal budget utilization, purchase order cycles &amp; vendor network
          </p>
        </div>

        <button
          onClick={() => navigate?.('erp')}
          className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>ERP Module</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Budget Burn Meter */}
      <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-300">Fiscal Budget Burn Rate</span>
          <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{spentPercent}% Spent</span>
        </div>

        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
          <div
            style={{ width: `${spentPercent}%` }}
            className={`h-full rounded-full transition-all duration-500 ${
              spentPercent > 90 ? 'bg-rose-500' : spentPercent > 70 ? 'bg-amber-500' : 'bg-indigo-500'
            }`}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
          <span>Spent: {formatRupee(budgetSpent)}</span>
          <span>Allocated: {formatRupee(fiscalBudget)}</span>
        </div>
      </div>

      {/* Procurement Metrics Grid */}
      <div className="grid grid-cols-3 gap-2.5 flex-1">
        <div className="p-2.5 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 text-center">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Pending POs
          </div>
          <div className="text-base font-black text-amber-600 dark:text-amber-400 mt-1">
            {pendingOrders}
          </div>
          <div className="text-[9px] text-slate-400 mt-0.5">Awaiting sign-off</div>
        </div>

        <div className="p-2.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 text-center">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Approved POs
          </div>
          <div className="text-base font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {approvedOrders}
          </div>
          <div className="text-[9px] text-slate-400 mt-0.5">In fulfillment</div>
        </div>

        <div className="p-2.5 rounded-xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20 text-center">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Active Vendors
          </div>
          <div className="text-base font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {activeVendors}
          </div>
          <div className="text-[9px] text-slate-400 mt-0.5">Publishers &amp; suppliers</div>
        </div>
      </div>
    </div>
  );
}
