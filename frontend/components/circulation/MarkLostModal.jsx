'use client';
import React, { useState } from 'react';
import { X, AlertOctagon } from 'lucide-react';

/**
 * MarkLostModal
 * Single Responsibility: Allows staff to declare an active loan as LOST and bill replacement charges.
 */
export default function MarkLostModal({
  record,
  onClose,
  onSubmit,
  isProcessing = false
}) {
  const [replacementCharge, setReplacementCharge] = useState('100.00');
  const [remarks, setRemarks] = useState('');

  if (!record) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      circulationId: record.id,
      replacementCharge: parseFloat(replacementCharge || 0),
      remarks: remarks || undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <AlertOctagon size={20} />
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Mark Book as Lost</h3>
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
              <span className="text-slate-500">Title:</span>
              <span className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">{record.bookTitle}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Barcode:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{record.barcode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Member:</span>
              <span className="font-medium text-slate-900 dark:text-white">{record.memberName}</span>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Replacement Charge / Fine Amount (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={replacementCharge}
              onChange={(e) => setReplacementCharge(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-white font-bold"
              required
            />
            <p className="text-[10px] text-slate-500">This amount will be added to the member&apos;s outstanding balance.</p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Incident Remarks / Reason
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Member reported lost during transit..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 text-slate-900 dark:text-white"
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
              className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500 transition"
            >
              {isProcessing ? 'Processing...' : 'Confirm Mark as Lost'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
