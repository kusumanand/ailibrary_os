import React from 'react';
import { 
  Building2, 
  Users, 
  IndianRupee, 
  Activity, 
  ShieldAlert, 
  Layers, 
  CheckCircle2,
  TrendingUp
} from 'lucide-react';
import StatCard from '../ui/StatCard';

export default function PlatformMetrics({ metrics, healthStatus }) {
  const totalTenants = metrics?.totalTenants ?? (metrics?.tenants?.total || 0);
  const activeTenants = metrics?.activeTenants ?? (metrics?.tenants?.active || 0);
  const totalUsers = metrics?.totalUsers ?? (metrics?.users?.total || 0);
  const mrr = metrics?.mrr ?? metrics?.revenue?.monthlyRecurringRevenue ?? 0;
  const dbStatus = healthStatus?.database?.status || 'connected';
  const apiLatency = healthStatus?.latencyMs ? `${healthStatus.latencyMs}ms` : '< 12ms';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tenants"
          value={totalTenants}
          subtitle={`${activeTenants} active across platform`}
          icon={Building2}
          color="indigo"
          trend="+12% this month"
          trendDirection="up"
        />

        <StatCard
          title="Global Platform Users"
          value={totalUsers}
          subtitle="Cross-tenant registered accounts"
          icon={Users}
          color="cyan"
          trend="+28% this quarter"
          trendDirection="up"
        />

        <StatCard
          title="Monthly Recurring Revenue"
          value={`₹${Number(mrr).toLocaleString()}`}
          subtitle="Active subscription billing"
          icon={IndianRupee}
          color="emerald"
          trend="+18.5%"
          trendDirection="up"
        />

        <StatCard
          title="Platform Latency"
          value={apiLatency}
          subtitle={`DB Status: ${dbStatus}`}
          icon={Activity}
          color="purple"
          trend="99.98% uptime"
          trendDirection="up"
        />
      </div>

      {metrics?.planDistribution && (
        <div className="glass-panel rounded-2xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              Tenant Plan Distribution
            </h3>
            <span className="text-xs text-slate-400">Multi-tier breakdown</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {Object.entries(metrics.planDistribution).map(([plan, count]) => (
              <div
                key={plan}
                className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col justify-between"
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {plan}
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-xl font-bold text-white">{count}</span>
                  <span className="text-xs text-slate-500">tenants</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
