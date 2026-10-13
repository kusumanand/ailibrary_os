'use client';
import React, { useState } from 'react';
import { IndianRupee, X, AlertCircle, ShieldAlert, Receipt } from 'lucide-react';

export default function AssessFineModal({
  record,
  onClose,
  onSubmit,
  isProcessing = false
}) {
  const [fineAmount, setFineAmount] = useState('25.00');
  const [fineType, setFineType] = useState('penalty'); // 'penalty' | 'overdue' | 'damaged' | 'custom' | 'handling'
  const [reason, setReason] = useState('Late return penalty');
  const [customReason, setCustomReason] = useState('');
  const [remarks, setRemarks] = useState('');

  if (!record) return null;

  const currentOutstanding = Math.max(
    0,
    (parseFloat(record.fine_amount || record.accruedFine || 0) -
     parseFloat(record.fine_paid || 0) -
     parseFloat(record.waived_amount || 0))
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const effectiveReason = reason === 'custom' ? customReason : reason;

    onSubmit?.({
      circulationId: record.id,
      fineAmount: parseFloat(fineAmount) || 0,
      fineType,
      reason: effectiveReason,
      remarks: remarks.trim()
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="glass-card w-full max-w-lg p-6 bg-white dark:bg-[#0d1526] border border-purple-500/30 rounded-2xl shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
              <IndianRupee size={20} />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Assess / Mark Fine
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Apply a fine or penalty charge to member borrower account
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Loan Details Banner */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Book Title:</span>
            <strong className="font-bold text-slate-900 dark:text-white text-right max-w-[240px] truncate">
              {record.bookTitle || record.title || 'Unknown Title'}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Borrower:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {record.memberName || 'Library Patron'}
            </span>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-slate-200/50 dark:border-white/5">
            <span className="text-slate-500">Current Outstanding:</span>
            <span className="font-extrabold text-amber-600 dark:text-amber-400">
              ₹{currentOutstanding.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Fine Reason Type */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Fine Category
            </label>
            <select
              value={fineType}
              onChange={(e) => {
                setFineType(e.target.value);
                if (e.target.value === 'overdue') setReason('Late return penalty');
                else if (e.target.value === 'damaged') setReason('Physical damage fee');
                else if (e.target.value === 'handling') setReason('Administrative processing fee');
                else if (e.target.value === 'penalty') setReason('Library policy violation');
              }}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium outline-none focus:border-purple-500 transition"
            >
              <option value="penalty">⚖️ Policy Violation / Disciplinary Fine</option>
              <option value="overdue">⏰ Late Return Overdue Charge</option>
              <option value="damaged">📄 Physical Damage Assessment Fee</option>
              <option value="handling">📋 Processing / Admin Fee</option>
              <option value="custom">✍️ Custom Administrative Fine</option>
            </select>
          </div>

          {/* Reason input */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Assessment Reason / Description
            </label>
            {fineType === 'custom' ? (
              <input
                type="text"
                required
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Specify custom fine justification..."
                className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-purple-500 transition"
              />
            ) : (
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-purple-500 transition"
              />
            )}
          </div>

          {/* Fine Amount (₹) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Fine Amount to Assess (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="10000"
                required
                value={fineAmount}
                onChange={(e) => setFineAmount(e.target.value)}
                className="w-full text-xs pl-7 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-black text-sm outline-none focus:border-purple-500 transition"
                placeholder="0.00"
              />
            </div>
            {parseFloat(fineAmount) > 0 && (
              <p className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">
                New Total Fine Balance will become: <strong>₹{(currentOutstanding + (parseFloat(fineAmount) || 0)).toFixed(2)}</strong>
              </p>
            )}
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Audit Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Assessed as per library policy 4.2 for overdue beyond grace period..."
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-purple-500 transition resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="btn btn-secondary text-xs px-4 py-2 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="btn btn-primary bg-purple-600 hover:bg-purple-700 border-purple-600 text-white text-xs px-4 py-2 rounded-xl font-bold flex items-center gap-1.5"
            >
              <IndianRupee size={14} />
              <span>{isProcessing ? 'Applying Fine...' : 'Assess Fine (₹)'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
