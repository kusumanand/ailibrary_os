'use client';
import React from 'react';
import { X } from 'lucide-react';

/**
 * AddLicenseModal Component
 * Single Responsibility: Modal form for allocating seats and licensing digital assets.
 */
export default function AddLicenseModal({
  isOpen,
  onClose,
  digitalList,
  licenseForm,
  setLicenseForm,
  formError,
  isSubmitting,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Allocate Digital Seats License</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="add-license-form" onSubmit={onSubmit} autoComplete="off" className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4">
          {formError && (
            <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 text-rose-600">
              {formError}
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Digital Publication *</label>
              <select
                required
                value={licenseForm.digitalBookId}
                onChange={(e) => setLicenseForm({ ...licenseForm, digitalBookId: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
              >
                <option value="">Select digital publication...</option>
                {digitalList.map(b => (
                  <option key={b.id} value={b.id}>{b.title} ({b.author})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Total Seats Allocated *</label>
              <input
                type="number"
                min="1"
                required
                value={licenseForm.totalSeats}
                onChange={(e) => setLicenseForm({ ...licenseForm, totalSeats: parseInt(e.target.value, 10) })}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </form>

        {/* Fixed Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-license-form"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 transition shadow-md"
          >
            {isSubmitting ? 'Allocating...' : 'Allocate Seats'}
          </button>
        </div>
      </div>
    </div>
  );
}
