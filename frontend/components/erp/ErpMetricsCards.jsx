import React from 'react';
import { ShoppingBag, Plus, Download } from 'lucide-react';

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
  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ShoppingBag className="text-purple-600 dark:text-purple-400" size={24} />
            ERP & Procurement Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Publisher directory, acquisition requests, purchase orders, fiscal budget commitment, and goods receiving intake
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            onClick={onOpenPoModal}
            className="h-9 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Plus size={15} /> Create Purchase Order
          </button>
          <button
            onClick={onExportCsv}
            className="h-9 px-3.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Financial Metric Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Publishers</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
            {dashboard?.activePublishers || publishers.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Total POs</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1">
            {dashboard?.totalPOs || purchaseOrders.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Fiscal Budget</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">
            {formatCurrency(totalApprovedBudget || dashboard?.allocatedBudget || 1000000)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Committed POs</p>
          <p className="text-xl font-extrabold text-indigo-600 mt-1">
            {formatCurrency(totalCommittedAmount || dashboard?.committedBudget || 0)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-wider">Available Funds</p>
          <p className="text-xl font-extrabold text-cyan-600 mt-1">
            {formatCurrency(totalAvailableAmount || dashboard?.remainingBudget || 1000000)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Pending Reqs</p>
          <p className="text-xl font-extrabold text-amber-600 mt-1">
            {dashboard?.pendingRequests || acquisitions.filter((a) => a.status === 'submitted').length}
          </p>
        </div>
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
