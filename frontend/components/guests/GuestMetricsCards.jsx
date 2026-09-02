import React from 'react';

/**
 * GuestMetricsCards
 * Single Responsibility: Renders high-level guest KPI counters and distribution charts for the dashboard tab.
 */
export default function GuestMetricsCards({ metrics, visitors = [], requests = [] }) {
  return (
    <div className="space-y-6">
      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="glass-card p-4 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Total Guests</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-2">
            {metrics?.totalGuests || visitors.length}
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Registered pool</span>
        </div>
        <div className="glass-card p-4 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Today's Visits</span>
          <div className="text-2xl font-black text-emerald-500 mt-2">
            {metrics?.todaysVisitors || 0}
          </div>
          <span className="text-[10px] text-emerald-400 mt-1">Checked in today</span>
        </div>
        <div className="glass-card p-4 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Currently Inside</span>
          <div className="text-2xl font-black text-purple-500 mt-2">
            {metrics?.currentlyInside || 0}
          </div>
          <span className="text-[10px] text-purple-400 mt-1">In reading room</span>
        </div>
        <div className="glass-card p-4 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Active Passes</span>
          <div className="text-2xl font-black text-cyan-500 mt-2">
            {metrics?.activePasses || visitors.filter(v => v.status === 'scheduled' || v.status === 'currently_inside').length}
          </div>
          <span className="text-[10px] text-cyan-400 mt-1">Valid QR passes</span>
        </div>
        <div className="glass-card p-4 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Pending Requests</span>
          <div className="text-2xl font-black text-amber-500 mt-2">
            {metrics?.pendingRequests || requests.filter(r => r.status === 'new' || r.status === 'pending').length}
          </div>
          <span className="text-[10px] text-amber-400 mt-1">Awaiting review</span>
        </div>
        <div className="glass-card p-4 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Converted Members</span>
          <div className="text-2xl font-black text-emerald-600 mt-2">
            {metrics?.convertedMembers || visitors.filter(v => v.membership_status === 'converted').length}
          </div>
          <span className="text-[10px] text-emerald-500 mt-1">1-click upgrades</span>
        </div>
      </div>

      {/* Guest Analytics Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5 space-y-3">
          <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Guest Types Distribution</h3>
          <div className="space-y-2">
            {(metrics?.guestTypeDistribution || [
              { guest_type: 'general', count: 3 },
              { guest_type: 'researcher', count: 1 }
            ]).map((t, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="font-bold capitalize">{t.guest_type.replace('_', ' ')}</span>
                <span className="badge badge-purple text-[10px]">{t.count} visitors</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-5 space-y-3">
          <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Top Institutions & Sources</h3>
          <div className="space-y-2">
            {(metrics?.sourceDistribution || [
              { source: 'Walk-in / Direct', count: 3 },
              { source: 'Oxford Humanities Institute', count: 1 }
            ]).map((s, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-xl bg-slate-50 dark:bg-white/5">
                <span className="font-bold">{s.source}</span>
                <span className="badge badge-standard text-[10px]">{s.count} visits</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
