import React from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * HoldReservationsTable
 * Single Responsibility: Renders hold queue and reservation items with desk action controls.
 */
export default function HoldReservationsTable({
  reservations = [],
  loading = false,
  onRefresh,
  onApprove,
  onReady,
  onFulfill,
  onCancel
}) {
  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Hold Queue & Reservations</h3>
        <button className="btn btn-secondary text-xs rounded-xl" onClick={onRefresh}>
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh Queue
        </button>
      </div>
      <div className="overflow-x-auto min-w-0 custom-scrollbar">
        <table className="custom-table min-w-[850px] w-full">
          <thead>
            <tr>
              <th>Reserved Book Title</th>
              <th>Member Name</th>
              <th>Pickup Branch</th>
              <th>Status</th>
              <th>Requested At</th>
              <th className="text-right">Desk Actions</th>
            </tr>
          </thead>
          <tbody>
            {reservations.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                  No book reservations currently in queue.
                </td>
              </tr>
            ) : (
              reservations.map((r) => (
                <tr key={r.id}>
                  <td className="font-bold text-slate-900 dark:text-white">
                    <div>{r.bookTitle}</div>
                    {r.copyBarcode && (
                      <div className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-normal">
                        Allocated: {r.copyBarcode}
                      </div>
                    )}
                  </td>
                  <td>{r.memberName}</td>
                  <td>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                      🏢 {r.pickupBranchName || 'Main Branch'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${r.status === 'ready' ? 'badge-standard' : r.status === 'approved' ? 'badge-purple' : r.status === 'fulfilled' ? 'badge-basic' : 'badge-danger'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="text-xs text-slate-500">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {r.status === 'pending' && (
                        <button className="btn btn-emerald text-xs px-2.5 py-1 rounded-lg" onClick={() => onApprove(r.id)}>
                          Approve
                        </button>
                      )}
                      {(r.status === 'pending' || r.status === 'approved') && (
                        <button className="btn btn-primary text-xs px-2.5 py-1 rounded-lg" onClick={() => onReady(r.id)}>
                          Mark Ready & Notify
                        </button>
                      )}
                      {r.status === 'ready' && (
                        <button className="btn btn-emerald text-xs px-2.5 py-1 rounded-lg" onClick={() => onFulfill(r.id)}>
                          Fulfill / Issue
                        </button>
                      )}
                      {r.status !== 'fulfilled' && r.status !== 'cancelled' && (
                        <button className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg text-rose-500" onClick={() => onCancel(r.id)}>
                          Cancel Hold
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
