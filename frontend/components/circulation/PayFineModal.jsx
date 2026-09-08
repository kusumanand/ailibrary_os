import React from 'react';
import { X } from 'lucide-react';

/**
 * PayFineModal
 * Single Responsibility: Modal dialog for recording fine payment settlement.
 */
export default function PayFineModal({
  payingFineId,
  partialPayment,
  setPartialPayment,
  onClose,
  onSubmit
}) {
  if (!payingFineId) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-sm max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Record Fine Payment</h3>
          <button className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Payment Amount ($)</label>
            <input
              type="number"
              step="1.00"
              className="input-field font-mono w-full"
              value={partialPayment}
              onChange={(e) => setPartialPayment(e.target.value)}
            />
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#070d18]/60 flex justify-end gap-2 shrink-0">
          <button className="btn btn-secondary text-xs rounded-xl" onClick={onClose}>Cancel</button>
          <button className="btn btn-emerald text-xs rounded-xl" onClick={() => onSubmit(payingFineId)}>Confirm Settlement</button>
        </div>
      </div>
    </div>
  );
}
