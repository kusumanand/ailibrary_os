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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {rolesMatrix.map((r) => (
          <div
            key={r.role}
            className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0b1329] flex flex-col justify-between space-y-4 hover:border-purple-300 dark:hover:border-purple-800 transition-all shadow-sm"
          >
            <div>
              <div className="flex justify-between items-start border-b border-slate-200 dark:border-slate-800 pb-3 gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-base text-purple-600 dark:text-purple-400">{r.label}</span>
                    {r.isCustomized && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50">
                        Customized
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{r.description}</p>
                </div>
                <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-900/50 shrink-0">
                  {r.permissionsCount} Permissions
                </span>
              </div>

              <div className="mt-3 space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {r.permissions.map((p) => {
                  const pObj = allPermissions.find((item) => item.id === p);
                  return (
                    <div
                      key={p}
                      className="flex items-start gap-2 p-1.5 rounded-lg bg-white dark:bg-[#111a30] border border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-700 dark:text-slate-300"
                    >
                      <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900 dark:text-slate-200 truncate">{pObj?.name || p}</p>
                        <span className="text-[9px] font-mono text-slate-400">{p}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              {r.isCustomized ? (
                <button
                  onClick={() => onResetDefaults(r.role)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                  title="Reset role permissions to system default"
                >
                  Reset Defaults
                </button>
              ) : (
                <span className="text-[10px] text-slate-400">System Standard</span>
              )}
              <button
                onClick={() => onOpenEditRole(r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition-colors"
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
