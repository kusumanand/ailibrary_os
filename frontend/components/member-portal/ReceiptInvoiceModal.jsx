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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" /> Fine Settlement Invoice
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Receipt Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between font-mono">
              <span className="text-slate-500">Receipt No:</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedReceipt.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Date:</span>
              <span className="text-slate-900 dark:text-white">{new Date(selectedReceipt.createdAt).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Method:</span>
              <span className="capitalize text-slate-900 dark:text-white">{selectedReceipt.paymentMethod}</span>
            </div>
            <div className="flex justify-between font-bold text-sm pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-slate-900 dark:text-white">Amount Paid:</span>
              <span className="text-emerald-600 font-mono">₹{parseFloat(selectedReceipt.amount).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1 transition"
          >
            <Printer size={13} /> Print
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-md"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
