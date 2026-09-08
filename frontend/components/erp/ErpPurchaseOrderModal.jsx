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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Draft Purchase Order</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="erp-po-form" onSubmit={onSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Acquisition Items Description *</label>
            <input
              type="text"
              required
              value={poForm.items}
              onChange={(e) => setPoForm({ ...poForm, items: e.target.value })}
              placeholder="15x Computer Science Textbooks"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Select Active Budget (Fiscal Commitment)</label>
            <select
              value={poForm.budgetId}
              onChange={(e) => setPoForm({ ...poForm, budgetId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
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
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Category</label>
            <select
              value={poForm.budgetCategory}
              onChange={(e) => setPoForm({ ...poForm, budgetCategory: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              {standardCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Total PO Amount *</label>
            <input
              type="number"
              min="1"
              required
              value={poForm.amount}
              onChange={(e) => setPoForm({ ...poForm, amount: parseFloat(e.target.value) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </form>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="erp-po-form"
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-sm"
          >
            Approve & Send PO
          </button>
        </div>
      </div>
    </div>
  );
}
