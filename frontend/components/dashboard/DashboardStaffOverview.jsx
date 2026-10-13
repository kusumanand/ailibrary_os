'use client';
import React from 'react';
import { UserCog, ArrowRight, Award } from 'lucide-react';

export default function DashboardStaffOverview({
  staffData = {},
  navigate
}) {
  const summary = staffData.summary || {};
  const activity = Array.isArray(staffData.activity) ? staffData.activity : [];

  const total = Number(summary.total) || 0;
  const librarians = Number(summary.librarians) || 0;
  const assistantLibrarians = Number(summary.assistantLibrarians) || 0;
  const tenantAdmins = Number(summary.tenantAdmins) || 0;
  const active = Number(summary.active) || 0;

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <UserCog size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Staff Roles &amp; Productivity
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Administrative rosters, circulation operators &amp; desk activity
          </p>
        </div>

        <button
          onClick={() => navigate?.('staff')}
          className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>Staff Directory</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Role Breakdown Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Total Staff
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {total}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-purple-500/5 dark:bg-purple-500/10 border border-purple-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Librarians
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {librarians}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Assistants
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {assistantLibrarians}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Active Status
          </div>
          <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {active} / {total}
          </div>
        </div>
      </div>

      {/* Staff Transaction Velocity */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
          <span>Desk Operations Leaders</span>
          <span className="text-[10px] text-slate-400 font-normal">Transactions processed</span>
        </div>

        {activity.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
            No circulation transactions assigned to staff members yet.
          </div>
        ) : (
          <div className="space-y-1.5">
            {activity.slice(0, 4).map((s, idx) => (
              <div
                key={idx}
                className="p-2 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold text-xs flex items-center justify-center shrink-0">
                    <Award size={13} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {s.staff}
                    </div>
                    <div className="text-[10px] text-slate-400 capitalize truncate">
                      {s.role?.replace('_', ' ') || 'Staff'}
                    </div>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 shrink-0">
                  {s.transactions || 0} ops
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
