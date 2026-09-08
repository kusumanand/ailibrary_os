import React from 'react';
import { Printer, X, Barcode } from 'lucide-react';

export default function BarcodeSheetModal({
  isOpen,
  onClose,
  printCopies,
  onPrint
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Printer size={18} className="text-purple-600" /> Printable Barcode Label Stickers
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Printable Sticker Area */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 custom-scrollbar min-h-0">
          <div id="printable-barcode-sheet" className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
            {printCopies.map((lbl, idx) => (
              <div key={idx} className="p-3 bg-white border-2 border-dashed border-slate-300 rounded-xl text-slate-900 space-y-1">
                <div className="flex justify-between items-center text-[9px] font-bold uppercase text-slate-500 border-b pb-1">
                  <span>{lbl.libraryName}</span>
                  <span>{lbl.copyNumber}</span>
                </div>
                <p className="text-xs font-bold truncate">{lbl.bookTitle}</p>
                
                <div className="py-2 flex flex-col items-center">
                  <div className="h-8 w-full bg-slate-900 rounded flex items-center justify-center gap-1 text-white">
                    <Barcode size={24} />
                  </div>
                  <span className="font-mono text-xs font-extrabold text-slate-900 mt-1">{lbl.barcode}</span>
                </div>

                <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                  <span>ISBN: {lbl.isbn}</span>
                  <span>Branch: {lbl.branchName}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 flex items-center gap-1.5 transition shadow-sm"
          >
            <Printer size={15} /> Print Label Sheet
          </button>
        </div>
      </div>
    </div>
  );
}
