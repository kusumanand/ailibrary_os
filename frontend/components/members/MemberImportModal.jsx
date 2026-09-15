import React from 'react';
import { X } from 'lucide-react';

/**
 * MemberImportModal
 * Single Responsibility: Renders CSV bulk member import modal.
 */
export default function MemberImportModal({
  isOpen,
  csvText,
  setCsvText,
  importSummary,
  isSubmitting,
  onClose,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Modal Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">CSV Bulk Member Import</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="import-form" onSubmit={onSubmit} autoComplete="off" className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          <p className="text-xs text-slate-500">Paste CSV rows in the format: <code>Full Name, Email, Phone, Plan ID</code></p>

          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={"Rahul Sharma, rahul@demo.com, 9876543210\nAnita Roy, anita@demo.com, 9876543211"}
            className="w-full p-3 rounded-xl text-xs font-mono border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            rows={6}
          />

          {importSummary && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800">
              Imported: {importSummary.importedCount} | Failed: {importSummary.failedCount}
            </div>
          )}
        </form>

        {/* Action Footer */}
        <div className="flex justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Close
          </button>
          <button
            type="submit"
            form="import-form"
            disabled={isSubmitting || !csvText.trim()}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50 transition shadow-sm"
          >
            {isSubmitting ? 'Importing...' : 'Execute Import'}
          </button>
        </div>
      </div>
    </div>
  );
}
