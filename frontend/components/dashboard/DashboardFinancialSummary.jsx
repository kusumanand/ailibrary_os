'use client';
import React from 'react';
import { IndianRupee, ArrowRight, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';

const formatRupee = (val) => {
  const n = Number(val || 0);
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
};

export default function DashboardFinancialSummary({
  finance = {},
  navigate
}) {
  const membershipRevenue = Number(finance.membershipRevenue) || 0;
  const collectedFines = Number(finance.collectedFines) || 0;
  const outstandingFines = Number(finance.outstandingFines) || 0;
  const totalIncome = membershipRevenue + collectedFines;

  const fiscalBudget = Number(finance.fiscalBudget) || 0;
  const budgetSpent = Number(finance.budgetSpent) || 0;
  const budgetRemaining = Number(finance.budgetRemaining) || 0;

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <IndianRupee size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Revenue &amp; Fine Collection
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Membership dues, overdue penalties &amp; settlement totals
          </p>
        </div>

        <button
          onClick={() => navigate?.('circulation')}
          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>Fines Center</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Main Income Banner */}
      <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-cyan-500/10 border border-emerald-500/20 flex items-center justify-between">
        <div>
          <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Revenue Inflow
          </div>
          <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatRupee(totalIncome)}
          </div>
        </div>
        <div className="text-right">
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            Settled Collections
          </span>
        </div>
      </div>

      {/* Revenue Breakdown */}
      <div className="grid grid-cols-2 gap-3 flex-1">
        <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span>Membership Plans</span>
            <CheckCircle2 size={12} className="text-indigo-500" />
          </div>
          <div className="text-base font-extrabold text-slate-900 dark:text-white">
            {formatRupee(membershipRevenue)}
          </div>
          <div className="text-[10px] text-slate-400">Recurring patron subscriptions</div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span>Fines Collected</span>
            <CheckCircle2 size={12} className="text-emerald-500" />
          </div>
          <div className="text-base font-extrabold text-slate-900 dark:text-white">
            {formatRupee(collectedFines)}
          </div>
          <div className="text-[10px] text-slate-400">Late &amp; damaged copy penalties</div>
        </div>
      </div>

      {/* Outstanding Fines Warning / Status */}
      {outstandingFines > 0 ? (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle size={14} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {formatRupee(outstandingFines)} Outstanding Fines
            </span>
          </div>
          <button
            onClick={() => navigate?.('circulation')}
            className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
          >
            Collect / Waive
          </button>
        </div>
      ) : (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>All member accounts are fully settled with zero pending fines.</span>
        </div>
      )}
    </div>
  );
}
