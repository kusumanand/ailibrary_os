'use client';
import React from 'react';
import { Search } from 'lucide-react';

export default function MemberHoldsTab({
  reservations = [],
  onNavigate,
  handleCancelReservation
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">My Active Book Reservations & Waitlist Queue</h3>
          <p className="text-xs text-slate-500 mt-0.5">When reserved titles are returned, notifications are dispatched for immediate counter pickup</p>
        </div>
        <button onClick={() => onNavigate('books')} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1">
          <Search size={13} /> Find Books to Hold
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Book Title</th>
              <th className="px-4 py-3">Author</th>
              <th className="px-4 py-3">Pickup Branch</th>
              <th className="px-4 py-3">Reserved On</th>
              <th className="px-4 py-3">Queue Position</th>
              <th className="px-4 py-3">Hold Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {reservations.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">No active book hold requests.</td></tr>
            ) : (
              reservations.map((r) => {
                const isReady = r.status === 'ready';

                return (
                  <tr key={r.id} className={isReady ? 'bg-emerald-500/5' : ''}>
                    <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">
                      <div>{r.title || r.bookTitle}</div>
                      {r.copyBarcode && isReady && (
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-normal">
                          Held Copy: {r.copyBarcode}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{r.author || r.bookAuthor || '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                        🏢 {r.pickupBranchName || 'Main Branch'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">
                      {isReady ? '✓ Top of queue' : `#${r.queuePosition || 1} in line`}
                    </td>
                    <td className="px-4 py-3">
                      {isReady ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 animate-pulse">
                          🟢 READY FOR PICKUP
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 uppercase">
                          {r.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.status !== 'fulfilled' && r.status !== 'cancelled' && (
                        <button
                          onClick={() => handleCancelReservation(r.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                        >
                          Cancel Hold
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
