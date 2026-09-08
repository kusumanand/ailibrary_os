import React from 'react';
import { ShieldCheck, X, CheckCircle2, Search, RotateCcw } from 'lucide-react';

/**
 * StaffRolePermissionsModal
 * Single Responsibility: Granular modal dialog for editing role capability assignments across all RBAC domains.
 */
export default function StaffRolePermissionsModal({
  editingRolePermissions,
  roleSelectedPerms = new Set(),
  rolePermSuccessMessage = '',
  permSearchQuery = '',
  setPermSearchQuery,
  permDomainFilter = 'ALL',
  setPermDomainFilter,
  domainsList = [],
  domainPermsMap = {},
  filteredDomains = [],
  filteredDomainPermsMap = {},
  isSavingRolePerms = false,
  onClose,
  onSelectAllFiltered,
  onDeselectAllFiltered,
  onToggleAllInDomain,
  onTogglePermission,
  onResetToRoleDefaults,
  onSaveRolePermissions
}) {
  if (!editingRolePermissions) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-4xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-[#0b1329]/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-400">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Edit Permissions: {editingRolePermissions.label}
                </h3>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                  {roleSelectedPerms.size} Selected
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Toggle capabilities to customize what members in this role can view, create, edit, or manage.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </div>

        {rolePermSuccessMessage && (
          <div className="mx-5 mt-4 p-3 rounded-2xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-500" />
            {rolePermSuccessMessage}
          </div>
        )}

        {/* Filter / Search Bar & Domain Tabs */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3 bg-white dark:bg-[#111a30] shrink-0">
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="relative w-full sm:w-80">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={permSearchQuery}
                onChange={(e) => setPermSearchQuery(e.target.value)}
                placeholder="Search by name, code or description..."
                className="w-full pl-9 pr-8 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              {permSearchQuery && (
                <button
                  onClick={() => setPermSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={onSelectAllFiltered}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Select All Shown
              </button>
              <button
                type="button"
                onClick={onDeselectAllFiltered}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Deselect All Shown
              </button>
            </div>
          </div>

          {/* Domain Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs custom-scrollbar">
            {domainsList.map((domain) => {
              const countInDomain = (domainPermsMap[domain] || []).filter(p => roleSelectedPerms.has(p.id)).length;
              const totalInDomain = (domainPermsMap[domain] || []).length;
              const isSelected = permDomainFilter === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setPermDomainFilter(domain)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <span>{domain}</span>
                  {domain !== 'ALL' && (
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-purple-700/80 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>
                      {countInDomain}/{totalInDomain}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Permissions List / Groups */}
        <div className="p-5 overflow-y-auto flex-1 custom-scrollbar min-h-0 space-y-6">
          {filteredDomains.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No permissions match the filter criteria.
            </div>
          ) : (
            filteredDomains.map((domain) => {
              const perms = filteredDomainPermsMap[domain] || [];
              if (perms.length === 0) return null;
              const selectedCount = perms.filter(p => roleSelectedPerms.has(p.id)).length;
              const isAllDomainSelected = selectedCount === perms.length;

              return (
                <div key={domain} className="space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-white">{domain}</span>
                      <span className="text-[10px] font-semibold text-slate-500">({selectedCount}/{perms.length} enabled)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleAllInDomain(domain, !isAllDomainSelected)}
                      className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                    >
                      {isAllDomainSelected ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {perms.map((p) => {
                      const isChecked = roleSelectedPerms.has(p.id);
                      return (
                        <label
                          key={p.id}
                          className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer transition-all ${
                            isChecked
                              ? 'bg-purple-50/50 dark:bg-purple-950/20 border-purple-300 dark:border-purple-800/80 shadow-xs'
                              : 'bg-white dark:bg-[#0b1329] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => onTogglePermission(p.id)}
                            className="mt-0.5 h-4 w-4 rounded text-purple-600 focus:ring-purple-500 border-slate-300 dark:border-slate-700 dark:bg-slate-800"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.name}</p>
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                                {p.id}
                              </span>
                            </div>
                            {p.description && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                                {p.description}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0b1329]/50 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetToRoleDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <RotateCcw size={13} /> Reset to Role Defaults
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onSaveRolePermissions}
              disabled={isSavingRolePerms}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 transition-colors shadow-sm inline-flex items-center gap-1.5"
            >
              {isSavingRolePerms ? 'Saving Changes...' : 'Save Role Permissions'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
