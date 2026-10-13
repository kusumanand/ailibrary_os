'use client';
import React from 'react';
import { ShoppingBag, FileText, Clock, CheckCircle2, IndianRupee, Layers } from 'lucide-react';
import KpiCard from '../ui/KpiCard';

export default function ProcurementKpiCards({ dashboard, currencySymbol = '₹' }) {
  const vendors = dashboard?.vendors || { total: dashboard?.totalPublishers || 0, active: dashboard?.activePublishers || 0 };
  const pos = dashboard?.purchaseOrders || {
    total: dashboard?.totalPos || 0,
    open: dashboard?.approvedPos || 0,
    pending: dashboard?.pendingPos || 0,
    receivedThisMonth: dashboard?.receivedPos || 0
  };
  const budget = dashboard?.budget || {
    totalBudget: dashboard?.allocatedBudget || 0,
    usedBudget: (dashboard?.committedBudget || 0) + (dashboard?.spentBudget || 0),
    remainingBudget: dashboard?.remainingBudget || 0
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <KpiCard
        label="Total Vendors"
        value={vendors.total}
        subtitle={`${vendors.active} active suppliers`}
        icon={ShoppingBag}
        color="text-indigo-500"
      />
      <KpiCard
        label="Open POs"
        value={pos.open}
        subtitle={`${pos.total} total orders`}
        icon={FileText}
        color="text-cyan-500"
      />
      <KpiCard
        label="Pending Orders"
        value={pos.pending}
        subtitle="Awaiting processing"
        highlight={pos.pending > 0}
        badge={pos.pending > 0 ? 'Action' : 'Clear'}
        badgeColor={pos.pending > 0 ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10' : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'}
        icon={Clock}
        color="text-amber-500"
      />
      <KpiCard
        label="Received This Month"
        value={pos.receivedThisMonth}
        subtitle="Completed shipments"
        icon={CheckCircle2}
        color="text-emerald-500"
      />
      <KpiCard
        label="Total Budget"
        value={`${currencySymbol}${(budget.totalBudget || 0).toLocaleString()}`}
        subtitle="Annual allocation"
        icon={IndianRupee}
        color="text-purple-500"
      />
      <KpiCard
        label="Remaining Budget"
        value={`${currencySymbol}${(budget.remainingBudget || 0).toLocaleString()}`}
        subtitle={`${currencySymbol}${(budget.usedBudget || 0).toLocaleString()} utilized`}
        highlight={budget.remainingBudget <= (budget.totalBudget * 0.15) && budget.totalBudget > 0}
        badge={budget.remainingBudget <= (budget.totalBudget * 0.15) && budget.totalBudget > 0 ? 'Low' : 'Healthy'}
        badgeColor={budget.remainingBudget <= (budget.totalBudget * 0.15) && budget.totalBudget > 0 ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20' : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'}
        icon={Layers}
        color="text-teal-500"
      />
    </div>
  );
}
