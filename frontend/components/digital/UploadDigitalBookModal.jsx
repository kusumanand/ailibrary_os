'use client';
import React from 'react';
import { X } from 'lucide-react';

const FILE_FORMATS = [
  { value: 'pdf', label: 'PDF Document' },
  { value: 'epub', label: 'EPUB E-Book' },
  { value: 'audio', label: 'Audio Publication' },
  { value: 'video', label: 'Video Resource' }
];

/**
 * UploadDigitalBookModal Component
 * Single Responsibility: Modal form for uploading/creating digital publications and configuring DRM seats.
 */
export default function UploadDigitalBookModal({
  isOpen,
  onClose,
  formData,
  setFormData,
  formError,
  isSubmitting,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Add Digital Publication</h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        {formError && (
          <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 text-rose-600">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="col-span-2">
            <label className="block font-bold mb-1">Publication Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Atomic Habits DRM Edition"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Author *</label>
            <input
              type="text"
              required
              value={formData.author}
              onChange={(e) => setFormData({ ...formData, author: e.target.value })}
              placeholder="James Clear"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Format</label>
            <select
              value={formData.fileFormat}
              onChange={(e) => setFormData({ ...formData, fileFormat: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            >
              {FILE_FORMATS.map(f => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Max Concurrent Seats</label>
            <input
              type="number"
              min="1"
              value={formData.maxSeats}
              onChange={(e) => setFormData({ ...formData, maxSeats: parseInt(e.target.value, 10) })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Lease Hours</label>
            <input
              type="number"
              min="1"
              value={formData.leaseHours}
              onChange={(e) => setFormData({ ...formData, leaseHours: parseInt(e.target.value, 10) })}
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
            {isSubmitting ? 'Processing...' : 'Create Digital Asset'}
          </button>
        </div>
      </form>
    </div>
  );
}
