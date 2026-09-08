import React from 'react';
import { BookOpen, X } from 'lucide-react';

/**
 * BookCreateModal
 * Single Responsibility: Modal form for creating a new book catalog entry and initial physical copy inventory.
 */
export default function BookCreateModal({
  isOpen,
  onClose,
  branches = [],
  availableShelves = [],
  form,
  setForm,
  onIsbnLookup,
  isSaving,
  error,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl my-auto flex flex-col max-h-[90vh] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-[#1e293b] shrink-0">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen size={18} className="text-purple-600" /> Add New Book & Accession Copies
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="book-create-form" onSubmit={onSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs font-semibold border border-rose-200 dark:border-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                ISBN Number *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="978-0134685991"
                  className="input-field py-2 text-xs flex-1"
                  value={form.isbn}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                />
                <button
                  type="button"
                  onClick={onIsbnLookup}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 hover:bg-purple-200"
                >
                  Lookup
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Book Title *
              </label>
              <input
                type="text"
                required
                placeholder="Effective Java 3rd Edition"
                className="input-field py-2 text-xs"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Author(s) *
              </label>
              <input
                type="text"
                required
                placeholder="Joshua Bloch"
                className="input-field py-2 text-xs"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Publisher
              </label>
              <input
                type="text"
                placeholder="Addison-Wesley"
                className="input-field py-2 text-xs"
                value={form.publisher}
                onChange={(e) => setForm({ ...form, publisher: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <input
                type="text"
                placeholder="Computer Science"
                className="input-field py-2 text-xs"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Subject / Topic
              </label>
              <input
                type="text"
                placeholder="Software Engineering"
                className="input-field py-2 text-xs"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Publication Year
              </label>
              <input
                type="number"
                placeholder="2024"
                className="input-field py-2 text-xs"
                value={form.publishYear}
                onChange={(e) => setForm({ ...form, publishYear: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Number of Pages
              </label>
              <input
                type="number"
                placeholder="350"
                className="input-field py-2 text-xs"
                value={form.pages}
                onChange={(e) => setForm({ ...form, pages: e.target.value })}
              />
            </div>
          </div>

          {/* Physical Copy Location Section */}
          <div className="border-t border-slate-100 dark:border-[#1e293b] pt-3 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Initial Physical Inventory Setup
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Number of Physical Copies
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  className="input-field py-2 text-xs"
                  value={form.copyCount}
                  onChange={(e) => setForm({ ...form, copyCount: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Branch
                </label>
                <select
                  className="input-field py-2 text-xs"
                  value={form.branchId}
                  onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                >
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Shelf Location *
                </label>
                <select
                  className="input-field py-2 text-xs"
                  value={form.shelfId}
                  onChange={(e) => {
                    const shelfId = e.target.value;
                    const chosen = availableShelves.find(s => s.id === shelfId);
                    setForm({
                      ...form,
                      shelfId,
                      branchId: chosen ? chosen.branchId : form.branchId,
                      rack: chosen ? `${chosen.floor} / Rack ${chosen.rackNumber} / Shelf ${chosen.code}` : form.rack
                    });
                  }}
                >
                  <option value="">Select Shelf Location...</option>
                  {availableShelves.filter(s => s.status === 'active' && s.availableSpace > 0).map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code}) — {s.branchName} ({s.availableSpace} spaces available)
                    </option>
                  ))}
                </select>
                {availableShelves.filter(s => s.status === 'active' && s.availableSpace > 0).length === 0 && (
                  <p className="text-[10px] text-amber-600 font-semibold mt-1">No active shelves available. Add a shelf in Library Management → Shelves.</p>
                )}
              </div>
            </div>
          </div>
        </form>

        {/* Action Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-[#1e293b] shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="book-create-form"
            disabled={isSaving}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50 transition shadow-sm"
          >
            {isSaving ? 'Adding Book...' : 'Save Book & Barcodes'}
          </button>
        </div>
      </div>
    </div>
  );
}
