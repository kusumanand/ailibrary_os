import React from 'react';

/**
 * StaffMetricsCards
 * Single Responsibility: Renders aggregated telemetry counters for staff overview.
 */
export default function StaffMetricsCards({ stats = {} }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Staff</p>
        <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{stats.totalStaff || 0}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Active Staff</p>
        <p className="text-xl font-extrabold text-emerald-600 mt-1">{stats.activeStaff || 0}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Suspended</p>
        <p className="text-xl font-extrabold text-rose-600 mt-1">{stats.suspendedStaff || 0}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Pending Invites</p>
        <p className="text-xl font-extrabold text-purple-600 mt-1">{stats.pendingInvitations || 0}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Librarians</p>
        <p className="text-xl font-extrabold text-indigo-600 mt-1">{stats.librariansCount || 0}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-wider">Assistants</p>
        <p className="text-xl font-extrabold text-cyan-600 mt-1">{stats.assistantsCount || 0}</p>
      </div>
    </div>
  );
}
