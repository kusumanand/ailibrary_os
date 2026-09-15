import React from 'react';
import { Plus, X } from 'lucide-react';

/**
 * BookAddCopyModal
 * Single Responsibility: Modal form for adding physical copies to an existing book title.
 */
export default function BookAddCopyModal({
  isOpen,
  onClose,
  books = [],
  branches = [],
  availableShelves = [],
  bookId,
  setBookId,
  branchId,
  setBranchId,
  shelfId,
  setShelfId,
  setRack,
  count,
  setCount,
  customBarcode,
  setCustomBarcode,
  isSaving,
  error,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden relative z-10">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus size={18} className="text-indigo-600" /> Add Physical Copies
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="add-copy-form" onSubmit={onSubmit} autoComplete="off" className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Book Title *
            </label>
            <select
              required
              className="input-field py-2 text-xs"
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
            >
              <option value="">Select book...</option>
              {books.map(b => (
                <option key={b.id} value={b.id}>{b.title} ({b.isbn})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Branch
              </label>
              <select
                className="input-field py-2 text-xs"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Number of Copies
              </label>
              <input
                type="number"
                min="1"
                max="50"
                className="input-field py-2 text-xs"
                value={count}
                onChange={(e) => setCount(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Target Shelf Location *
            </label>
            <select
              className="input-field py-2 text-xs"
              value={shelfId}
              onChange={(e) => {
                setShelfId(e.target.value);
                const chosen = availableShelves.find(s => s.id === e.target.value);
                if (chosen) {
                  setBranchId(chosen.branchId);
                  setRack(`${chosen.floor} / Rack ${chosen.rackNumber} / Shelf ${chosen.code}`);
                }
              }}
            >
              <option value="">Select Shelf Location...</option>
              {availableShelves.filter(s => s.status === 'active' && s.availableSpace > 0).map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code}) — {s.branchName} ({s.availableSpace} spaces available)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Optional Custom Barcode (Leave empty for auto)
            </label>
            <input
              type="text"
              placeholder=""
              className="input-field py-2 text-xs font-mono"
              value={customBarcode}
              onChange={(e) => setCustomBarcode(e.target.value)}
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
            form="add-copy-form"
            disabled={isSaving}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition shadow-sm disabled:opacity-50"
          >
            {isSaving ? 'Adding Copy...' : 'Generate & Add Copies'}
          </button>
        </div>
      </div>
    </div>
  );
}
