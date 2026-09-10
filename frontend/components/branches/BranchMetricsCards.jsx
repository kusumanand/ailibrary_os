import React from 'react';
import { GitBranch, Download, ArrowRightLeft, Plus } from 'lucide-react';

/**
 * BranchMetricsCards
 * Single Responsibility: Top actions header, real-time KPI metrics banner, and tab switcher.
 */
export default function BranchMetricsCards({
  activeTenant,
  branchCount,
  maxBranches,
  stats,
  activeTab,
  setActiveTab,
  onExportCsv,
  onOpenTransferModal,
  onOpenAddModal
}) {
  return (
    <>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <GitBranch className="text-purple-600 dark:text-purple-400" size={24} />
            Multi-Branch Network & Inventory Distribution
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {activeTenant?.subdomain || 'tenant'} · {branchCount} of {maxBranches} branches configured across campus & public networks
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onExportCsv}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center gap-2"
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            onClick={onOpenTransferModal}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-200 border border-purple-200 dark:border-purple-800/40 transition-all flex items-center gap-2"
          >
            <ArrowRightLeft size={14} /> Transfer Copy
          </button>
          <button
            onClick={onOpenAddModal}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2"
            disabled={typeof maxBranches === 'number' && branchCount >= maxBranches}
          >
            <Plus size={15} /> Add New Branch
          </button>
        </div>
      </div>

      {/* Real-time Dashboard Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Branches</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{stats.totalBranches}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Active Locations</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">{stats.activeBranches}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Physical Copies</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1">{stats.totalCopies}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Active Loans</p>
          <p className="text-xl font-extrabold text-indigo-600 mt-1">{stats.activeLoans}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-wider">Members</p>
          <p className="text-xl font-extrabold text-cyan-600 mt-1">{stats.totalMembers}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Pending Transfers</p>
          <p className="text-xl font-extrabold text-amber-600 mt-1">{stats.pendingTransfers}</p>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold w-fit shadow-xs">
        <button
          onClick={() => setActiveTab('directory')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'directory'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          Branch Directory
        </button>
        <button
          onClick={() => setActiveTab('transfers')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'transfers'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          Cross-Branch Transfers ({stats.pendingTransfers})
        </button>
        <button
          onClick={() => setActiveTab('comparison')}
          className={`px-4 py-2 rounded-xl transition-all ${
            activeTab === 'comparison'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          Branch Comparison Matrix
        </button>
      </div>
    </>
  );
}
