import React, { useState } from 'react';
import { X, Truck, BookOpen, Barcode, MapPin, Layers, CheckCircle2, Loader2, Sparkles } from 'lucide-react';

/**
 * ErpReceivingModal
 * Single Responsibility: Modal form for processing goods receiving / shipment intake into live inventory.
 */
export default function ErpReceivingModal({
  isOpen,
  onClose,
  recForm,
  setRecForm,
  purchaseOrders = [],
  books = [],
  branches = [],
  shelves = [],
  onSubmit,
  isSubmitting = false
}) {
  const [barcodeMode, setBarcodeMode] = useState('auto'); // 'auto' | 'custom'

  if (!isOpen) return null;

  // Filter purchase orders that are approved or pending receiving
  const eligiblePos = purchaseOrders.filter(
    (po) => !po.status || po.status.toLowerCase() !== 'fulfilled'
  );

  const selectedPo = purchaseOrders.find((p) => p.id === recForm.poId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[92vh] my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
              <Truck size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                Intake Shipment & Receive Goods
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Generate accession barcodes and add received copies to inventory.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="erp-receiving-form"
          onSubmit={onSubmit}
          autoComplete="off"
          className="p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs"
        >
          {/* Purchase Order Selection */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Layers size={13} className="text-purple-500" />
              Select Purchase Order *
            </label>
            <select
              required
              value={recForm.poId || ''}
              onChange={(e) => setRecForm({ ...recForm, poId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium cursor-pointer"
            >
              <option value="">-- Choose Purchase Order --</option>
              {eligiblePos.length > 0 ? (
                eligiblePos.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.poNumber || 'PO'} — {po.vendor || 'Vendor'} ({po.items || 'Items'})
                  </option>
                ))
              ) : (
                purchaseOrders.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.poNumber || 'PO'} — {po.vendor || 'Vendor'} ({po.items || 'Items'})
                  </option>
                ))
              )}
            </select>
            {selectedPo && (
              <div className="mt-1.5 p-2 rounded-lg bg-purple-50/50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/50 text-[11px] text-purple-700 dark:text-purple-300 flex items-center justify-between">
                <span>Vendor: <strong>{selectedPo.vendor || 'N/A'}</strong></span>
                <span>Amount: <strong>₹{Number(selectedPo.amount || 0).toLocaleString()}</strong></span>
              </div>
            )}
          </div>

          {/* Book Catalog Link */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <BookOpen size={13} className="text-purple-500" />
              Target Catalog Book *
            </label>
            <select
              required
              value={recForm.bookId || ''}
              onChange={(e) => setRecForm({ ...recForm, bookId: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium cursor-pointer"
            >
              <option value="">-- Choose Book from Catalog --</option>
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} {b.author ? `by ${b.author}` : ''} {b.isbn ? `(ISBN: ${b.isbn})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity & Destination Branch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Received Quantity *
              </label>
              <input
                type="number"
                min="1"
                required
                value={recForm.receivedQuantity || 1}
                onChange={(e) =>
                  setRecForm({
                    ...recForm,
                    receivedQuantity: Math.max(1, parseInt(e.target.value, 10) || 1)
                  })
                }
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                <MapPin size={12} className="text-purple-500" />
                Target Branch
              </label>
              <select
                value={recForm.branchId || ''}
                onChange={(e) => setRecForm({ ...recForm, branchId: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium cursor-pointer"
              >
                <option value="">Default Branch</option>
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.name} ({br.code || 'BR'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Barcode Option */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Barcode size={13} className="text-purple-500" />
                Accession Barcode
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBarcodeMode('auto');
                    setRecForm({ ...recForm, barcode: '' });
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                    barcodeMode === 'auto'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  Auto-generate
                </button>
                <button
                  type="button"
                  onClick={() => setBarcodeMode('custom')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition ${
                    barcodeMode === 'custom'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  Custom
                </button>
              </div>
            </div>

            {barcodeMode === 'custom' ? (
              <input
                type="text"
                value={recForm.barcode || ''}
                onChange={(e) => setRecForm({ ...recForm, barcode: e.target.value })}
                placeholder="e.g. BC-2026-100452"
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-xs"
              />
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-100/70 dark:bg-[#0b1329]/70 border border-dashed border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-xs flex items-center gap-2">
                <Sparkles size={14} className="text-purple-500 shrink-0" />
                <span>Barcode will be automatically generated upon receipt (e.g. <code>BC-2026-XXXXXX</code>)</span>
              </div>
            )}
          </div>

          {/* Optional Shelf Selection */}
          {shelves.length > 0 && (
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Shelf Placement (Optional)
              </label>
              <select
                value={recForm.shelfId || ''}
                onChange={(e) => setRecForm({ ...recForm, shelfId: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium cursor-pointer"
              >
                <option value="">-- Assign Later / Unassigned --</option>
                {shelves.map((sh) => (
                  <option key={sh.id} value={sh.id}>
                    {sh.name || sh.code} {sh.category ? `(${sh.category})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="erp-receiving-form"
            disabled={isSubmitting || !recForm.poId || !recForm.bookId}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition shadow-sm shadow-purple-500/20 flex items-center gap-1.5 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Processing Intake...
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                Intake & Create Copy
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
