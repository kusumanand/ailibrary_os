import React from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * KioskRenewView
 * Single Responsibility: Display active borrowed books with 1-click renewal buttons and due dates.
 */
export default function KioskRenewView({ memberLoans = [], onConfirmRenew }) {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <div className="bg-[#111827] border border-white/10 p-6 rounded-3xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
          <RefreshCw size={18} /> Currently Borrowed Books ({memberLoans.length})
        </h3>

        {memberLoans.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-white/10 rounded-2xl text-xs text-slate-500">
            You currently have no active borrowed books.
          </div>
        ) : (
          <div className="space-y-3">
            {memberLoans.map((loan) => (
              <div
                key={loan.id}
                className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/10 flex items-center justify-between"
              >
                <div>
                  <h4 className="font-bold text-sm text-white">{loan.bookTitle}</h4>
                  <p className="text-xs text-slate-400">{loan.bookAuthor} • Barcode: {loan.barcode}</p>
                  <p className="text-[11px] text-indigo-300 font-medium mt-1">
                    Issue Date: {loan.issueDate} • Due Date: <strong className="text-amber-400">{loan.dueDate}</strong>
                  </p>
                </div>
                <button
                  onClick={() => onConfirmRenew(loan.barcode)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30"
                >
                  1-Click Renew
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
