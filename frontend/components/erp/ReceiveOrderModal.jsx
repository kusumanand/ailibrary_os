'use client';
import React, { useState, useEffect } from 'react';
import { X, Truck, CheckCircle2, Layers, Barcode } from 'lucide-react';

export default function ReceiveOrderModal({
  isOpen,
  onClose,
  po,
  shelves = [],
  branches = [],
  onConfirm,
  isSubmitting
}) {
  const [receivedQuantity, setReceivedQuantity] = useState(1);
  const [shelfId, setShelfId] = useState('');
  const [barcode, setBarcode] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');

  useEffect(() => {
    if (isOpen && po) {
      setReceivedQuantity(1);
      setBarcode(`BC-2026-${Math.floor(100000 + Math.random() * 900000)}`);
      setNotes('');

      const items = Array.isArray(po.itemsJson) ? po.itemsJson : [];
      if (items.length > 0 && items[0]?.bookId) {
        setSelectedBookId(items[0].bookId);
      } else {
        setSelectedBookId('');
      }

      if (shelves.length > 0) {
        setShelfId(shelves[0].id);
      }
    }
  }, [isOpen, po, shelves]);

  if (!isOpen || !po) return null;

  const items = Array.isArray(po.itemsJson) ? po.itemsJson : [];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (receivedQuantity < 1) {
      alert('Received quantity must be at least 1');
      return;
    }

    onConfirm({
      poId: po.id,
      bookId: selectedBookId || null,
      receivedQuantity: parseInt(receivedQuantity, 10),
      shelfId: shelfId || null,
      barcode: barcode || null,
      notes
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <Truck size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Record Order Receiving</h3>
              <p className="text-[11px] text-slate-400">Receive books and generate live inventory barcodes</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* PO Summary Card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="flex justify-between font-bold">
              <span className="text-slate-900 dark:text-white font-mono">{po.poNumber}</span>
              <span className="text-purple-600 dark:text-purple-400">{po.vendor}</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{po.items || 'General Books'}</p>
          </div>

          {/* Select Book item if multiple */}
          {items.length > 1 && (
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Select Book Item being Received
              </label>
              <select
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500"
              >
                {items.map((it, idx) => (
                  <option key={idx} value={it.bookId || ''}>{it.title} (Qty: {it.quantity})</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Received Quantity <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                value={receivedQuantity}
                onChange={(e) => setReceivedQuantity(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-bold text-slate-900 dark:text-white outline-none focus:border-purple-500 text-center font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Assign Live Barcode
              </label>
              <div className="relative">
                <Barcode size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-purple-500 uppercase"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Destination Shelf / Stacks (Optional)
            </label>
            <select
              value={shelfId}
              onChange={(e) => setShelfId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500 cursor-pointer"
            >
              <option value="">Auto-Assign / Staging Shelf</option>
              {shelves.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.code || 'Rack'})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Inspection Notes / Condition
            </label>
            <textarea
              rows={2}
              placeholder="e.g. All copies verified in brand new condition, invoice verified"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500 resize-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
            >
              <CheckCircle2 size={14} /> {isSubmitting ? 'Receiving...' : 'Confirm Receipt & Add to Inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
