'use client';
import React from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';

/**
 * ReceiptInvoiceModal Component
 * Single Responsibility: Modal rendering paid invoice receipt details with print support.
 */
export default function ReceiptInvoiceModal({
  selectedReceipt,
  onClose
}) {
  if (!selectedReceipt) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" /> Fine Settlement Invoice
          </h3>
          <button onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
          <div className="flex justify-between font-mono">
            <span className="text-slate-500">Receipt No:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedReceipt.receiptNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Date:</span>
            <span>{new Date(selectedReceipt.createdAt).toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Method:</span>
            <span className="capitalize">{selectedReceipt.paymentMethod}</span>
          </div>
          <div className="flex justify-between font-bold text-sm pt-2 border-t border-slate-100 dark:border-slate-850">
            <span>Amount Paid:</span>
            <span className="text-emerald-600 font-mono">₹{parseFloat(selectedReceipt.amount).toFixed(2)}</span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1"
          >
            <Printer size={13} /> Print
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
