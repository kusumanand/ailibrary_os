import React, { useState } from 'react';
import { Receipt, Printer, Download, Loader2, CheckCircle2 } from 'lucide-react';
import { generateAndDownloadReceiptPdf } from '../../lib/pdfReceipt';

/**
 * ThermalReceiptModal
 * Single Responsibility: Renders thermal issue/return receipt with direct PDF download and printing.
 */
export default function ThermalReceiptModal({ selectedReceipt, onClose }) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  if (!selectedReceipt) return null;

  const isIssue = (selectedReceipt.type || '').toUpperCase() === 'ISSUE';
  const fineAmount = parseFloat(selectedReceipt.finePaid || selectedReceipt.fineAmount || 0);

  const handleDownloadPdf = async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    setDownloadSuccess(false);
    try {
      generateAndDownloadReceiptPdf(selectedReceipt);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to download receipt PDF:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-sm max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden font-mono text-xs">
        {/* Scrollable Receipt Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4">
          <div className="text-center border-b border-dashed border-slate-300 dark:border-white/20 pb-4">
            <Receipt size={32} className="text-indigo-500 mx-auto mb-1" />
            <div className="font-extrabold text-sm text-slate-900 dark:text-white">{selectedReceipt.tenantName || 'LIBRARICORE'}</div>
            <div className="text-[10px] text-slate-400">
              {isIssue ? 'Circulation Issue Receipt' : 'Circulation Return Receipt'}
            </div>
          </div>

          <div className="space-y-1.5 text-slate-700 dark:text-slate-300">
            <div className="flex justify-between"><span>Receipt #:</span><strong>{selectedReceipt.receiptNo}</strong></div>
            <div className="flex justify-between"><span>Member:</span><strong>{selectedReceipt.memberName}</strong></div>
            <div className="flex justify-between"><span>Book Title:</span><strong className="truncate max-w-[160px]">{selectedReceipt.bookTitle}</strong></div>
            {selectedReceipt.barcode && (
              <div className="flex justify-between"><span>Barcode:</span><strong>{selectedReceipt.barcode}</strong></div>
            )}
            {selectedReceipt.rfidTag && (
              <div className="flex justify-between text-cyan-600 dark:text-cyan-400"><span>RFID Tag:</span><strong>{selectedReceipt.rfidTag}</strong></div>
            )}
            <div className="flex justify-between">
              <span>{isIssue ? 'Issue Date:' : 'Return Date:'}</span>
              <strong>{selectedReceipt.transactionDate || selectedReceipt.returnedAt || selectedReceipt.issuedAt || new Date().toLocaleDateString()}</strong>
            </div>
            {isIssue && selectedReceipt.dueDate && (
              <div className="flex justify-between pt-1 border-t border-dashed border-slate-200 dark:border-white/10">
                <span>Due Date:</span>
                <strong className="text-indigo-600 dark:text-indigo-400">{selectedReceipt.dueDate}</strong>
              </div>
            )}
            {!isIssue && (
              <div className="flex justify-between pt-1 border-t border-dashed border-slate-200 dark:border-white/10">
                <span>Fine Collected:</span>
                <strong className="text-emerald-600 dark:text-emerald-400">₹{fineAmount.toFixed(2)}</strong>
              </div>
            )}
          </div>

          {downloadSuccess && (
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] text-center font-bold flex items-center justify-center gap-1.5 animate-in fade-in">
              <CheckCircle2 size={13} /> PDF Downloaded Successfully
            </div>
          )}
        </div>

        {/* Fixed Footer */}
        <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#070d18]/60 flex flex-col gap-2 shrink-0">
          <div className="flex gap-2">
            <button
              className="btn btn-primary text-xs flex-1 rounded-xl flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 size={13} className="animate-spin" /> Generating PDF...
                </>
              ) : (
                <>
                  <Download size={13} /> Download Receipt PDF
                </>
              )}
            </button>
            <button className="btn btn-emerald text-xs rounded-xl px-3 flex items-center justify-center gap-1" onClick={() => window.print()}>
              <Printer size={13} /> Print
            </button>
          </div>
          <button className="btn btn-secondary text-xs w-full rounded-xl py-1.5" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
