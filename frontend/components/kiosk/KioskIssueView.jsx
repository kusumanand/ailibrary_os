import React from 'react';
import { User, BookOpen, X } from 'lucide-react';

/**
 * KioskIssueView
 * Single Responsibility: Multi-book issue workflow with scanner tray, limit tracking, and issue submission.
 */
export default function KioskIssueView({
  member,
  barcodeInput,
  setBarcodeInput,
  onScanBarcode,
  isScanning,
  scanError,
  scannedItems,
  onRemoveScannedItem,
  calculatedDueDate,
  onConfirmIssue
}) {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      {/* Member Summary Banner */}
      <div className="bg-[#111827] border border-white/10 p-5 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 bg-purple-600/20 border border-purple-500/40 rounded-2xl flex items-center justify-center text-purple-400 font-bold text-lg">
            <User size={24} />
          </div>
          <div>
            <h3 className="font-bold text-base text-white">{member.name}</h3>
            <p className="text-xs text-slate-400">Plan: {member.planName} • Member ID: {member.memberId}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="bg-purple-950/60 border border-purple-800/60 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400">Borrow Limit:</span>{' '}
            <strong className="text-purple-300">{member.currentlyIssued} / {member.maxBorrowBooks}</strong>
          </div>
          <div className="bg-emerald-950/60 border border-emerald-800/60 px-3 py-1.5 rounded-xl">
            <span className="text-slate-400">Pending Fine:</span>{' '}
            <strong className="text-emerald-300">₹{member.pendingFine}</strong>
          </div>
        </div>
      </div>

      {/* Scanner Input Bar */}
      <div className="bg-[#111827] border border-purple-500/40 p-6 rounded-3xl shadow-xl space-y-3">
        <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider">Scan Book Barcode</h3>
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
            placeholder="Scan or type book barcode (e.g. BAR-DEMO-100201)..."
            className="flex-1 px-4 py-3 rounded-2xl bg-[#0a0f1d] border border-white/10 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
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
            className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-purple-600/30"
          >
            {isScanning ? 'Scanning...' : '+ Add Book'}
          </button>
        </form>

        {scanError && (
          <p className="text-xs text-rose-400 font-semibold">{scanError}</p>
        )}
      </div>

      {/* Scanned Books List */}
      <div className="bg-[#111827] border border-white/10 rounded-3xl p-6 shadow-xl space-y-4">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Scanned Items ({scannedItems.length})
        </h3>

        {scannedItems.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-white/10 rounded-2xl text-xs text-slate-500 space-y-1">
            <BookOpen size={32} className="mx-auto text-slate-600" />
            <p className="font-semibold text-slate-400">No books scanned yet</p>
            <p>Scan physical book barcodes to add them to your borrowing tray</p>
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
                  <p className="text-xs text-slate-400">{item.bookAuthor} • ISBN: {item.isbn}</p>
                  <p className="text-[11px] text-purple-400 font-medium mt-1">
                    📍 {item.locationPath}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-purple-400 font-bold bg-purple-950/60 border border-purple-800/40 px-2.5 py-1 rounded-lg">
                    {item.barcode}
                  </span>
                  <button
                    onClick={() => onRemoveScannedItem(item.barcode)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {scannedItems.length > 0 && (
          <div className="pt-4 border-t border-white/10 flex items-center justify-between">
            <p className="text-xs text-slate-400 font-medium">
              Calculated Due Date: <strong className="text-purple-300">{calculatedDueDate}</strong> (14 Days Loan)
            </p>
            <button
              onClick={onConfirmIssue}
              disabled={isScanning}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 text-white font-bold text-xs shadow-xl shadow-purple-600/30"
            >
              Confirm Issue ({scannedItems.length} Books)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
