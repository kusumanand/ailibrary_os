'use client';
import React, { useState, useEffect } from 'react';
import { X, IndianRupee, Save } from 'lucide-react';

export default function BudgetModal({
  isOpen,
  onClose,
  budget,
  onSave,
  isSaving,
  currencySymbol = '₹'
}) {
  const [fiscalYear, setFiscalYear] = useState('2026-2027');
  const [totalBudget, setTotalBudget] = useState(1000000);
  const [name, setName] = useState('');

  useEffect(() => {
    if (budget) {
      setFiscalYear(budget.fiscalYear || '2026-2027');
      setTotalBudget(parseFloat(budget.totalBudget) || 1000000);
      setName(budget.name || `Library Budget ${budget.fiscalYear || '2026-2027'}`);
    }
  }, [budget, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (totalBudget < 0) {
      alert('Budget amount cannot be negative');
      return;
    }
    onSave({
      totalBudget: parseFloat(totalBudget),
      fiscalYear,
      name: name.trim() || `Library Budget ${fiscalYear}`
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <IndianRupee size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Configure Library Budget</h3>
              <p className="text-[11px] text-slate-400">Annual procurement financial allocation</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Budget Name / Title
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Annual Library Procurement Budget 2026–27"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Fiscal Year
              </label>
              <select
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="2026-2027">2026–2027</option>
                <option value="2025-2026">2025–2026</option>
                <option value="2027-2028">2027–2028</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Total Budget ({currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                step="10000"
                required
                value={totalBudget}
                onChange={(e) => setTotalBudget(parseFloat(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-mono font-bold text-slate-900 dark:text-white outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#0b1329] p-3 rounded-xl border border-slate-200 dark:border-slate-800">
            <strong>Formula:</strong> Remaining Budget = Total Budget − (Committed Purchase Orders + Completed Payments).
          </p>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
            >
              <Save size={14} /> {isSaving ? 'Updating...' : 'Update Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
