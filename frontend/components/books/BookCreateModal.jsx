import React, { useState } from 'react';
import { BookOpen, X, Sparkles, CheckCircle2, Info, AlertCircle, Loader2, Globe, ArrowDownRight, ChevronDown, ChevronUp } from 'lucide-react';

/**
 * BookCreateModal
 * Single Responsibility: Modal form for creating a new book catalog entry and initial physical copy inventory.
 * Rules:
 *  - Opens 100% blank by default (no mock or leaked data).
 *  - Lookup queries external bibliographic registry ONLY.
 *  - Form is populated ONLY when user explicitly clicks "Apply Details to Form".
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
  isLookupLoading = false,
  lookupFeedback = null,
  lookupResult = null,
  onApplyLookup,
  onDismissLookup,
  error,
  onSubmit
}) {
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false);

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
        <form id="book-create-form" onSubmit={onSubmit} autoComplete="off" className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs font-semibold border border-rose-200 dark:border-rose-800 flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {lookupFeedback && (
            <div className={`p-3 rounded-xl text-xs font-semibold border flex items-center justify-between gap-2 transition-all ${
              lookupFeedback.type === 'success' 
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : lookupFeedback.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                : 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800'
            }`}>
              <div className="flex items-center gap-2">
                {lookupFeedback.type === 'success' && <CheckCircle2 size={15} className="shrink-0" />}
                {lookupFeedback.type === 'error' && <AlertCircle size={15} className="shrink-0" />}
                {lookupFeedback.type === 'info' && <Info size={15} className="shrink-0" />}
                <span>{lookupFeedback.message}</span>
              </div>
              {onDismissLookup && (
                <button type="button" onClick={onDismissLookup} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs">
                  <X size={14} />
                </button>
              )}
            </div>
          )}

          {/* External Lookup Result Preview Card */}
          {lookupResult && (
            <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30 border border-purple-200 dark:border-purple-800/60 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200">
                  <Globe size={12} /> External Metadata Found ({lookupResult.source})
                </span>
                {onDismissLookup && (
                  <button type="button" onClick={onDismissLookup} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5">
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="text-xs space-y-1">
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {lookupResult.title}
                </p>
                {lookupResult.subtitle && (
                  <p className="text-slate-600 dark:text-slate-300 italic text-xs">
                    {lookupResult.subtitle}
                  </p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-slate-600 dark:text-slate-300 text-[11px]">
                  <div><span className="font-semibold text-slate-800 dark:text-slate-200">Author:</span> {lookupResult.author || '—'}</div>
                  <div><span className="font-semibold text-slate-800 dark:text-slate-200">Publisher:</span> {lookupResult.publisher || '—'}</div>
                  <div><span className="font-semibold text-slate-800 dark:text-slate-200">Year:</span> {lookupResult.publishYear || '—'}</div>
                  <div><span className="font-semibold text-slate-800 dark:text-slate-200">Category:</span> {lookupResult.category || '—'}</div>
                  <div><span className="font-semibold text-slate-800 dark:text-slate-200">Pages:</span> {lookupResult.pages || '—'}</div>
                  <div><span className="font-semibold text-slate-800 dark:text-slate-200">Language:</span> {lookupResult.language || 'English'}</div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-purple-200/60 dark:border-purple-800/40">
                {onDismissLookup && (
                  <button
                    type="button"
                    onClick={onDismissLookup}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800"
                  >
                    Discard
                  </button>
                )}
                {onApplyLookup && (
                  <button
                    type="button"
                    onClick={() => onApplyLookup(lookupResult)}
                    className="px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-sm transition"
                  >
                    <CheckCircle2 size={14} /> Apply Details to Form
                  </button>
                )}
              </div>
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
                  placeholder=""
                  className="input-field py-2 text-xs flex-1"
                  value={form.isbn || ''}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onIsbnLookup();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={onIsbnLookup}
                  disabled={isLookupLoading || !form.isbn?.trim()}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-900/60 disabled:opacity-50 transition flex items-center gap-1.5"
                >
                  {isLookupLoading ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Looking up...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={13} />
                      <span>Lookup</span>
                    </>
                  )}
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
                placeholder=""
                className="input-field py-2 text-xs"
                value={form.title || ''}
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
                placeholder=""
                className="input-field py-2 text-xs"
                value={form.author || ''}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Publisher
              </label>
              <input
                type="text"
                placeholder=""
                className="input-field py-2 text-xs"
                value={form.publisher || ''}
                onChange={(e) => setForm({ ...form, publisher: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <input
                type="text"
                placeholder=""
                className="input-field py-2 text-xs"
                value={form.category || ''}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Subject / Topic
              </label>
              <input
                type="text"
                placeholder=""
                className="input-field py-2 text-xs"
                value={form.subject || ''}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Publication Year
              </label>
              <input
                type="number"
                placeholder=""
                className="input-field py-2 text-xs"
                value={form.publishYear || ''}
                onChange={(e) => setForm({ ...form, publishYear: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Number of Pages
              </label>
              <input
                type="number"
                placeholder=""
                className="input-field py-2 text-xs"
                value={form.pages || ''}
                onChange={(e) => setForm({ ...form, pages: e.target.value })}
              />
            </div>
          </div>

          {/* Collapsible Additional Metadata */}
          <div className="border-t border-slate-100 dark:border-[#1e293b] pt-3">
            <button
              type="button"
              onClick={() => setShowAdditionalDetails(!showAdditionalDetails)}
              className="flex items-center justify-between w-full text-xs font-bold text-slate-700 dark:text-slate-300 py-1 hover:text-purple-600 transition"
            >
              <span>Additional Metadata (Subtitle, Edition, Language, Price, Description)</span>
              {showAdditionalDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showAdditionalDetails && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    placeholder=""
                    className="input-field py-2 text-xs"
                    value={form.subtitle || ''}
                    onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Edition
                  </label>
                  <input
                    type="text"
                    placeholder=""
                    className="input-field py-2 text-xs"
                    value={form.edition || ''}
                    onChange={(e) => setForm({ ...form, edition: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Language
                  </label>
                  <input
                    type="text"
                    placeholder=""
                    className="input-field py-2 text-xs"
                    value={form.language || ''}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder=""
                    className="input-field py-2 text-xs"
                    value={form.price || ''}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Description / Synopsis
                  </label>
                  <textarea
                    rows={3}
                    placeholder=""
                    className="input-field py-2 text-xs w-full"
                    value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
            )}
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
                  value={form.copyCount || 1}
                  onChange={(e) => setForm({ ...form, copyCount: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Branch
                </label>
                <select
                  className="input-field py-2 text-xs"
                  value={form.branchId || ''}
                  onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                >
                  <option value="">Select Branch...</option>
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
                  value={form.shelfId || ''}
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
