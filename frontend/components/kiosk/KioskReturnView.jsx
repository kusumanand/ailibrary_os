import React from 'react';
import { RotateCw, X } from 'lucide-react';

/**
 * KioskReturnView
 * Single Responsibility: Book returns workflow with barcode scanner, returned tray, and confirmation.
 */
export default function KioskReturnView({
  barcodeInput,
  setBarcodeInput,
  onScanBarcode,
  isScanning,
  scanError,
  scannedItems,
  onRemoveScannedItem,
  onConfirmReturn
}) {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <div className="bg-[#111827] border border-emerald-500/40 p-6 rounded-3xl shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
          <RotateCw size={18} /> Return Book Barcode Scanner
        </h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!barcodeInput.trim() || isScanning) return;
            onScanBarcode(e);
          }}
          className="flex gap-3"
        >
          <input
            type="text"
            autoFocus
            autoComplete="off"
            placeholder="Scan returning book barcode..."
            className="flex-1 px-4 py-3 rounded-2xl bg-[#0a0f1d] border border-white/10 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (!barcodeInput.trim() || isScanning)) {
                e.preventDefault();
              }
            }}
          />
          <button
            type="submit"
            disabled={isScanning || !barcodeInput.trim()}
            className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-emerald-600/30"
          >
            {isScanning ? 'Scanning...' : '+ Add to Return Tray'}
          </button>
        </form>

        {scanError && (
          <p className="text-xs text-rose-400 font-semibold">{scanError}</p>
        )}
      </div>

      {/* Returned Items Tray */}
      <div className="bg-[#111827] border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Books to Return ({scannedItems.length})
        </h3>

        {scannedItems.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-white/10 rounded-2xl text-xs text-slate-500 space-y-1">
            <RotateCw size={32} className="mx-auto text-slate-600" />
            <p className="font-semibold text-slate-400">No books in return tray</p>
            <p>Scan book barcodes to process instant self-service returns</p>
          </div>
        ) : (
          <div className="space-y-3">
            {scannedItems.map((item) => (
              <div
                key={item.barcode}
                className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/10 flex items-center justify-between"
              >
                <div>
                  <h4 className="font-bold text-sm text-white">{item.bookTitle}</h4>
                  <p className="text-xs text-slate-400">Borrower: {item.borrowerName || 'Active Borrower'} • Barcode: {item.barcode}</p>
                  {item.dueDate && (
                    <p className="text-[11px] text-emerald-400 font-medium mt-1">
                      Due Date: {item.dueDate}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => onRemoveScannedItem(item.barcode)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {scannedItems.length > 0 && (
          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-400">Ready for instant return processing</span>
            <button
              onClick={onConfirmReturn}
              disabled={isScanning}
              className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xl shadow-emerald-600/30"
            >
              Confirm Return ({scannedItems.length} Books)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
