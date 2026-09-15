import React from 'react';
import { MoveRight, X } from 'lucide-react';

/**
 * ShelfMoveCopyModal
 * Single Responsibility: Dialog for reassigning a physical book copy to a new target shelf.
 */
export default function ShelfMoveCopyModal({
  isOpen,
  movingCopy,
  targetShelfId,
  setTargetShelfId,
  shelves = [],
  moveError,
  isMoving,
  onSubmit,
  onClose
}) {
  if (!isOpen || !movingCopy) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MoveRight size={16} className="text-indigo-600" /> Move Physical Copy Location
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="shelf-move-form" onSubmit={onSubmit} autoComplete="off" className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 space-y-1">
            <p className="font-bold">{movingCopy.bookTitle}</p>
            <p className="font-mono text-purple-600 dark:text-purple-400">Barcode: {movingCopy.barcode}</p>
          </div>

          {moveError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-semibold">
              {moveError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Target Destination Shelf *
            </label>
            <select
              required
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
              value={targetShelfId}
              onChange={(e) => setTargetShelfId(e.target.value)}
            >
              <option value="">Select target shelf...</option>
              {shelves
                .filter((s) => s.status === 'active' && s.availableSpace > 0)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code}) — {s.branchName} ({s.availableSpace} spaces open)
                  </option>
                ))}
            </select>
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
            form="shelf-move-form"
            disabled={isMoving}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 transition shadow-sm"
          >
            {isMoving ? 'Moving...' : 'Confirm Move'}
          </button>
        </div>
      </div>
    </div>
  );
}
