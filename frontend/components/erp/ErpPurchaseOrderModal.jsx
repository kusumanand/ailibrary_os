import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Calculator } from 'lucide-react';

/**
 * ErpPurchaseOrderModal
 * Single Responsibility: Modal form for drafting purchase orders with standardized line-item tax calculations,
 * mathematically consistent aggregate subtotal and tax amounts, and budget linking.
 */
export default function ErpPurchaseOrderModal({
  isOpen,
  onClose,
  poForm,
  setPoForm,
  budgets = [],
  standardCategories = [],
  formatCurrency,
  onSubmit
}) {
  const [lineItems, setLineItems] = useState([
    { description: 'Computer Science Textbooks & Reference Manuals', quantity: 10, unitPrice: 120, discount: 0 }
  ]);
  const [taxRate, setTaxRate] = useState(18); // Default 18% GST

  // Synchronize line items calculation to aggregate PO totals
  useEffect(() => {
    if (!isOpen) return;

    const subtotal = lineItems.reduce((acc, item) => {
      const qty = parseFloat(item.quantity) || 0;
      const price = parseFloat(item.unitPrice) || 0;
      const disc = Math.min(100, Math.max(0, parseFloat(item.discount) || 0));
      return acc + (qty * price * (1 - disc / 100));
    }, 0);

    // Standardized aggregate tax calculation (avoids line-level rounding drift)
    const safeTaxRate = Math.max(0, parseFloat(taxRate) || 0);
    const taxAmount = Number(((subtotal * safeTaxRate) / 100).toFixed(2));
    const grandTotal = Number((subtotal + taxAmount).toFixed(2));

    const itemsSummary = lineItems
      .filter((i) => i.description.trim())
      .map((i) => `${i.quantity}x ${i.description}`)
      .join(', ') || 'Acquisition items';

    setPoForm((prev) => ({
      ...prev,
      items: itemsSummary,
      amount: grandTotal,
      subtotal: Number(subtotal.toFixed(2)),
      taxRate: safeTaxRate,
      taxAmount: taxAmount
    }));
  }, [lineItems, taxRate, isOpen]);

  if (!isOpen) return null;

  const handleItemChange = (index, field, value) => {
    setLineItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleAddItem = () => {
    setLineItems((prev) => [
      ...prev,
      { description: '', quantity: 1, unitPrice: 100, discount: 0 }
    ]);
  };

  const handleRemoveItem = (index) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  const currentSubtotal = lineItems.reduce((acc, item) => {
    const qty = parseFloat(item.quantity) || 0;
    const price = parseFloat(item.unitPrice) || 0;
    const disc = Math.min(100, Math.max(0, parseFloat(item.discount) || 0));
    return acc + (qty * price * (1 - disc / 100));
  }, 0);
  const currentTax = Number(((currentSubtotal * (parseFloat(taxRate) || 0)) / 100).toFixed(2));
  const currentGrandTotal = Number((currentSubtotal + currentTax).toFixed(2));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Draft Purchase Order</h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Itemized procurement with standardized aggregate tax calculation</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="erp-po-form" onSubmit={onSubmit} autoComplete="off" className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
          {/* Budget Commitment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Select Active Budget</label>
              <select
                value={poForm.budgetId}
                onChange={(e) => setPoForm({ ...poForm, budgetId: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">General Acquisition Envelope</option>
                {budgets
                  .filter((b) => b.status === 'active' || b.status === 'approved')
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code}) — Avail: {formatCurrency(b.availableAmount, b.currency)}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Category</label>
              <select
                value={poForm.budgetCategory}
                onChange={(e) => setPoForm({ ...poForm, budgetCategory: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                {standardCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="font-bold text-slate-700 dark:text-slate-300">Purchase Order Line Items *</label>
              <button
                type="button"
                onClick={handleAddItem}
                className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} /> Add Item
              </button>
            </div>

            <div className="space-y-2">
              {lineItems.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <div className="sm:col-span-5">
                    <input
                      type="text"
                      required
                      placeholder="Item Description / Title"
                      value={item.description}
                      onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                      className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value, 10) || 1)}
                      className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white font-mono text-xs text-center"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Unit ₹"
                      value={item.unitPrice}
                      onChange={(e) => handleItemChange(idx, 'unitPrice', parseFloat(e.target.value) || 0)}
                      className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white font-mono text-xs text-right"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Disc %"
                      value={item.discount || 0}
                      onChange={(e) => handleItemChange(idx, 'discount', parseFloat(e.target.value) || 0)}
                      className="w-full p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white font-mono text-xs text-right"
                      title="Discount %"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-center">
                    {lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-slate-400 hover:text-rose-500 p-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Standardized Tax & Subtotal Breakdown */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span>Invoice Subtotal (Pre-Tax):</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                ₹{currentSubtotal.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span>GST / Tax Rate:</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={taxRate}
                  onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                  className="w-14 p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white font-mono text-xs text-center"
                />
                <span>%</span>
              </div>
              <span className="font-mono font-bold text-slate-900 dark:text-white">
                ₹{currentTax.toFixed(2)}
              </span>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-800 text-sm font-bold">
              <span className="text-slate-900 dark:text-white">Total PO Amount (Standardized):</span>
              <span className="font-mono text-purple-600 dark:text-purple-400 text-base">
                ₹{currentGrandTotal.toFixed(2)}
              </span>
            </div>
          </div>
        </form>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="erp-po-form"
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-sm"
          >
            Approve & Send PO (₹{currentGrandTotal.toFixed(2)})
          </button>
        </div>
      </div>
    </div>
  );
}
