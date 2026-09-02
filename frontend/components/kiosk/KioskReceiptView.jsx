import React from 'react';
import { CheckCircle2, Printer } from 'lucide-react';

/**
 * KioskReceiptView
 * Single Responsibility: Digital & printable thermal receipt displaying transaction details, barcodes, and fines.
 */
export default function KioskReceiptView({ receiptData, printRef, onPrint, onDone }) {
  if (!receiptData) return null;

  return (
    <div className="max-w-md mx-auto w-full bg-[#111827] border border-purple-500/40 p-8 rounded-3xl shadow-2xl space-y-6 text-center">
      <div className="w-16 h-16 bg-emerald-600/20 border border-emerald-500/40 rounded-2xl flex items-center justify-center text-emerald-400 mx-auto">
        <CheckCircle2 size={36} />
      </div>

      <div className="space-y-1">
        <h3 className="text-xl font-extrabold text-white uppercase tracking-wide">Transaction Successful</h3>
        <p className="text-xs text-purple-300 font-mono">TXN ID: {receiptData.transactionId}</p>
      </div>

      <div ref={printRef} className="p-5 rounded-2xl bg-[#0a0f1d] border border-white/10 text-left text-xs space-y-3">
        <p className="font-bold text-slate-300 border-b border-white/10 pb-2">
          Type: {receiptData.type} • {receiptData.timestamp}
        </p>

        {(receiptData.items || []).map((item, idx) => (
          <div key={idx} className="space-y-0.5">
            <p className="font-bold text-white">{item.bookTitle}</p>
            <p className="text-slate-400">Barcode: {item.barcode}</p>
            {item.dueDate && <p className="text-purple-400 font-bold">Due Date: {item.dueDate}</p>}
          </div>
        ))}

        {receiptData.totalFine !== undefined && (
          <div className="pt-2 border-t border-white/10 flex justify-between font-bold text-emerald-400">
            <span>Fine Calculated:</span>
            <span>₹{receiptData.totalFine}</span>
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <button
          onClick={onPrint}
          className="flex-1 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center gap-1.5"
        >
          <Printer size={15} /> Print Receipt
        </button>
        <button
          onClick={onDone}
          className="flex-1 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs"
        >
          Done
        </button>
      </div>
    </div>
  );
}
