import React from 'react';
import { FileSpreadsheet, X, Upload } from 'lucide-react';

export default function BookCsvImportModal({
  isOpen,
  onClose,
  csvError,
  csvResult,
  csvRows,
  isImporting,
  onFileChange,
  onExecuteImport
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-emerald-600" /> Bulk Import Books via CSV
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          {csvError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold">
              {csvError}
            </div>
          )}

          {csvResult ? (
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-200 text-xs">
                <p className="font-bold">Import Completed Successfully!</p>
                <p className="mt-1">Imported {csvResult.created?.length || 0} books into catalog.</p>
                {csvResult.failed?.length > 0 && (
                  <p className="text-rose-600 dark:text-rose-400 mt-1 font-semibold">{csvResult.failed.length} rows failed due to duplicate barcodes or validation errors.</p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center space-y-2">
                <Upload size={32} className="mx-auto text-slate-400" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Choose CSV File to Upload</p>
                <input
                  type="file"
                  accept=".csv"
                  onChange={onFileChange}
                  className="text-xs text-slate-500 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-50 file:text-purple-700 dark:file:bg-purple-950/60 dark:file:text-purple-300 hover:file:bg-purple-100 dark:hover:file:bg-purple-900/60 cursor-pointer"
                />
              </div>

              {csvRows.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Parsed Rows Preview ({csvRows.length} items)</p>
                  <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl text-xs p-2 bg-slate-50 dark:bg-slate-900 custom-scrollbar">
                    {csvRows.slice(0, 5).map((r, i) => (
                      <div key={i} className="py-1 border-b border-slate-200 dark:border-slate-800 text-[11px] last:border-0">
                        <span className="font-bold">{r.title}</span> — {r.isbn} ({r.copies} copies)
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          {csvResult ? (
            <div className="w-full flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 transition shadow-sm"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <a
                href="data:text/csv;charset=utf-8,isbn,title,author,publisher,publishYear,category,rack,copies%0A9780134685991,Clean Code,Robert C. Martin,Prentice Hall,2008,Computer Science,Floor 1 / Rack A-1 / Shelf 2,2"
                download="sample_books_template.csv"
                className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-semibold"
              >
                Download CSV Template
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onExecuteImport}
                  disabled={csvRows.length === 0 || isImporting}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 transition shadow-sm"
                >
                  {isImporting ? 'Importing...' : 'Confirm & Import'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
