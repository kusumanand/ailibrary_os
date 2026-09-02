import React from 'react';
import { LogIn } from 'lucide-react';

/**
 * GuestVisitsTable
 * Single Responsibility: Renders visits desk log table displaying check-in/check-out timestamps and stay duration.
 */
export default function GuestVisitsTable({ visits = [], isAssistant }) {
  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <LogIn className="text-emerald-500" size={18} />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {isAssistant ? "Today's Check-in Log" : "Guest Physical Visits Desk Log"}
            </h3>
          </div>
          <span className="badge badge-success text-[10px]">{visits.length} logged visits</span>
        </div>

        <div className="overflow-x-auto w-full custom-scrollbar">
          <table className="custom-table text-xs min-w-[850px] w-full">
            <thead>
              <tr>
                <th>Guest Code</th>
                <th>Guest Name</th>
                <th>Check-In Time</th>
                <th>Check-Out Time</th>
                <th>Duration</th>
                <th>Host Staff</th>
                <th>Purpose</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-400">
                    Zero physical visits recorded today.
                  </td>
                </tr>
              ) : (
                visits.map((v) => (
                  <tr key={v.id}>
                    <td className="font-mono font-bold text-purple-600 dark:text-purple-400">
                      {v.guest_code || 'GST-PASS'}
                    </td>
                    <td className="font-bold text-slate-900 dark:text-white">
                      {v.guest_name || 'Walk-in Visitor'}
                    </td>
                    <td>
                      {v.check_in_time
                        ? new Date(v.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : 'N/A'}
                    </td>
                    <td>
                      {v.check_out_time
                        ? new Date(v.check_out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : 'Currently inside'}
                    </td>
                    <td>
                      <span className="badge badge-basic text-[10px]">
                        {v.duration_minutes ? `${v.duration_minutes} mins` : 'Active'}
                      </span>
                    </td>
                    <td>{v.host_staff_name || 'Front Desk'}</td>
                    <td className="max-w-xs truncate">{v.purpose || 'Library access'}</td>
                    <td>
                      <span className={`badge text-[10px] ${v.status === 'checked_in' ? 'badge-success' : 'badge-basic'}`}>
                        {v.status || 'checked_in'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
