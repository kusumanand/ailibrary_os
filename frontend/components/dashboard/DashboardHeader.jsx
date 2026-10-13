'use client';
import React from 'react';
import { Clock, RefreshCw, GitBranch, Search } from 'lucide-react';
import { useBranch } from '../../context/BranchContext';

export default function DashboardHeader({
  isAdmin = true,
  activeRole = '',
  user = null,
  currentDateTime,
  formattedDate,
  formattedTime,
  range,
  setRange,
  load,
  loading,
  onOpenSearch
}) {
  const { branches, activeBranchId, setActiveBranchId, isBranchLocked } = useBranch();
  const normRole = (activeRole || user?.role || 'tenant_admin').toLowerCase();

  const getRoleBadge = () => {
    switch (normRole) {
      case 'assistant_librarian':
        return {
          label: 'Assistant Librarian',
          subtitle: 'Front desk circulation, patron checkouts, barcode scanning & shelf inventory lookup',
          badgeColor: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
        };
      case 'librarian':
        return {
          label: 'Librarian Operations Console',
          subtitle: 'Master catalog curation, shelf bay allocation, circulation desk, holds queue, DRM digital assets & patron management',
          badgeColor: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25'
        };
      case 'super_admin':
        return {
          label: 'Super Admin Governance',
          subtitle: 'Global platform governance, tenant subscriptions & system telemetry',
          badgeColor: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
        };
      default:
        return {
          label: 'Tenant Admin Workspace',
          subtitle: 'Real-time circulation telemetry, inventory analytics, multi-branch operations, staff & financial intelligence',
          badgeColor: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20'
        };
    }
  };

  const roleMeta = getRoleBadge();

  return (
    <div className="glass-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-indigo-500/20 shadow-sm rounded-2xl">
      {/* Title & Context */}
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Dashboard
          </h1>
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${roleMeta.badgeColor}`}>
            {roleMeta.label}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
          <span>{roleMeta.subtitle}</span>
          {currentDateTime && (
            <>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-600">•</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                <Clock size={12} className="text-indigo-500 shrink-0" />
                <span>{formattedDate}</span>
                <span className="text-slate-400 dark:text-slate-500">•</span>
                <span>{formattedTime}</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Global Controls: Branch Selector, Search, Range & Refresh */}
      <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto shrink-0 bg-slate-100/80 dark:bg-white/5 p-1.5 rounded-2xl border border-slate-200/60 dark:border-white/10 shadow-inner">
        {/* Branch Workspace Selector */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-slate-700 shadow-sm">
          <GitBranch size={13} className="text-purple-600 dark:text-purple-400 shrink-0" />
          {isBranchLocked || normRole === 'assistant_librarian' || normRole === 'librarian' ? (
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[160px]" title="Assigned Branch Workspace">
              {branches.find(b => b.id === (activeBranchId || user?.branch_id || user?.branchId))?.name || user?.branch_name || user?.branchName || 'Assigned Branch'}
            </span>
          ) : (
            <select
              value={activeBranchId || 'all'}
              onChange={(e) => setActiveBranchId(e.target.value === 'all' ? '' : e.target.value)}
              className="bg-transparent text-xs font-extrabold text-slate-800 dark:text-slate-200 border-none outline-none cursor-pointer pr-1"
              aria-label="Dashboard Branch Selector"
            >
              <option value="all" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold">
                🏢 All Branches
              </option>
              {branches.map(b => (
                <option key={b.id} value={b.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold">
                  🏢 {b.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Global Search Button */}
        {onOpenSearch && (
          <button
            onClick={onOpenSearch}
            className="h-8 px-2.5 text-xs rounded-xl bg-white dark:bg-[#0b1120] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold border border-slate-200 dark:border-slate-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            title="Global Catalog & Member Search (Ctrl+K)"
          >
            <Search size={13} className="text-slate-400" />
            <span className="hidden sm:inline">Search</span>
          </button>
        )}

        {/* Range Filter */}
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className="h-8 text-xs py-1 px-3 rounded-xl bg-white dark:bg-[#0b1120] text-slate-800 dark:text-slate-200 font-bold border border-slate-200 dark:border-slate-700 shadow-sm outline-none cursor-pointer"
          aria-label="Analytics Date Range"
        >
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="3m">Last 3 Months</option>
          <option value="6m">Last 6 Months</option>
          <option value="1y">Last 1 Year</option>
        </select>

        {/* Refresh Action */}
        <button
          onClick={load}
          disabled={loading}
          title="Refresh real-time dashboard data"
          className="h-8 px-3.5 text-xs rounded-xl bg-white dark:bg-[#0b1120] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-extrabold border border-slate-200 dark:border-slate-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin text-indigo-500' : 'text-slate-500'} />
          <span className="hidden xs:inline">Refresh</span>
        </button>
      </div>
    </div>
  );
}
