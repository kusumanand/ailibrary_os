import React from 'react';

/**
 * MemberMetricsCards
 * Single Responsibility: Renders patron dashboard metric cards.
 */
export default function MemberMetricsCards({ stats }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Patrons</p>
        <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{stats.totalMembers}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Active</p>
        <p className="text-xl font-extrabold text-emerald-600 mt-1">{stats.activeMembers}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Inactive</p>
        <p className="text-xl font-extrabold text-slate-500 mt-1">{stats.inactiveMembers}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Expiring Soon</p>
        <p className="text-xl font-extrabold text-amber-600 mt-1">{stats.expiringSoon}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Suspended</p>
        <p className="text-xl font-extrabold text-rose-600 mt-1">{stats.suspendedMembers}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">New (Month)</p>
        <p className="text-xl font-extrabold text-indigo-600 mt-1">{stats.newThisMonth}</p>
      </div>
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Has Fines</p>
        <p className="text-xl font-extrabold text-purple-600 mt-1">{stats.membersWithFines}</p>
      </div>
    </div>
  );
}
