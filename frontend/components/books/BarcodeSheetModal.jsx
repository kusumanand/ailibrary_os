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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Printer size={18} className="text-purple-600" /> Printable Barcode Label Stickers
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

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

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-[#1e293b]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 flex items-center gap-1.5"
          >
            <Printer size={15} /> Print Label Sheet
          </button>
        </div>
      </div>
    </div>
  );
}
