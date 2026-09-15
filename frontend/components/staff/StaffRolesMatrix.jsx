import React from 'react';
import { ShieldCheck, RefreshCw, Pencil, CheckCircle2 } from 'lucide-react';

/**
 * StaffRolesMatrix
 * Single Responsibility: Renders role permission capability cards and trigger controls for permission adjustments.
 */
export default function StaffRolesMatrix({
  rolesMatrix = [],
  allPermissions = [],
  onRefresh,
  onResetDefaults,
  onOpenEditRole
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck size={18} className="text-purple-600 dark:text-purple-400" />
            Role Permission Capabilities Matrix
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Customize granular RBAC permissions across system capabilities for each staff tier.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <RefreshCw size={13} /> Refresh Matrix
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {rolesMatrix.map((r) => (
          <div
            key={r.role}
            className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0b1329] flex flex-col justify-between space-y-4 hover:border-purple-300 dark:hover:border-purple-800 transition-all shadow-sm overflow-hidden"
          >
            <div className="space-y-3">
              <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-start justify-between gap-2.5 mb-1.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-extrabold text-base text-purple-600 dark:text-purple-400 leading-snug">
                        {r.label}
                      </h4>
                      {r.isCustomized && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 uppercase tracking-wider shrink-0">
                          Customized
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-xl text-[11px] font-bold bg-purple-100/90 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900/60 shadow-xs whitespace-nowrap">
                      {r.permissionsCount || r.permissions?.length || 0} Permissions
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                  {r.description}
                </p>
              </div>

              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                {r.permissions.map((p) => {
                  const pObj = allPermissions.find((item) => item.id === p);
                  return (
                    <div
                      key={p}
                      className="flex items-start gap-2 p-2 rounded-xl bg-white dark:bg-[#111a30] border border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-700 dark:text-slate-300 shadow-xs hover:border-purple-200 dark:hover:border-purple-900/40 transition-colors"
                    >
                      <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900 dark:text-slate-200 truncate">{pObj?.name || p}</p>
                        <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 block truncate">{p}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              {r.isCustomized ? (
                <button
                  type="button"
                  onClick={() => onResetDefaults(r.role)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                  title="Reset role permissions to system default"
                >
                  Reset Defaults
                </button>
              ) : (
                <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">System Standard</span>
              )}
              <button
                type="button"
                onClick={() => onOpenEditRole(r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors shrink-0"
              >
                <Pencil size={13} /> Edit Permissions
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
