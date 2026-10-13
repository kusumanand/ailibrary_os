'use client';
import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, ShoppingBag, IndianRupee, Calculator, Calendar } from 'lucide-react';

export default function PurchaseOrderModal({
  isOpen,
  onClose,
  vendors = [],
  books = [],
  branches = [],
  activeBranchId,
  onSave,
  isSaving,
  currencySymbol = '₹'
}) {
  const [vendorId, setVendorId] = useState('');
  const [branchId, setBranchId] = useState(activeBranchId || '');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('ordered');

  const [items, setItems] = useState([
    { bookId: '', title: '', isbn: '', quantity: 1, unitPrice: 0, taxRate: 0, taxAmount: 0, total: 0 }
  ]);

  useEffect(() => {
    if (isOpen) {
      setVendorId(prev => (!prev && vendors.length > 0 ? vendors[0].id : prev));
      if (activeBranchId) {
        setBranchId(activeBranchId);
      }
      // default expected delivery to 14 days ahead
      const next14Days = new Date();
      next14Days.setDate(next14Days.getDate() + 14);
      setExpectedDeliveryDate(next14Days.toISOString().slice(0, 10));
    }
  }, [isOpen, vendors, activeBranchId]);

  if (!isOpen) return null;

  // Handle Book Item selection
  const handleItemChange = (index, field, value) => {
    const updated = [...items];
    const row = { ...updated[index], [field]: value };

    if (field === 'bookId') {
      const selectedBook = books.find(b => b.id === value);
      if (selectedBook) {
        row.title = selectedBook.title;
        row.isbn = selectedBook.isbn || '';
        if (!row.unitPrice || row.unitPrice === 0) {
          row.unitPrice = parseFloat(selectedBook.price) || 0;
        }
      }
    }

    // Recalculate row amounts
    const qty = Math.max(1, parseInt(row.quantity, 10) || 1);
    const price = Math.max(0, parseFloat(row.unitPrice) || 0);
    const taxRate = Math.max(0, parseFloat(row.taxRate) || 0);

    const subtotal = qty * price;
    const tax = (subtotal * taxRate) / 100;
    row.quantity = qty;
    row.unitPrice = price;
    row.taxRate = taxRate;
    row.taxAmount = tax;
    row.total = subtotal + tax;

    updated[index] = row;
    setItems(updated);
  };

  const addItemRow = () => {
    setItems([
      ...items,
      { bookId: '', title: '', isbn: '', quantity: 1, unitPrice: 0, taxRate: 0, taxAmount: 0, total: 0 }
    ]);
  };

  const removeItemRow = (index) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  // Calculations
  const calculatedSubtotal = items.reduce((sum, it) => sum + (it.quantity * it.unitPrice), 0);
  const calculatedTax = items.reduce((sum, it) => sum + it.taxAmount, 0);
  const grandTotal = calculatedSubtotal + calculatedTax;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!vendorId) {
      alert('Please select a vendor');
      return;
    }
    const validItems = items.filter(it => it.title.trim() !== '' || it.bookId);
    if (validItems.length === 0) {
      alert('Please add at least one book item with a title or catalog selection');
      return;
    }
    if (grandTotal <= 0) {
      alert('Total amount must be greater than zero');
      return;
    }

    onSave({
      vendorId,
      branchId: branchId || null,
      expectedDeliveryDate: expectedDeliveryDate || null,
      notes,
      status,
      itemsJson: validItems,
      subtotal: calculatedSubtotal,
      taxAmount: calculatedTax,
      totalAmount: grandTotal,
      items: validItems.map(i => `${i.quantity}x ${i.title}`).join(', ')
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <ShoppingBag size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Create Purchase Order (PO)</h3>
              <p className="text-[11px] text-slate-400">Order books from suppliers & track library procurement</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* PO Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Header Row: Vendor, Branch, Expected Date, Initial Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Vendor / Publisher <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="">Select Vendor...</option>
                {vendors.map(v => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>

            {branches.length > 1 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Destination Branch
                </label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500 cursor-pointer"
                >
                  <option value="">Main / Default Branch</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Expected Delivery Date
              </label>
              <input
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="ordered">Ordered (Active Commitment)</option>
                <option value="draft">Draft (Saved for Review)</option>
                <option value="pending_approval">Pending Approval</option>
              </select>
            </div>
          </div>

          {/* Book Items Section */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                Order Line Items
              </h4>
              <button
                type="button"
                onClick={addItemRow}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center gap-1 transition"
              >
                <Plus size={13} /> Add Book Item
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {items.map((item, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  {/* Select from catalog or manual input */}
                  <div className="flex-1 min-w-[180px]">
                    <select
                      value={item.bookId}
                      onChange={(e) => handleItemChange(idx, 'bookId', e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-xs font-medium text-slate-900 dark:text-white outline-none"
                    >
                      <option value="">Custom Title / Select Book...</option>
                      {books.map(b => (
                        <option key={b.id} value={b.id}>{b.title} (ISBN: {b.isbn || 'N/A'})</option>
                      ))}
                    </select>
                    {!item.bookId && (
                      <input
                        type="text"
                        placeholder="Or enter title manually..."
                        value={item.title}
                        onChange={(e) => handleItemChange(idx, 'title', e.target.value)}
                        className="w-full h-7 px-2 mt-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-[11px] font-medium text-slate-900 dark:text-white outline-none"
                      />
                    )}
                  </div>

                  {/* Quantity */}
                  <div className="w-20">
                    <label className="text-[10px] text-slate-400 font-bold block sm:hidden">Qty</label>
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-xs font-bold text-slate-900 dark:text-white text-center outline-none"
                    />
                  </div>

                  {/* Unit Price */}
                  <div className="w-28">
                    <label className="text-[10px] text-slate-400 font-bold block sm:hidden">Unit Price ({currencySymbol})</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={`Price (${currencySymbol})`}
                      value={item.unitPrice}
                      onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-xs font-mono font-bold text-slate-900 dark:text-white outline-none"
                    />
                  </div>

                  {/* Tax Rate % */}
                  <div className="w-20">
                    <label className="text-[10px] text-slate-400 font-bold block sm:hidden">Tax %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Tax %"
                      value={item.taxRate}
                      onChange={(e) => handleItemChange(idx, 'taxRate', e.target.value)}
                      className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-xs font-mono text-slate-900 dark:text-white text-center outline-none"
                    />
                  </div>

                  {/* Row Total */}
                  <div className="w-28 text-right font-mono font-bold text-xs text-slate-900 dark:text-white">
                    <span className="text-[10px] text-slate-400 sm:hidden block">Total: </span>
                    {currencySymbol}{(item.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>

                  {/* Delete Row Button */}
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => removeItemRow(idx)}
                    className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition disabled:opacity-20 shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Notes & Summary Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Order Notes / Special Instructions
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Include invoice in carton, delivery to Library Reception desk"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-purple-500 resize-none"
              />
            </div>

            {/* Total Calculation Card */}
            <div className="p-4 rounded-2xl bg-purple-500/5 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/30 space-y-2">
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Subtotal:</span>
                <span className="font-mono font-bold">{currencySymbol}{calculatedSubtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                <span>Total Tax / GST:</span>
                <span className="font-mono font-bold">{currencySymbol}{calculatedTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-white pt-2 border-t border-purple-200 dark:border-purple-900/40">
                <span>Grand Total:</span>
                <span className="font-mono text-purple-600 dark:text-purple-400">{currencySymbol}{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          {/* Submit Footer */}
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
              disabled={isSaving}
              className="px-6 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
            >
              <ShoppingBag size={14} /> {isSaving ? 'Creating Order...' : 'Generate Purchase Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
