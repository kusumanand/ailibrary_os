import React from 'react';
import { ArrowRightLeft } from 'lucide-react';

/**
 * BranchTransfersTab
 * Single Responsibility: Display cross-branch transfer pipeline with receive and cancel actions.
 */
export default function BranchTransfersTab({
  transfers = [],
  onOpenTransferModal,
  onTransferStatusChange
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Cross-Branch Inventory Transfer Pipeline
        </h3>
        <button
          onClick={onOpenTransferModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
        >
          <ArrowRightLeft size={13} /> New Transfer Request
        </button>
      </div>

      {transfers.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-8">No book copy transfer requests logged.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Book Title & Barcode</th>
                <th className="px-4 py-3">Source Branch</th>
                <th className="px-4 py-3">Destination Branch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Requested At</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {transfers.map((trf) => (
                <tr key={trf.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900 dark:text-white">{trf.bookTitle}</p>
                    <span className="font-mono text-[10px] text-purple-600 font-bold">{trf.barcode}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                    {trf.fromBranchName}
                  </td>
                  <td className="px-4 py-3 font-semibold text-purple-600 dark:text-purple-400">
                    {trf.toBranchName}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        trf.status === 'requested'
                          ? 'bg-amber-50 text-amber-600'
                          : trf.status === 'received'
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {trf.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(trf.requestedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                    {trf.status === 'requested' && (
                      <>
                        <button
                          onClick={() => onTransferStatusChange(trf.id, 'received')}
                          className="text-emerald-600 font-bold hover:underline"
                        >
                          Receive
                        </button>
                        <button
                          onClick={() => onTransferStatusChange(trf.id, 'cancelled')}
                          className="text-rose-600 font-bold hover:underline"
                        >
                          Cancel
                        </button>
                      </>
                    )}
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
