'use client';
import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function AnalyticsAuditTab({
  reportData,
  isReportLoading
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
        <ShieldCheck className="text-emerald-600" size={16} /> Operational Audit Trail & Historical Log
      </h3>
      {isReportLoading ? (
        <p className="text-xs text-slate-400 py-6 text-center">Loading audit records...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Resource Type</th>
                <th className="px-4 py-3">Actor Name</th>
                <th className="px-4 py-3">Actor Email</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {((Array.isArray(reportData) ? reportData : [])).map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300">
                      {a.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500">{a.resourceType}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{a.actorName || 'System'}</td>
                  <td className="px-4 py-3 text-slate-500">{a.actorEmail || 'system@core'}</td>
                  <td className="px-4 py-3 text-slate-400 font-mono">{a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'}</td>
                </tr>
              ))}
              {(!Array.isArray(reportData) || reportData.length === 0) && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No recent audit log records.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
