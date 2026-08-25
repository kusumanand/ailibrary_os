'use client';
import React, { useState } from 'react';
import { ShoppingBag, Plus, Lock, DollarSign, Building2, CheckCircle2, X } from 'lucide-react';
import { api } from '../lib/api';

export default function ERPModule({ activeTenant, vendors = [], purchaseOrders = [], refetchPurchaseOrders }) {
  const [showPoModal, setShowPoModal] = useState(false);

  const [vendorId, setVendorId] = useState(vendors[0]?.id || '');
  const [poItems, setPoItems] = useState('15x Data Structures Manuals');
  const [poAmount, setPoAmount] = useState('1850.00');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const isStandardOrPremium = activeTenant?.tier !== 'basic';

  if (!isStandardOrPremium) {
    return (
      <div className="glass-card p-12 text-center max-w-xl mx-auto my-12 bg-white dark:bg-[#0b1120] border border-cyan-500/30">
        <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag size={28} />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">ERP & Procurement Locked</h2>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 mb-4 leading-relaxed">
          Vendor catalog directory, purchase order workflows, and annual acquisition budget tracking require the <strong className="text-cyan-600 dark:text-cyan-400">Standard or Premium Plan</strong>.
        </p>
        <span className="badge badge-standard text-xs px-3 py-1">
          Current Tier: {(activeTenant?.tier || 'basic').toUpperCase()}
        </span>
      </div>
    );
  }

  const handleCreatePo = async (e) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      await api.post('/erp/purchase-orders', {
        vendorId,
        items: poItems,
        amount: parseFloat(poAmount)
      });
      await refetchPurchaseOrders();
      setShowPoModal(false);
    } catch (err) {
      setSaveError(err.message || 'Failed to create purchase order');
    } finally {
      setIsSaving(false);
    }
  };

  const committedTotal = purchaseOrders.reduce((s, p) => s + parseFloat(p.amount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">ERP & Procurement Engine</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Publisher directory, purchase orders & fiscal acquisition budget tracking
          </p>
        </div>
        <button
          className="btn btn-primary text-xs rounded-xl"
          onClick={() => setShowPoModal(true)}
          disabled={vendors.length === 0}
        >
          <Plus size={15} /> Create Purchase Order
        </button>
      </div>

      {/* Financial Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card p-6 border-indigo-500/20">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Annual Allocation</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-2">$50,000.00</div>
          <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-semibold">FY 2026 Procurement Budget</p>
        </div>

        <div className="glass-card p-6 border-cyan-500/20">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Committed PO Total</span>
          <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400 mt-2">${committedTotal.toFixed(2)}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">{purchaseOrders.length} Active Purchase Orders</p>
        </div>

        <div className="glass-card p-6 border-emerald-500/20">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Remaining Uncommitted</span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
            ${(50000 - committedTotal).toFixed(2)}
          </div>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">Available Acquisition Balance</p>
        </div>
      </div>

      {/* PO List Table */}
      <div className="glass-card p-6">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Active Purchase Orders</h3>
        <div className="overflow-x-auto">
          <table className="custom-table">
            <thead>
              <tr>
                <th>PO Number</th>
                <th>Vendor / Publisher</th>
                <th>Description</th>
                <th>Order Total</th>
                <th>Approval Status</th>
              </tr>
            </thead>
            <tbody>
              {purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                    No purchase orders submitted yet.
                  </td>
                </tr>
              ) : (
                purchaseOrders.map((po) => (
                  <tr key={po.id}>
                    <td>
                      <code className="font-mono text-[11px] font-bold text-indigo-600 dark:text-cyan-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                        {po.poNumber}
                      </code>
                    </td>
                    <td className="font-semibold text-slate-900 dark:text-white">{po.vendor}</td>
                    <td className="text-xs text-slate-500 dark:text-slate-400">{po.items || 'Book acquisition'}</td>
                    <td>
                      <strong className="text-slate-900 dark:text-white font-mono text-sm">${parseFloat(po.amount || 0).toFixed(2)}</strong>
                    </td>
                    <td>
                      <span className={`badge ${po.status === 'approved' ? 'badge-basic' : 'badge-warning'}`}>
                        {po.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create PO Modal */}
      {showPoModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form className="glass-card w-[440px] max-w-full p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleCreatePo}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Draft Purchase Order</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => setShowPoModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Target Vendor</label>
              <select className="input-field" value={vendorId} onChange={(e) => setVendorId(e.target.value)} required>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Acquisition Description</label>
              <input className="input-field" value={poItems} onChange={(e) => setPoItems(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Total PO Amount ($)</label>
              <input type="number" step="10.00" className="input-field font-mono" value={poAmount} onChange={(e) => setPoAmount(e.target.value)} required />
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {saveError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowPoModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isSaving}>
                {isSaving ? 'Submitting...' : 'Submit Purchase Order'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
