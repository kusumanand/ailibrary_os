'use client';
import React from 'react';
import { UserCheck } from 'lucide-react';

export default function AnalyticsStaffTab({
  reportData,
  isReportLoading
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
        <UserCheck className="text-indigo-600" size={16} /> Staff Operational Throughput & Circulation Desk Activity
      </h3>
      {isReportLoading ? (
        <p className="text-xs text-slate-400 py-6 text-center">Loading staff records...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
              <tr>
                <th className="px-4 py-3">Staff Member</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Assigned Branch</th>
                <th className="px-4 py-3">Total Issues Processed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {((Array.isArray(reportData) ? reportData : [])).map((st) => (
                <tr key={st.id}>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{st.name}</td>
                  <td className="px-4 py-3 text-slate-500">{st.email}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {st.role?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{st.branchName || 'Central'}</td>
                  <td className="px-4 py-3 font-mono font-bold text-purple-600">{st.issuesProcessed || 0}</td>
                </tr>
              ))}
              {(!Array.isArray(reportData) || reportData.length === 0) && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No staff activity data recorded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
