'use client';
import React from 'react';
import { RefreshCw } from 'lucide-react';

export default function DigitalSessionsTab({
  activeSessionsList = [],
  loadActiveSessions,
  handleRevokeSession
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
            Live Active Reader Sessions
          </h3>
          <p className="text-xs text-slate-500">
            Real-time active DRM reader tokens and device leases. Revoking immediately releases the concurrent seat.
          </p>
        </div>
        <button
          onClick={loadActiveSessions}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Refresh Sessions"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {activeSessionsList.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-8">No active DRM reader sessions currently open.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Publication</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Token</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Lease Expiry</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeSessionsList.map((sess) => (
                <tr key={sess.id}>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{sess.bookTitle}</td>
                  <td className="px-4 py-3">
                    <span className="font-bold block">{sess.userName || 'Member'}</span>
                    <span className="text-[10px] text-slate-400">{sess.userEmail}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-purple-600 font-bold">
                    {sess.token.slice(-10)}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    Page {sess.currentPage} ({sess.readingPercent || 0}%)
                  </td>
                  <td className="px-4 py-3 text-slate-500">{new Date(sess.expiresAt).toLocaleTimeString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleRevokeSession(sess.id)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-all"
                    >
                      Revoke Lease
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
