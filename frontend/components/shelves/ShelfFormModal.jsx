import React from 'react';
import { Layers, Pencil, X } from 'lucide-react';

/**
 * ShelfFormModal
 * Single Responsibility: Dialog form for creating or editing library shelves.
 */
export default function ShelfFormModal({
  isOpen,
  isEdit,
  editingShelf,
  branches = [],
  formBranchId,
  setFormBranchId,
  formFloor,
  setFormFloor,
  formSection,
  setFormSection,
  formRackNumber,
  setFormRackNumber,
  formName,
  setFormName,
  formCode,
  setFormCode,
  formCapacity,
  setFormCapacity,
  formStatus,
  setFormStatus,
  formDescription,
  setFormDescription,
  formError,
  isSaving,
  onAutoCodeGenerate,
  onSubmit,
  onClose
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl my-8">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            {isEdit ? (
              <>
                <Pencil size={16} className="text-purple-600" /> Edit Shelf ({editingShelf?.code})
              </>
            ) : (
              <>
                <Layers size={18} className="text-purple-600" /> Add Library Shelf
              </>
            )}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-600 text-xs font-semibold">
            {formError}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          {!isEdit && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Branch *
                </label>
                <select
                  required
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                  value={formBranchId}
                  onChange={(e) => setFormBranchId(e.target.value)}
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Floor *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ground Floor, 2nd Floor"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                  value={formFloor}
                  onChange={(e) => setFormFloor(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Section *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Science, Fiction"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                  value={formSection}
                  onChange={(e) => setFormSection(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Rack Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. R-01, Aisle 3"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                  value={formRackNumber}
                  onChange={(e) => setFormRackNumber(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Shelf Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Shelf A1 - Algorithms"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Shelf Code *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="SH-A01"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-mono flex-1"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                />
                {!isEdit && onAutoCodeGenerate && (
                  <button
                    type="button"
                    onClick={onAutoCodeGenerate}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                  >
                    Auto
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Max Capacity (Copies) *
              </label>
              <input
                type="number"
                min="1"
                max="10000"
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                value={formCapacity}
                onChange={(e) => setFormCapacity(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value)}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                {isEdit && <option value="full">Full (Mark Full)</option>}
              </select>
            </div>
          </div>

          {!isEdit && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Description / Notes
              </label>
              <textarea
                rows="2"
                placeholder="Shelf location notes..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
              />
            </div>
          )}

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
              className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50"
            >
              {isSaving ? (isEdit ? 'Updating...' : 'Saving...') : isEdit ? 'Save Changes' : 'Save Shelf'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
