import React from 'react';
import { Search, GitBranch, MapPin, User, Pencil, Trash2 } from 'lucide-react';

/**
 * BranchDirectoryTab
 * Single Responsibility: Search filter and rendering branch directory cards with actions.
 */
export default function BranchDirectoryTab({
  searchQuery,
  setSearchQuery,
  isLoading,
  branchList = [],
  onOpenProfile,
  onEditBranch,
  onDeactivateBranch
}) {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search branch by Name, Code, City, Address..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full p-12 text-center text-slate-400 text-xs font-semibold">
            Loading Branch Directory...
          </div>
        ) : branchList.length === 0 ? (
          <div className="col-span-full p-12 text-center text-slate-400 text-xs font-semibold">
            No branches configured yet.
          </div>
        ) : (
          branchList.map((branch) => (
            <div
              key={branch.id}
              className="bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between hover:border-purple-500/40 transition-all"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800/40 flex items-center justify-center font-bold shrink-0">
                      <GitBranch size={20} />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-snug">
                        {branch.name}
                      </h3>
                      <span className="font-mono text-[10px] text-purple-600 dark:text-purple-400 font-bold">
                        {branch.code}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200">
                    Active
                  </span>
                </div>

                <div className="space-y-2 mt-4 text-xs text-slate-600 dark:text-slate-400">
                  {branch.address && (
                    <div className="flex items-start gap-2">
                      <MapPin size={14} className="mt-0.5 shrink-0 text-slate-400" />
                      <span className="leading-tight">
                        {branch.address} {branch.city ? `, ${branch.city}` : ''}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <User size={14} className="shrink-0 text-slate-400" />
                    <span>
                      Manager:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {branch.managerName || 'Unassigned'}
                      </strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    <div>
                      <span className="text-slate-400">Copies:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{branch.totalCopies || 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Active Loans:</span>{' '}
                      <strong className="text-indigo-600">{branch.activeLoans || 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Staff Count:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{branch.staffCount || 0}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400">Members:</span>{' '}
                      <strong className="text-purple-600">{branch.memberCount || 0}</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4 border-t border-slate-100 dark:border-slate-800 mt-4">
                <button
                  onClick={() => onOpenProfile(branch.id)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 flex-1"
                >
                  Overview
                </button>
                <button
                  onClick={() => onEditBranch(branch)}
                  className="p-1.5 rounded-xl text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/40"
                  title="Edit Branch Details"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => onDeactivateBranch(branch)}
                  className="p-1.5 rounded-xl text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/40"
                  title="Deactivate Branch"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
