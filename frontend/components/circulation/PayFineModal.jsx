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
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="glass-card w-[360px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Record Fine Payment</h3>
          <button className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Payment Amount ($)</label>
          <input
            type="number"
            step="1.00"
            className="input-field font-mono"
            value={partialPayment}
            onChange={(e) => setPartialPayment(e.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button className="btn btn-secondary text-xs rounded-xl" onClick={onClose}>Cancel</button>
          <button className="btn btn-emerald text-xs rounded-xl" onClick={() => onSubmit(payingFineId)}>Confirm Settlement</button>
        </div>
      </div>
    </div>
  );
}
