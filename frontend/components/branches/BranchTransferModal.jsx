import React from 'react';
import { X } from 'lucide-react';

/**
 * BranchTransferModal
 * Single Responsibility: Dialog for requesting a book copy transfer to another branch.
 */
export default function BranchTransferModal({
  isOpen,
  transferForm,
  setTransferForm,
  branchList = [],
  formError,
  isSubmitting,
  onSubmit,
  onClose
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4"
      >
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
            Request Book Copy Transfer
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        {formError && (
          <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 text-rose-600">
            {formError}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Book Copy Barcode *</label>
            <input
              type="text"
              required
              value={transferForm.copyBarcode}
              onChange={(e) => setTransferForm({ ...transferForm, copyBarcode: e.target.value })}
              placeholder="Scan or enter barcode (e.g. BAR-DEMO-2403)"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Destination Branch *</label>
            <select
              required
              value={transferForm.toBranchId}
              onChange={(e) => setTransferForm({ ...transferForm, toBranchId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            >
              <option value="">Select Destination Branch</option>
              {branchList.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Transfer Reason</label>
            <input
              type="text"
              value={transferForm.reason}
              onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
              placeholder="Branch Inventory Rebalance"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white disabled:opacity-50"
          >
            {isSubmitting ? 'Requesting...' : 'Submit Transfer'}
          </button>
        </div>
      </form>
    </div>
  );
}
