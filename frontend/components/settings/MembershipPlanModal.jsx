import React from 'react';
import { X } from 'lucide-react';

export default function MembershipPlanModal({
  isOpen,
  onClose,
  editingPlan,
  planForm,
  setPlanForm,
  onSave
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
            {editingPlan ? 'Edit Membership Plan' : 'Create Membership Plan'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="membership-plan-form" autoComplete="off" onSubmit={onSave} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Plan Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Scholar Premium"
              value={planForm.name}
              onChange={e => setPlanForm({ ...planForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Max Books Allowed *</label>
              <input
                type="number"
                required
                min="1"
                max="100"
                value={planForm.maxBooksAllowed}
                onChange={e => setPlanForm({ ...planForm, maxBooksAllowed: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Borrow Duration (Days) *</label>
              <input
                type="number"
                required
                min="1"
                max="365"
                value={planForm.maxBorrowDays}
                onChange={e => setPlanForm({ ...planForm, maxBorrowDays: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Fine Per Day (₹) *</label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                value={planForm.finePerDay}
                onChange={e => setPlanForm({ ...planForm, finePerDay: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Monthly Fee (₹) *</label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                value={planForm.monthlyFee}
                onChange={e => setPlanForm({ ...planForm, monthlyFee: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500 font-mono"
              />
            </div>
          </div>
        </form>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 font-semibold transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="membership-plan-form"
            className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold transition shadow-md"
          >
            {editingPlan ? 'Update Plan' : 'Create Plan'}
          </button>
        </div>
      </div>
    </div>
  );
}
