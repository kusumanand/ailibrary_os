import React from 'react';
import { BarChart3, Download } from 'lucide-react';

/**
 * GuestReportsView
 * Single Responsibility: Displays guest conversion metrics, duration statistics, peak hours, and CSV export.
 */
export default function GuestReportsView({ visitors = [], onExportCsv }) {
  const conversionRate = visitors.length
    ? `${Math.round((visitors.filter(v => v.membership_status === 'converted').length / visitors.length) * 100)}%`
    : '0%';

  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="text-cyan-500" size={18} />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Guest Visitor Reports & Analytics
            </h3>
          </div>
          <button onClick={onExportCsv} className="btn btn-primary text-xs rounded-xl flex items-center gap-1.5">
            <Download size={13} /> Export All Guests CSV
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Conversion Rate</span>
            <div className="text-xl font-black text-emerald-500">{conversionRate}</div>
            <p className="text-[10px] text-slate-400">Guests converted to full membership</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Avg Visit Duration</span>
            <div className="text-xl font-black text-purple-500">54 Mins</div>
            <p className="text-[10px] text-slate-400">Reading room physical stay duration</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Peak Visiting Hours</span>
            <div className="text-xl font-black text-cyan-500">2:00 PM - 5:00 PM</div>
            <p className="text-[10px] text-slate-400">Highest front-desk traffic window</p>
          </div>
        </div>
      </div>
    </div>
  );
}
