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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Plus size={18} className="text-indigo-600" /> Add Physical Copies
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Select Book Title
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

          <div className="grid grid-cols-2 gap-3">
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
              placeholder="BAR-DEMO-991201"
              className="input-field py-2 text-xs font-mono"
              value={customBarcode}
              onChange={(e) => setCustomBarcode(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-[#1e293b]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
            >
              {isSaving ? 'Adding Copy...' : 'Generate & Add Copies'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
