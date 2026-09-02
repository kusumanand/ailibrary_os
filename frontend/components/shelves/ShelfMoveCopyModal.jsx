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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MoveRight size={16} className="text-indigo-600" /> Move Physical Copy Location
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={16} />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 space-y-1">
          <p className="font-bold">{movingCopy.bookTitle}</p>
          <p className="font-mono text-purple-600">Barcode: {movingCopy.barcode}</p>
        </div>

        {moveError && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold">
            {moveError}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Target Destination Shelf *
            </label>
            <select
              required
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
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

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1e293b]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isMoving}
              className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
            >
              {isMoving ? 'Moving...' : 'Confirm Move'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
