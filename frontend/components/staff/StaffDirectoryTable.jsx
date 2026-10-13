import React from 'react';
import { Search, UserCog, Info, Pencil, ShieldAlert } from 'lucide-react';

/**
 * StaffDirectoryTable
 * Single Responsibility: Renders staff directory with search/filter controls, data table, and action buttons.
 */
export default function StaffDirectoryTable({
  searchQuery,
  setSearchQuery,
  roleFilter,
  setRoleFilter,
  branchFilter,
  setBranchFilter,
  statusFilter,
  setStatusFilter,
  staffRoles = [],
  branches = [],
  staffList = [],
  isLoading = false,
  onOpenProfile,
  onOpenEdit,
  onToggleSuspend
}) {
  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search staff by Name, Email, Phone, or Staff ID..."
            className="w-full pl-10 pr-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-semibold"
          >
            <option value="">All Staff Roles</option>
            {staffRoles.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>

          {branches.length > 0 && (
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-semibold"
            >
              <option value="">All Branches</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          )}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-semibold"
          >
            <option value="">All Account Statuses</option>
            <option value="active">Active Accounts</option>
            <option value="suspended">Suspended Accounts</option>
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-300 dark:border-[#2e3c59] shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-none">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl skeleton-shimmer shrink-0" />
                  <div className="space-y-1.5">
                    <div className="h-4 w-44 rounded-md skeleton-shimmer" />
                    <div className="h-3 w-32 rounded-md skeleton-shimmer" />
                  </div>
                </div>
                <div className="h-5 w-24 rounded-lg skeleton-shimmer hidden sm:block" />
                <div className="h-4 w-28 rounded-md skeleton-shimmer hidden md:block" />
                <div className="h-5 w-20 rounded-full skeleton-shimmer" />
                <div className="h-7 w-16 rounded-lg skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : staffList.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <UserCog size={40} className="mx-auto text-slate-400 dark:text-slate-500" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No staff members found matching criteria</p>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs align-middle min-w-[850px]">
              <thead className="bg-slate-100/90 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-300 dark:border-[#2e3c59]">
                <tr>
                  <th className="px-4 py-3.5 whitespace-nowrap">Staff Name & Profile</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Assigned Role</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Primary Branch</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Account Status</th>
                  <th className="px-4 py-3.5 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                {staffList.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors align-middle">
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-purple-600 text-white rounded-xl flex items-center justify-center font-bold shrink-0">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate leading-snug">{s.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40 capitalize">
                        {s.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{s.branchName || 'Main Branch'}</span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {s.isActive ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200">
                          Active Access
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200">
                          Suspended
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onOpenProfile(s.id)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Staff Profile & Audit Log"
                        >
                          <Info size={15} />
                        </button>
                        <button
                          onClick={() => onOpenEdit(s)}
                          className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                          title="Edit Role & Details"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => onToggleSuspend(s, s.isActive ? 'suspend' : 'activate')}
                          className="p-1.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          title={s.isActive ? 'Suspend Staff Account' : 'Activate Staff Account'}
                        >
                          <ShieldAlert size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
