import React from 'react';
import { Users, LogIn, UserCheck, QrCode, Clock, Sparkles } from 'lucide-react';
import KpiCard from '../ui/KpiCard';

/**
 * GuestMetricsCards
 * Single Responsibility: Renders high-level guest KPI counters and distribution charts for the dashboard tab.
 */
export default function GuestMetricsCards({ metrics, visitors = [], requests = [] }) {
  const pendingCount = metrics?.pendingRequests || requests.filter(r => r.status === 'new' || r.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard
          label="Total Guests"
          value={metrics?.totalGuests || visitors.length}
          subtitle="Registered pool"
          icon={Users}
          color="text-indigo-500"
        />
        <KpiCard
          label="Today's Visits"
          value={metrics?.todaysVisitors || 0}
          subtitle="Checked in today"
          icon={LogIn}
          color="text-emerald-500"
        />
        <KpiCard
          label="Currently Inside"
          value={metrics?.currentlyInside || 0}
          subtitle="In reading room"
          trend="Live"
          icon={UserCheck}
          color="text-purple-500"
        />
        <KpiCard
          label="Active Passes"
          value={metrics?.activePasses || visitors.filter(v => v.status === 'scheduled' || v.status === 'currently_inside').length}
          subtitle="Valid QR passes"
          icon={QrCode}
          color="text-cyan-500"
        />
        <KpiCard
          label="Pending Requests"
          value={pendingCount}
          subtitle="Awaiting review"
          highlight={Boolean(pendingCount > 0)}
          badge={pendingCount > 0 ? `${pendingCount} Urgent` : 'Clear'}
          badgeColor={pendingCount > 0 ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10' : 'text-slate-500 bg-slate-100 dark:bg-slate-800'}
          icon={Clock}
          color="text-amber-500"
        />
        <KpiCard
          label="Converted Members"
          value={metrics?.convertedMembers || visitors.filter(v => v.membership_status === 'converted').length}
          subtitle="1-click upgrades"
          icon={Sparkles}
          color="text-emerald-500"
        />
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
