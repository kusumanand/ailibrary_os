import React from 'react';
import { Search, X } from 'lucide-react';

/**
 * ShelfFilterToolbar
 * Single Responsibility: Search bar with clear action, branch selector, and status filter buttons.
 */
export default function ShelfFilterToolbar({
  searchQuery,
  setSearchQuery,
  branches = [],
  selectedBranch,
  setSelectedBranch,
  quickFilter,
  setQuickFilter
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search Shelf Name, Code, Floor, Section, Rack..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {branches.length > 0 && (
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0b1329] p-1 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300">
          {['all', 'active', 'available', 'full', 'empty'].map((f) => (
            <button
              key={f}
              onClick={() => setQuickFilter(f)}
              className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
                quickFilter === f
                  ? 'bg-white dark:bg-purple-600 text-purple-700 dark:text-white shadow-sm font-bold'
                  : 'hover:text-slate-900'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
