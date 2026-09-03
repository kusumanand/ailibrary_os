'use client';
import React from 'react';
import { DollarSign, X } from 'lucide-react';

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
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign size={18} className="text-emerald-600" /> Settle Overdue Fine
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 space-y-1">
            <p className="text-[11px] text-slate-500">Fine for item:</p>
            <p className="font-bold text-slate-900 dark:text-white">{showPayModal.title}</p>
            <p className="font-mono font-black text-sm text-rose-600">
              Balance: ₹{parseFloat(showPayModal.unpaidAmount).toFixed(2)}
            </p>
          </div>

          <div>
            <label className="block font-bold mb-1">Select Payment Method</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-semibold"
            >
              <option value="online_wallet">Library Wallet (Balance: ₹{walletBalance.toFixed(2)})</option>
              <option value="card">Instant Credit / Debit Card (Gateway)</option>
              <option value="upi">UPI / QR Instant Pay</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
          >
            Confirm & Pay ₹{parseFloat(showPayModal.unpaidAmount).toFixed(2)}
          </button>
        </div>
      </form>
    </div>
  );
}
