import React from 'react';
import { Sparkles } from 'lucide-react';

/**
 * GuestEventsTable
 * Single Responsibility: Displays scheduled events and workshops open to guests and researchers.
 */
export default function GuestEventsTable() {
  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="text-purple-500" size={18} />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Guest Event Registrations & Workshops
            </h3>
          </div>
          <span className="badge badge-purple text-[10px]">Upcoming Events</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border border-purple-500/20 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white">AI in Library Science Workshop</span>
              <span className="badge badge-success text-[10px]">Active</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Open registration session for guest researchers and university fellows.
            </p>
            <div className="text-[10px] text-slate-400">Date: Next Saturday • Capacity: 45 / 50 Registered</div>
          </div>

          <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border border-cyan-500/20 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white">Annual Heritage Book Fair</span>
              <span className="badge badge-standard text-[10px]">Open to Public</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300">
              Community walk-in access with temporary visitor reading badges.
            </p>
            <div className="text-[10px] text-slate-400">Date: End of Month • Expected Visitors: 200+</div>
          </div>
        </div>
      </div>
    </div>
  );
}
