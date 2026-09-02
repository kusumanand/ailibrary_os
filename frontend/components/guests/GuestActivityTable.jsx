import React from 'react';
import { Activity } from 'lucide-react';

/**
 * GuestActivityTable
 * Single Responsibility: Displays real-time audit log stream of guest actions for tenant administrators.
 */
export default function GuestActivityTable({ activityLogs = [] }) {
  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="text-purple-500" size={18} />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Guest Security & Audit Log Stream
            </h3>
          </div>
          <span className="badge badge-purple text-[10px]">Audit Stream</span>
        </div>

        <div className="space-y-2 max-h-96 overflow-y-auto custom-scrollbar">
          {activityLogs.length === 0 ? (
            <div className="py-6 text-center text-slate-400 text-xs">Zero recent guest audit entries.</div>
          ) : (
            activityLogs.map((act, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="badge badge-purple text-[9px] uppercase">{act.action}</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {act.details?.fullName || act.details?.guestCode || 'Guest Entity'}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {new Date(act.timestamp || act.created_at).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
