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
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Allocate Digital Seats License</h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        {formError && (
          <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 text-rose-600">
            {formError}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Digital Publication *</label>
            <select
              required
              value={licenseForm.digitalBookId}
              onChange={(e) => setLicenseForm({ ...licenseForm, digitalBookId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            >
              <option value="">Select digital publication...</option>
              {digitalList.map(b => (
                <option key={b.id} value={b.id}>{b.title} ({b.author})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Total Seats Allocated *</label>
            <input
              type="number"
              min="1"
              required
              value={licenseForm.totalSeats}
              onChange={(e) => setLicenseForm({ ...licenseForm, totalSeats: parseInt(e.target.value, 10) })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white disabled:opacity-50"
          >
            {isSubmitting ? 'Allocating...' : 'Allocate Seats'}
          </button>
        </div>
      </form>
    </div>
  );
}
