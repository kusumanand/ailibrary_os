'use client';
import React from 'react';
import { BookOpen, Save, RefreshCw, Clock, AlertTriangle } from 'lucide-react';

/**
 * CirculationSettingsTab
 * Single Responsibility: Form controls for loan duration, fine grace period, max renewals, and borrowing caps.
 */
export default function CirculationSettingsTab({ form, onChange, onSubmit, isSaving }) {
  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <BookOpen className="text-indigo-600 dark:text-indigo-400" size={18} />
          Circulation Policies & Fine Governance
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Define global default loan durations, fine grace periods, maximum renewal allowances, and reservation queue rules.
        </p>
      </div>

      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Loan & Renewal Rules</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Default Loan Duration (Days)
            </label>
            <input
              type="number"
              min="1"
              max="90"
              value={form.defaultLoanPeriodDays ?? 14}
              onChange={(e) => onChange({ defaultLoanPeriodDays: parseInt(e.target.value, 10) || 14 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Applies when no membership plan specifies a duration</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Fine Grace Period (Days)
            </label>
            <input
              type="number"
              min="0"
              max="30"
              value={form.fineGracePeriodDays ?? 2}
              onChange={(e) => onChange({ fineGracePeriodDays: parseInt(e.target.value, 10) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Days after due date before overdue fines start accumulating</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Maximum Allowed Renewals per Loan
            </label>
            <input
              type="number"
              min="0"
              max="10"
              value={form.maxRenewals ?? 2}
              onChange={(e) => onChange({ maxRenewals: parseInt(e.target.value, 10) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Borrower renewal cap before physical item return is required</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Max Active Reservations per Member
            </label>
            <input
              type="number"
              min="0"
              max="20"
              value={form.maxReservationsPerMember ?? 3}
              onChange={(e) => onChange({ maxReservationsPerMember: parseInt(e.target.value, 10) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Simultaneous hold queue requests permitted per borrower</span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Circulation Rules'}
        </button>
      </div>
    </form>
  );
}
