'use client';
import React from 'react';
import { Building2, ArrowRight, BookOpen, Users, RotateCcw, AlertTriangle } from 'lucide-react';

export default function DashboardMultiBranchOverview({
  branches = [],
  navigate
}) {
  const branchList = Array.isArray(branches) ? branches : [];

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Building2 size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Multi-Branch Network Comparison
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Circulation loads, catalog distribution &amp; branch throughput
          </p>
        </div>

        <button
          onClick={() => navigate?.('branches')}
          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>Branch Hub</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Branch Table */}
      <div className="flex-1 overflow-x-auto custom-scrollbar">
        {branchList.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
            No branch records available in the network.
          </div>
        ) : (
          <table className="custom-table text-xs w-full">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-400 text-[10px] uppercase font-bold text-left">
                <th className="py-2.5 px-3">Branch Location</th>
                <th className="py-2.5 px-3">Catalog</th>
                <th className="py-2.5 px-3">Members</th>
                <th className="py-2.5 px-3">Active Loans</th>
                <th className="py-2.5 px-3">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {branchList.map((b) => {
                const hasOverdues = Number(b.overdue_books || 0) > 0;

                return (
                  <tr
                    key={b.id}
                    onClick={() => navigate?.('branches')}
                    className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                      <div>{b.name}</div>
                      <div className="text-[10px] text-slate-400 font-normal">{b.city || b.code || 'Main Campus'}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium">
                      {Number(b.books || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium">
                      {Number(b.members || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20">
                        {Number(b.active_loans || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      {hasOverdues ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          {b.overdue_books} Late
                        </span>
                      ) : (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                          0 Clean
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
