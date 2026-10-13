'use client';
import React, { useState } from 'react';
import { X, Gift } from 'lucide-react';

/**
 * WaiveFineModal
 * Allows staff with fine management permissions to waive or discount fine balances.
 */
export default function WaiveFineModal({
  record,
  onClose,
  onSubmit,
  isProcessing = false
}) {
  const outstanding = Math.max(0, (parseFloat(record?.accruedFine || record?.fineAmount || 0) - parseFloat(record?.finePaid || 0)));
  const [waiveAmount, setWaiveAmount] = useState(outstanding.toFixed(2));
  const [remarks, setRemarks] = useState('');

  if (!record) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      circulationId: record.id,
      amount: parseFloat(waiveAmount || 0),
      remarks: remarks || undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <Gift size={20} />
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Waive Fine Balance</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Member:</span>
              <span className="font-bold text-slate-900 dark:text-white">{record.memberName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Book:</span>
              <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[200px]">{record.bookTitle}</span>
            </div>
            <div className="flex justify-between text-rose-500 font-bold">
              <span>Outstanding Fine:</span>
              <span>₹{outstanding.toFixed(2)}</span>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Amount to Waive (₹)
            </label>
            <input
              type="number"
              min="0.01"
              max={outstanding.toFixed(2)}
              step="0.01"
              value={waiveAmount}
              onChange={(e) => setWaiveAmount(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-white font-bold"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Reason / Authorization Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Approved medical leave waiver by Chief Librarian..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-white"
              required
            />
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition"
            >
              {isProcessing ? 'Processing...' : 'Confirm Waiver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
