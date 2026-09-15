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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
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
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="shelf-form" onSubmit={onSubmit} autoComplete="off" className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-semibold">
              {formError}
            </div>
          )}

          {!isEdit && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Branch *
                </label>
                <select
                  required
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formRackNumber}
                  onChange={(e) => setFormRackNumber(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Shelf Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Shelf A1 - Algorithms"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs font-mono flex-1 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                />
                {!isEdit && onAutoCodeGenerate && (
                  <button
                    type="button"
                    onClick={onAutoCodeGenerate}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 hover:bg-purple-200 transition"
                  >
                    Auto
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Max Capacity (Copies) *
              </label>
              <input
                type="number"
                min="1"
                max="10000"
                required
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                value={formCapacity}
                onChange={(e) => setFormCapacity(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
              />
            </div>
          )}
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
            form="shelf-form"
            disabled={isSaving}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 transition shadow-sm"
          >
            {isSaving ? (isEdit ? 'Updating...' : 'Saving...') : isEdit ? 'Save Changes' : 'Save Shelf'}
          </button>
        </div>
      </div>
    </div>
  );
}
