import React from 'react';
import { X } from 'lucide-react';

/**
 * ErpPublisherModal
 * Single Responsibility: Modal form for adding new publishers or suppliers.
 */
export default function ErpPublisherModal({
  isOpen,
  onClose,
  pubForm,
  setPubForm,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4"
      >
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Add Publisher / Supplier</h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Publisher Name *</label>
            <input
              type="text"
              required
              value={pubForm.name}
              onChange={(e) => setPubForm({ ...pubForm, name: e.target.value })}
              placeholder="Pearson Education"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Contact Email</label>
            <input
              type="email"
              value={pubForm.email}
              onChange={(e) => setPubForm({ ...pubForm, email: e.target.value })}
              placeholder="orders@pearson.com"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100">
            Cancel
          </button>
          <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white">
            Save Publisher
          </button>
        </div>
      </form>
    </div>
  );
}
