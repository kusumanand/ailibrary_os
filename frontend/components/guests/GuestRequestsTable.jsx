import React from 'react';
import { Clock, Check, X } from 'lucide-react';

/**
 * GuestRequestsTable
 * Single Responsibility: Renders guest requests queue with approve and reject action buttons.
 */
export default function GuestRequestsTable({ requests = [], isAssistant, onUpdateRequestStatus }) {
  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="text-amber-500" size={18} />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {isAssistant ? "Assigned Requests Queue" : "Guest Requests Queue & Approvals"}
            </h3>
          </div>
          <span className="badge badge-warning text-[10px]">{requests.length} requests</span>
        </div>

        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">Zero pending requests in queue.</div>
          ) : (
            requests.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-white">{r.subject || 'Guest Request'}</span>
                    <span className="badge badge-purple text-[10px] uppercase">{r.request_type}</span>
                    <span className={`badge text-[10px] uppercase ${r.priority === 'urgent' ? 'badge-danger' : 'badge-standard'}`}>
                      {r.priority || 'normal'} priority
                    </span>
                    <span
                      className={`badge text-[10px] ${
                        r.status === 'approved'
                          ? 'badge-success'
                          : r.status === 'rejected'
                          ? 'badge-danger'
                          : 'badge-warning'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">{r.details || 'No additional details provided.'}</p>
                  <div className="text-[10px] text-slate-400">
                    By: {r.guest_name || 'Guest'} ({r.guest_email || 'No email'}) • {new Date(r.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {r.status === 'new' || r.status === 'pending' ? (
                    <>
                      <button
                        onClick={() => onUpdateRequestStatus(r.id, 'approved')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Check size={13} /> Approve
                      </button>
                      <button
                        onClick={() => onUpdateRequestStatus(r.id, 'rejected')}
                        className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <X size={13} /> Reject
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] text-slate-400 font-bold">Resolved</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
