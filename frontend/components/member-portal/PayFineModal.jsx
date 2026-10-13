'use client';
import React from 'react';
import { IndianRupee, X } from 'lucide-react';

/**
 * PayFineModal Component
 * Single Responsibility: Modal form for selecting payment method and confirming fine settlement.
 */
export default function PayFineModal({
  showPayModal,
  onClose,
  payMethod,
  setPayMethod,
  walletBalance = 0,
  onSubmit
}) {
  if (!showPayModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <IndianRupee size={18} className="text-emerald-600" /> Settle Overdue Fine
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="member-pay-fine-form" onSubmit={onSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 space-y-1">
            <p className="text-[11px] text-slate-500">Fine for item:</p>
            <p className="font-bold text-slate-900 dark:text-white">{showPayModal.title}</p>
            <p className="font-mono font-black text-sm text-rose-600">
              Balance: ₹{parseFloat(showPayModal.unpaidAmount).toFixed(2)}
            </p>
          </div>

          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Select Payment Method</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold"
            >
              <option value="online_wallet">Library Wallet (Balance: ₹{walletBalance.toFixed(2)})</option>
              <option value="card">Instant Credit / Debit Card (Gateway)</option>
              <option value="upi">UPI / QR Instant Pay</option>
            </select>
          </div>
        </form>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="member-pay-fine-form"
            className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-md"
          >
            Confirm & Pay ₹{parseFloat(showPayModal.unpaidAmount).toFixed(2)}
          </button>
        </div>
      </div>
    </div>
  );
}
