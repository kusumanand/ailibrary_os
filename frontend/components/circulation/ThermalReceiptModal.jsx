import React from 'react';
import { Receipt, Printer } from 'lucide-react';

/**
 * ThermalReceiptModal
 * Single Responsibility: Renders thermal return receipt for printing and closing.
 */
export default function ThermalReceiptModal({ selectedReceipt, onClose }) {
  if (!selectedReceipt) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="glass-card w-[360px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4 font-mono text-xs">
        <div className="text-center border-b border-dashed border-slate-300 dark:border-white/20 pb-4">
          <Receipt size={32} className="text-indigo-500 mx-auto mb-1" />
          <div className="font-extrabold text-sm text-slate-900 dark:text-white">{selectedReceipt.tenantName}</div>
          <div className="text-[10px] text-slate-400">Circulation Return Receipt</div>
        </div>

        <div className="space-y-1.5 text-slate-700 dark:text-slate-300">
          <div className="flex justify-between"><span>Receipt #:</span><strong>{selectedReceipt.receiptNo}</strong></div>
          <div className="flex justify-between"><span>Member:</span><strong>{selectedReceipt.memberName}</strong></div>
          <div className="flex justify-between"><span>Book Title:</span><strong className="truncate max-w-[160px]">{selectedReceipt.bookTitle}</strong></div>
          <div className="flex justify-between"><span>Return Date:</span><strong>{selectedReceipt.returnedAt}</strong></div>
          <div className="flex justify-between pt-1 border-t border-dashed border-slate-200 dark:border-white/10">
            <span>Fine Collected:</span>
            <strong className="text-emerald-600 dark:text-emerald-400">${selectedReceipt.finePaid.toFixed(2)}</strong>
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button className="btn btn-secondary text-xs flex-1 rounded-xl" onClick={onClose}>Close</button>
          <button className="btn btn-emerald text-xs flex-1 rounded-xl" onClick={() => window.print()}>
            <Printer size={14} /> Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
