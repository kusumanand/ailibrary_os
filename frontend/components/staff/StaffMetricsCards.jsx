import React from 'react';
import { Users, UserCheck, ShieldAlert, Send, BookOpen, UserCog } from 'lucide-react';
import KpiCard from '../ui/KpiCard';

/**
 * StaffMetricsCards
 * Single Responsibility: Renders aggregated telemetry counters for staff overview.
 */
export default function StaffMetricsCards({ stats = {} }) {
  const suspendedCount = stats.suspendedStaff || 0;
  const pendingCount = stats.pendingInvitations || 0;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <KpiCard
        label="Total Staff"
        value={stats.totalStaff || 0}
        subtitle="Team accounts"
        icon={Users}
        color="text-indigo-500"
      />
      <KpiCard
        label="Active Staff"
        value={stats.activeStaff || 0}
        subtitle="Operational"
        badge="Active"
        badgeColor="text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
        icon={UserCheck}
        color="text-emerald-500"
      />
      <KpiCard
        label="Suspended"
        value={suspendedCount}
        subtitle="Access revoked"
        highlight={Boolean(suspendedCount > 0)}
        badge={suspendedCount > 0 ? `${suspendedCount} Restricted` : 'None'}
        badgeColor={suspendedCount > 0 ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20' : 'text-slate-500 bg-slate-100 dark:bg-slate-800'}
        icon={ShieldAlert}
        color="text-rose-500"
      />
      <KpiCard
        label="Pending Invites"
        value={pendingCount}
        subtitle="Awaiting sign-up"
        icon={Send}
        color="text-purple-500"
      />
      <KpiCard
        label="Librarians"
        value={stats.librariansCount || 0}
        subtitle="Head / Lead roles"
        icon={BookOpen}
        color="text-indigo-500"
      />
      <KpiCard
        label="Assistants"
        value={stats.assistantsCount || 0}
        subtitle="Circulation desk"
        icon={UserCog}
        color="text-cyan-500"
      />
    </div>
  );
}
