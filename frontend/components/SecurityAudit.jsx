'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  KeyRound,
  Database,
  Download,
  Trash2,
  Activity,
  ShieldCheck,
  Lock,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Search,
  Filter,
  UserCheck,
  UserX,
  FileText,
  Sliders,
  X,
  Eye,
  Laptop,
  LogOut
} from 'lucide-react';
import { api, downloadCsv } from '../lib/api';
import { useBranch } from '../context/BranchContext';

const SEC_TABS = [
  { id: 'dashboard', label: 'Security Dashboard', icon: ShieldCheck },
  { id: 'all', label: 'Audit Logs Ledger', icon: Activity },
  { id: 'logins', label: 'Login & Access Logs', icon: KeyRound },
  { id: 'security_events', label: 'Security Events', icon: ShieldAlert },
  { id: 'active_sessions', label: 'Active Sessions', icon: Laptop },
  { id: 'permission_changes', label: 'Permission Changes', icon: Lock },
  { id: 'data_changes', label: 'Data Modifications', icon: Database },
  { id: 'settings', label: 'Security Settings', icon: Sliders }
];

const MODULES = [
  { id: 'all', label: 'All Modules' },
  { id: 'authentication', label: 'Authentication & Security' },
  { id: 'circulation', label: 'Circulation & Loans' },
  { id: 'members', label: 'Member Directory' },
  { id: 'procurement', label: 'ERP & Procurement' },
  { id: 'budget', label: 'Fiscal Budgets' },
  { id: 'digital', label: 'DRM Digital Library' },
  { id: 'reports', label: 'Reports & Analytics' },
  { id: 'system', label: 'System & Config' }
];

export default function SecurityAudit({ activeTenant, auditLogs, onRefresh, activeRole }) {
  const { activeBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedModule, setSelectedModule] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [dashboard, setDashboard] = useState(null);
  const [logs, setLogs] = useState(Array.isArray(auditLogs) ? auditLogs : []);
  const [sessions, setSessions] = useState([]);
  const [secSettings, setSecSettings] = useState({ maxFailedLogins: 5, accountLockMinutes: 30, sessionTimeoutMinutes: 120, auditRetentionDays: 365 });

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 50, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadSecurityData = useCallback(async (currentPage = 1) => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const branchParam = activeBranchId ? `&branchId=${activeBranchId}` : '';
      const [dashRes, logRes, sessRes, setRes] = await Promise.all([
        api.get(`/audit-logs/dashboard${branchParam ? `?${branchParam.slice(1)}` : ''}`).catch(() => null),
        api.get(`/audit-logs?tab=${activeTab}&module=${selectedModule}&severity=${selectedSeverity}&search=${encodeURIComponent(searchQuery)}&page=${currentPage}&limit=50${branchParam}`),
        api.get(`/audit-logs/sessions${branchParam ? `?${branchParam.slice(1)}` : ''}`).catch(() => []),
        api.get('/audit-logs/settings').catch(() => ({ maxFailedLogins: 5, accountLockMinutes: 30, sessionTimeoutMinutes: 120, auditRetentionDays: 365 }))
      ]);

      if (dashRes) setDashboard(dashRes);

      if (Array.isArray(logRes)) {
        setLogs(logRes);
        if (logRes.pagination) {
          setPagination(logRes.pagination);
        } else {
          setPagination({ total: logRes.length, page: currentPage, limit: 50, totalPages: Math.ceil(logRes.length / 50) || 1 });
        }
      } else if (logRes && (Array.isArray(logRes.logs) || Array.isArray(logRes.data))) {
        const rawList = logRes.logs || logRes.data;
        setLogs(rawList);
        if (logRes.pagination) {
          setPagination(logRes.pagination);
        } else {
          setPagination({ total: rawList.length, page: currentPage, limit: 50, totalPages: 1 });
        }
      }

      if (Array.isArray(sessRes)) setSessions(sessRes);
      if (setRes) setSecSettings(setRes);
    } catch (err) {
      console.error('Error loading security telemetry:', err);
      setFetchError(err.message || 'Failed loading audit records');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, selectedModule, selectedSeverity, searchQuery, activeBranchId]);

  useEffect(() => {
    setPage(1);
    loadSecurityData(1);
  }, [loadSecurityData]);

  const handleRevokeSession = async (id) => {
    try {
      await api.delete(`/audit-logs/sessions/${id}`);
      await loadSecurityData();
      alert('Session terminated successfully');
    } catch (err) {
      alert(err.message || 'Failed revoking session');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.patch('/audit-logs/settings', secSettings);
      alert('Security settings saved');
      await loadSecurityData();
    } catch (err) {
      alert(err.message || 'Failed saving security settings');
    }
  };

  const [isExporting, setIsExporting] = useState(false);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      await downloadCsv('/audit-logs/export/csv', `security_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      alert(err.message || 'Failed to export audit logs CSV');
    } finally {
      setIsExporting(false);
    }
  };

  const getSeverityBadge = (sev) => {
    switch (sev) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 uppercase">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 uppercase">HIGH</span>;
      case 'MEDIUM':
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 uppercase">MEDIUM</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-500/10 text-slate-500 uppercase">INFO</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ShieldCheck className="text-purple-600 dark:text-purple-400" size={24} />
            Security & Audit Logs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Audit logs, active session management, permission tracking, and security policy configuration
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={isExporting}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white shadow-md hover:bg-purple-500 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {isExporting ? 'Exporting...' : 'Export Audit CSV'}
          </button>
        </div>
      </div>

      {/* Security Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Events Today</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{dashboard?.eventsToday || logs.length}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Critical Alerts</p>
          <p className="text-xl font-extrabold text-rose-600 mt-1">{dashboard?.criticalEvents || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Failed Logins</p>
          <p className="text-xl font-extrabold text-amber-600 mt-1">{dashboard?.failedLogins || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Successful Logins</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">{dashboard?.successfulLogins || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Active Sessions</p>
          <p className="text-xl font-extrabold text-indigo-600 mt-1">{dashboard?.activeSessions || sessions.length}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Permission Updates</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1">{dashboard?.permissionChanges || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-wider">Data Changes</p>
          <p className="text-xl font-extrabold text-cyan-600 mt-1">{dashboard?.dataChanges || 0}</p>
        </div>
      </div>

      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold shadow-xs">
        {SEC_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${activeTab === t.id ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Sessions Tab */}
      {activeTab === 'active_sessions' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Active Authenticated Sessions Roster</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Device / Browser</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Last Activity</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {sessions.map(s => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{s.userName} ({s.email})</td>
                    <td className="px-4 py-3 text-slate-500">{s.device || 'Chrome / Windows'}</td>
                    <td className="px-4 py-3 font-mono text-purple-600 font-bold">{s.ip || '127.0.0.1'}</td>
                    <td className="px-4 py-3 text-slate-500">{s.lastActivity ? new Date(s.lastActivity).toLocaleString() : 'Active'}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleRevokeSession(s.id)} className="px-3 py-1 rounded text-rose-600 bg-rose-50 font-bold hover:bg-rose-100 flex items-center gap-1">
                        <LogOut size={12} /> Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Security Settings Tab */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4 max-w-xl">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Tenant Security Thresholds</h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1">Max Failed Login Attempts</label>
              <input type="number" min="1" max="20" value={secSettings.maxFailedLogins} onChange={(e) => setSecSettings({ ...secSettings, maxFailedLogins: parseInt(e.target.value, 10) })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Account Lock Duration (Minutes)</label>
              <input type="number" min="5" max="1440" value={secSettings.accountLockMinutes} onChange={(e) => setSecSettings({ ...secSettings, accountLockMinutes: parseInt(e.target.value, 10) })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Audit Log Retention Period (Days)</label>
              <input type="number" min="30" max="3650" value={secSettings.auditRetentionDays} onChange={(e) => setSecSettings({ ...secSettings, auditRetentionDays: parseInt(e.target.value, 10) })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 text-white">Save Security Settings</button>
        </form>
      )}

      {/* Main Audit Stream Table (for All, Logins, Security Events, Permission Changes, Data Modifications) */}
      {activeTab !== 'active_sessions' && activeTab !== 'settings' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          {fetchError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle size={16} />
                <span>{fetchError}</span>
              </div>
              <button onClick={() => loadSecurityData(page)} className="font-bold underline hover:no-underline">Retry</button>
            </div>
          )}

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Immutable Security Audit Trail</h3>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="Search user, action, IP..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs w-48 text-slate-900 dark:text-white"
                />
              </div>

              <select value={selectedModule} onChange={(e) => setSelectedModule(e.target.value)} className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-slate-50 dark:bg-[#0b1329]">
                {MODULES.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>

              <select value={selectedSeverity} onChange={(e) => setSelectedSeverity(e.target.value)} className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-slate-50 dark:bg-[#0b1329]">
                <option value="all">All Severities</option>
                <option value="INFO">INFO</option>
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Operator User</th>
                  <th className="px-4 py-3">Event Action</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Target Resource</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">IP Address</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={8} className="py-3 px-4">
                        <div className="h-6 w-full rounded-md skeleton-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : logs.length === 0 ? (
                  <tr><td colSpan={8} className="py-8 text-center text-slate-400">No audit events recorded for current filters.</td></tr>
                ) : (
                  logs.map(l => (
                    <tr key={l.id}>
                      <td className="px-4 py-3 text-slate-500 font-mono">{new Date(l.time).toLocaleString()}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{l.user}</td>
                      <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400">{l.action}</td>
                      <td className="px-4 py-3 uppercase text-[10px] font-bold text-slate-500">{l.module || 'system'}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{l.resource}</td>
                      <td className="px-4 py-3">{getSeverityBadge(l.severity)}</td>
                      <td className="px-4 py-3 font-mono text-slate-400">{l.ip || '127.0.0.1'}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => setSelectedLog(l)} className="p-1 text-purple-600 hover:bg-purple-50 rounded">
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-500">
                Showing page <strong className="text-slate-900 dark:text-white">{pagination.page}</strong> of <strong className="text-slate-900 dark:text-white">{pagination.totalPages}</strong> ({pagination.total} total records)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const prev = Math.max(1, page - 1);
                    setPage(prev);
                    loadSecurityData(prev);
                  }}
                  disabled={page <= 1 || isLoading}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#0b1329] disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  Previous
                </button>
                <button
                  onClick={() => {
                    const next = Math.min(pagination.totalPages, page + 1);
                    setPage(next);
                    loadSecurityData(next);
                  }}
                  disabled={page >= pagination.totalPages || isLoading}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-[#0b1329] disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
            <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Audit Event Details</h3>
              <button onClick={() => setSelectedLog(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"><X size={18} /></button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Event Action:</span>
                <span className="font-bold text-purple-600 font-mono">{selectedLog.action}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Operator User:</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedLog.user}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Timestamp:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{new Date(selectedLog.time).toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">IP Address:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{selectedLog.ip || '127.0.0.1'}</span>
              </div>
              <div>
                <span className="text-slate-500 block mb-1">Audit Details Payload:</span>
                <pre className="p-3 rounded-xl bg-slate-900 text-cyan-400 text-[11px] font-mono overflow-x-auto max-h-40">
                  {typeof selectedLog.details === 'object' ? JSON.stringify(selectedLog.details, null, 2) : selectedLog.details || 'No additional payload stored.'}
                </pre>
              </div>
            </div>
            <div className="px-6 py-4 flex justify-end border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
              <button onClick={() => setSelectedLog(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
