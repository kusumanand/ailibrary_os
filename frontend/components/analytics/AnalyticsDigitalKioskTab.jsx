'use client';
import React from 'react';
import { FileText } from 'lucide-react';

export default function AnalyticsDigitalKioskTab({
  reportData,
  isReportLoading
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
        <FileText className="text-indigo-600" size={16} /> Digital Library E-Book & Reader Session Activity
      </h3>
      {isReportLoading ? (
        <p className="text-xs text-slate-400 py-6 text-center">Loading digital media metrics...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
              <tr>
                <th className="px-4 py-3">Digital Book Title</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Max License Seats</th>
                <th className="px-4 py-3">Active Concurrent Sessions</th>
                <th className="px-4 py-3">License Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {((Array.isArray(reportData) ? reportData : [])).map((d) => {
                const maxSeats = d.maxSeats || 1;
                const activeSessions = d.activeSessions || 0;
                const seatUsagePct = maxSeats > 0 ? Math.min(100, Math.round((activeSessions / maxSeats) * 100)) : 0;
                return (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{d.title}</td>
                    <td className="px-4 py-3 font-mono text-purple-600 uppercase">{d.fileFormat || 'PDF'}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{maxSeats}</td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-600">{activeSessions}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-20 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div className="h-full rounded-full bg-indigo-600" style={{ width: `${seatUsagePct}%` }} />
                        </div>
                        <span className="font-mono text-[10px] text-slate-500">{seatUsagePct}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {(!Array.isArray(reportData) || reportData.length === 0) && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No digital assets found in catalog.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
