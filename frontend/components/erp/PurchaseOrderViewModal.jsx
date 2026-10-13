'use client';
import React from 'react';
import { X, Printer, ShoppingBag, Building2, Calendar, MapPin, CheckCircle2, Clock, Truck } from 'lucide-react';

export default function PurchaseOrderViewModal({ isOpen, onClose, po, currencySymbol = '₹' }) {
  if (!isOpen || !po) return null;

  const items = Array.isArray(po.itemsJson) && po.itemsJson.length > 0 ? po.itemsJson : [];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150 my-6 print:border-none print:shadow-none print:max-w-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <ShoppingBag size={18} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Purchase Order Details</h3>
              <p className="text-[11px] text-slate-400">{po.poNumber}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer size={13} /> Print
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Printable PO Body */}
        <div className="p-6 space-y-6 text-slate-800 dark:text-slate-200">
          {/* Top Info Banner */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Purchase Order</span>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white font-mono">{po.poNumber}</h2>
              <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                <span className="flex items-center gap-1"><Calendar size={12} /> Issued: {po.date || new Date(po.createdAt).toLocaleDateString()}</span>
                {po.expectedDeliveryDate && (
                  <span className="flex items-center gap-1"><Truck size={12} /> Expected: {po.expectedDeliveryDate}</span>
                )}
              </div>
            </div>

            <div className="sm:text-right">
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold ${po.status === 'received' || po.status === 'fulfilled' ? 'bg-emerald-500/10 text-emerald-600' : po.status === 'ordered' ? 'bg-indigo-500/10 text-indigo-600' : po.status === 'cancelled' ? 'bg-rose-500/10 text-rose-600' : 'bg-amber-500/10 text-amber-600'}`}>
                {po.status ? po.status.toUpperCase().replace('_', ' ') : 'ORDERED'}
              </span>
              {po.branchName && (
                <p className="text-xs text-slate-400 mt-1">Branch: <strong>{po.branchName}</strong></p>
              )}
            </div>
          </div>

          {/* Vendor Details Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 text-xs">
            <div>
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Vendor / Supplier</p>
              <p className="font-bold text-slate-900 dark:text-white text-sm">{po.vendor}</p>
              {po.vendorContact && <p className="text-slate-500 mt-0.5">Contact: {po.vendorContact}</p>}
              {po.vendorEmail && <p className="text-slate-500">Email: {po.vendorEmail}</p>}
              {po.vendorPhone && <p className="text-slate-500">Phone: {po.vendorPhone}</p>}
            </div>

            <div>
              <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-1">Billing & Tax Details</p>
              {po.vendorTaxId && <p className="text-slate-500 font-mono">GST/Tax ID: {po.vendorTaxId}</p>}
              {po.vendorAddress && <p className="text-slate-500 mt-0.5">Address: {po.vendorAddress}</p>}
              {po.notes && (
                <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                  <span className="font-bold">Notes:</span> {po.notes}
                </div>
              )}
            </div>
          </div>

          {/* Order Items Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
              Ordered Items
            </h4>
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0b1329] border-b border-slate-200 dark:border-slate-800 text-[10px] font-extrabold text-slate-400 uppercase">
                    <th className="py-2.5 px-3">Item / Book Title</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-right">Unit Price</th>
                    <th className="py-2.5 px-3 text-right">Tax</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                  {items.length > 0 ? (
                    items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-slate-900 dark:text-white">{it.title}</p>
                          {it.isbn && <span className="text-[10px] text-slate-400 font-mono">ISBN: {it.isbn}</span>}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold">{it.quantity}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{currencySymbol}{(parseFloat(it.unitPrice) || 0).toFixed(2)}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                          {it.taxRate > 0 ? `${it.taxRate}% (${currencySymbol}${(parseFloat(it.taxAmount) || 0).toFixed(2)})` : '0%'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                          {currencySymbol}{(parseFloat(it.total) || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200">{po.items || 'General Books & Supplies'}</td>
                      <td className="py-3 px-3 text-center">1</td>
                      <td className="py-3 px-3 text-right font-mono">{currencySymbol}{po.amount.toFixed(2)}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-400">0%</td>
                      <td className="py-3 px-3 text-right font-mono font-bold">{currencySymbol}{po.amount.toFixed(2)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Summary Card */}
          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-1.5 p-3 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal:</span>
                <span className="font-mono font-bold">{currencySymbol}{(po.subtotal || po.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Tax Amount:</span>
                <span className="font-mono font-bold">{currencySymbol}{(po.taxAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
                <span>Grand Total:</span>
                <span className="font-mono text-purple-600 dark:text-purple-400">{currencySymbol}{po.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
