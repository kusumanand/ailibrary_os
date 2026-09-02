import React from 'react';
import { X } from 'lucide-react';

/**
 * ErpPurchaseOrderModal
 * Single Responsibility: Modal form for drafting purchase orders with budget linking and amount validation.
 */
export default function ErpPurchaseOrderModal({
  isOpen,
  onClose,
  poForm,
  setPoForm,
  budgets = [],
  standardCategories = [],
  formatCurrency,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4"
      >
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Draft Purchase Order</h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Acquisition Items Description *</label>
            <input
              type="text"
              required
              value={poForm.items}
              onChange={(e) => setPoForm({ ...poForm, items: e.target.value })}
              placeholder="15x Computer Science Textbooks"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Select Active Budget (Fiscal Commitment)</label>
            <select
              value={poForm.budgetId}
              onChange={(e) => setPoForm({ ...poForm, budgetId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-semibold"
            >
              <option value="">General Acquisition Envelope (Unlinked)</option>
              {budgets
                .filter((b) => b.status === 'active' || b.status === 'approved')
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code}) — Available: {formatCurrency(b.availableAmount, b.currency)}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block font-bold mb-1">Budget Category</label>
            <select
              value={poForm.budgetCategory}
              onChange={(e) => setPoForm({ ...poForm, budgetCategory: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            >
              {standardCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold mb-1">Total PO Amount *</label>
            <input
              type="number"
              min="1"
              required
              value={poForm.amount}
              onChange={(e) => setPoForm({ ...poForm, amount: parseFloat(e.target.value) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono font-bold"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white">
            Approve & Send PO
          </button>
        </div>
      </form>
    </div>
  );
}
