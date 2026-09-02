import React from 'react';

/**
 * StaffActivityTable
 * Single Responsibility: Renders audit logs and action trail specifically executed by staff.
 */
export default function StaffActivityTable({ activities = [] }) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
        Real-time Staff Action Audit Stream
      </h3>
      {activities.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-6">No recent staff activity records logged.</p>
      ) : (
        <div className="space-y-2 text-xs">
          {activities.map((act) => (
            <div
              key={act.id}
              className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-slate-900 dark:text-white">
                  {act.staffName} <span className="text-purple-600 font-normal">({act.action})</span>
                </p>
                <p className="text-[10px] text-slate-400">
                  {act.resourceType} • IP: {act.ipAddress || '127.0.0.1'}
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {new Date(act.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
