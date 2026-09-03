import React from 'react';
import { ShoppingBag, Plus, Download, Building2, DollarSign, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import KpiCard from '../ui/KpiCard';

/**
 * ErpMetricsCards
 * Single Responsibility: Header banner, financial telemetry KPI cards, and sub-navigation tab switcher.
 */
export default function ErpMetricsCards({
  dashboard,
  publishers = [],
  purchaseOrders = [],
  acquisitions = [],
  totalApprovedBudget,
  totalCommittedAmount,
  totalAvailableAmount,
  formatCurrency,
  onOpenPoModal,
  onExportCsv,
  activeTab,
  setActiveTab,
  tabs = []
}) {
  const pendingReqCount = dashboard?.pendingRequests || acquisitions.filter((a) => a.status === 'submitted').length;

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ShoppingBag className="text-purple-600 dark:text-purple-400" size={22} />
            ERP & Procurement Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Publisher directory, acquisition requests, purchase orders, fiscal budget commitment, and goods receiving intake
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            onClick={onOpenPoModal}
            className="btn btn-primary text-xs rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus size={14} /> Create Purchase Order
          </button>
          <button
            onClick={onExportCsv}
            className="btn btn-secondary text-xs rounded-lg flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download size={13} /> Export CSV
          </button>
        </div>
      </div>

      {/* Financial Metric Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard
          label="Publishers"
          value={dashboard?.activePublishers || publishers.length}
          subtitle="Registered vendors"
          icon={Building2}
          color="text-indigo-500"
        />
        <KpiCard
          label="Total POs"
          value={dashboard?.totalPOs || purchaseOrders.length}
          subtitle="Orders generated"
          icon={ShoppingBag}
          color="text-purple-500"
        />
        <KpiCard
          label="Fiscal Budget"
          value={formatCurrency(totalApprovedBudget || dashboard?.allocatedBudget || 1000000)}
          subtitle="Annual allocation"
          icon={DollarSign}
          color="text-emerald-500"
        />
        <KpiCard
          label="Committed POs"
          value={formatCurrency(totalCommittedAmount || dashboard?.committedBudget || 0)}
          subtitle="Committed funds"
          icon={Clock}
          color="text-indigo-500"
        />
        <KpiCard
          label="Available Funds"
          value={formatCurrency(totalAvailableAmount || dashboard?.remainingBudget || 1000000)}
          subtitle="Remaining balance"
          icon={CheckCircle2}
          color="text-cyan-500"
        />
        <KpiCard
          label="Pending Reqs"
          value={pendingReqCount}
          subtitle="Awaiting review"
          highlight={Boolean(pendingReqCount > 0)}
          badge={pendingReqCount > 0 ? `${pendingReqCount} Pending` : 'Clear'}
          badgeColor={pendingReqCount > 0 ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10' : 'text-slate-500 bg-slate-100 dark:bg-slate-800'}
          icon={AlertTriangle}
          color="text-amber-500"
        />
      </div>

      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold shadow-xs">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
                activeTab === t.id
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
