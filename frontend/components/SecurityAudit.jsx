'use client';
import React from 'react';
import { KeyRound, Database, Download, Trash2, Activity, ShieldCheck, Lock, AlertTriangle } from 'lucide-react';

export default function SecurityAudit({ activeTenant, auditLogs = [] }) {
  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Security & Compliance Engine</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            2FA authentication policies, encrypted cloud backups, data mobility & immutable audit logs
          </p>
        </div>
        <button className="btn btn-rose text-xs rounded-xl" onClick={() => alert('GDPR Data Deletion Request Flow activated.')}>
          <Trash2 size={15} /> Request GDPR Data Purge
        </button>
      </div>

      {/* Security Capability Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 flex flex-col justify-between border-cyan-500/20">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                <KeyRound size={18} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Two-Factor Security (2FA)</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Enforce TOTP authenticator app verification for staff and tenant administrators.
            </p>
          </div>
          <span className="badge badge-basic self-start text-[10px]">
            <ShieldCheck size={11} /> 2FA Policy Enforced
          </span>
        </div>

        <div className="glass-card p-6 flex flex-col justify-between border-emerald-500/20">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                <Database size={18} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">AES-256 Cloud Snapshots</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Automated daily encrypted schema backups with point-in-time recovery.
            </p>
          </div>
          <button
            className="btn btn-emerald text-xs py-2 px-3.5 rounded-xl self-start"
            onClick={() => alert('Triggering instant encrypted DB backup snapshot...')}
          >
            Trigger Backup Snapshot
          </button>
        </div>

        <div className="glass-card p-6 flex flex-col justify-between border-indigo-500/20">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                <Download size={18} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Data Export & Portability</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              Download your full tenant catalog, member records, and borrowing history in JSON format.
            </p>
          </div>
          <button
            className="btn btn-secondary text-xs py-2 px-3.5 rounded-xl self-start"
            onClick={() => alert('Exporting tenant JSON data payload...')}
          >
            Export Tenant JSON
          </button>
        </div>
      </div>

      {/* Activity Audit Table */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Activity size={18} className="text-cyan-500" /> Immutable Activity Audit Log
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Every sensitive action across authentication, catalog, member, and circulation is recorded
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Operator User</th>
                <th>Event Action</th>
                <th>Target Resource</th>
                <th>IP Address</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    No activity logs recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <strong className="text-slate-900 dark:text-white text-xs">{l.user}</strong>
                    </td>
                    <td>
                      <code className="font-mono text-[11px] font-bold text-indigo-600 dark:text-cyan-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                        {l.action}
                      </code>
                    </td>
                    <td className="text-xs text-slate-700 dark:text-slate-300">{l.resource}</td>
                    <td>
                      <code className="font-mono text-xs text-slate-500 dark:text-slate-400">{l.ip || '127.0.0.1'}</code>
                    </td>
                    <td className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(l.time).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
