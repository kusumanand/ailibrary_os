import React from 'react';
import {
  DollarSign,
  AlertTriangle,
  Plus,
  X,
  Send,
  SlidersHorizontal,
  Check
} from 'lucide-react';

/**
 * ErpBudgetModals
 * Single Responsibility: Grouping modal dialogs for fiscal budget creation, detail inspection, rejection, and revision requests.
 */
export default function ErpBudgetModals({
  // Create Budget Modal Props
  showCreateBudgetModal,
  setShowCreateBudgetModal,
  budgetForm,
  setBudgetForm,
  budgetFormError,
  branches = [],
  standardCategories = [],
  currentTotalAllocated,
  currentUnallocated,
  handleAddAllocationRow,
  handleRemoveAllocationRow,
  handleAllocationChange,
  isSubmittingBudget,
  handleSaveBudget,

  // Selected Budget Detail Modal Props
  selectedBudgetDetail,
  setSelectedBudgetDetail,
  handleSubmitForApproval,
  handleApproveBudget,
  handleCloseBudget,
  setRejectingBudgetId,
  setShowRejectModal,
  setRevisionAmount,
  setRevisionReason,
  setShowRevisionModal,

  // Reject Modal Props
  showRejectModal,
  rejectionReason,
  setRejectionReason,
  handleConfirmReject,

  // Revision Modal Props
  showRevisionModal,
  revisionAmount,
  revisionReason,
  handleConfirmRevision,

  formatCurrency
}) {
  return (
    <>
      {/* 1. CREATE BUDGET MODAL */}
      {showCreateBudgetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
            {/* Fixed Header */}
            <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <DollarSign className="text-purple-600" size={20} /> Create Fiscal Acquisition Budget
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Setup fiscal year envelopes, currency, departmental allocations & approvals
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateBudgetModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
              {budgetFormError && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle size={15} /> {budgetFormError}
                </div>
              )}

              {/* Basic Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Name *</label>
                  <input
                    type="text"
                    required
                    value={budgetForm.name}
                    onChange={(e) => setBudgetForm({ ...budgetForm, name: e.target.value })}
                    placeholder="e.g. Library Acquisition Budget 2026-27"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Code *</label>
                  <input
                    type="text"
                    required
                    value={budgetForm.code}
                    onChange={(e) => setBudgetForm({ ...budgetForm, code: e.target.value })}
                    placeholder="ACQ-2026-27"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Fiscal Year *</label>
                  <select
                    value={budgetForm.fiscalYear}
                    onChange={(e) => setBudgetForm({ ...budgetForm, fiscalYear: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="2026-2027">2026–2027 (1 Apr 2026 – 31 Mar 2027)</option>
                    <option value="2025-2026">2025–2026</option>
                    <option value="2027-2028">2027–2028</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Currency *</label>
                  <select
                    value={budgetForm.currency}
                    onChange={(e) => setBudgetForm({ ...budgetForm, currency: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="INR">INR (₹ Indian Rupee)</option>
                    <option value="USD">USD ($ US Dollar)</option>
                    <option value="EUR">EUR (€ Euro)</option>
                    <option value="GBP">GBP (£ British Pound)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Total Budget Amount *</label>
                  <input
                    type="number"
                    min="1"
                    step="100"
                    required
                    value={budgetForm.totalBudget}
                    onChange={(e) => setBudgetForm({ ...budgetForm, totalBudget: parseFloat(e.target.value) || 0 })}
                    placeholder="1000000"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono font-bold text-sm text-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Type</label>
                  <select
                    value={budgetForm.budgetType}
                    onChange={(e) => setBudgetForm({ ...budgetForm, budgetType: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="Annual Acquisition">Annual Acquisition</option>
                    <option value="Book Purchase">Book Purchase</option>
                    <option value="Digital Resources">Digital Resources</option>
                    <option value="Journals & Periodicals">Journals & Periodicals</option>
                    <option value="Library Equipment">Library Equipment</option>
                    <option value="Technology & Barcodes">Technology & Barcodes</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Scope</label>
                  <select
                    value={budgetForm.scope}
                    onChange={(e) => setBudgetForm({ ...budgetForm, scope: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="tenant">Entire Tenant (Centralized)</option>
                    <option value="branch">Specific Branch</option>
                  </select>
                </div>

                {budgetForm.scope === 'branch' && (
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Select Branch *</label>
                    <select
                      value={budgetForm.branchId}
                      onChange={(e) => setBudgetForm({ ...budgetForm, branchId: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="">Select Branch...</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Description / Fiscal Notes</label>
                <textarea
                  rows={2}
                  value={budgetForm.description}
                  onChange={(e) => setBudgetForm({ ...budgetForm, description: e.target.value })}
                  placeholder="Notes on allocation criteria, fiscal limits and departmental procurement guidelines..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Live Allocation Computation Bar */}
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/40 space-y-2">
                <div className="flex justify-between items-center font-bold">
                  <span>Total Budget: {formatCurrency(budgetForm.totalBudget, budgetForm.currency)}</span>
                  <span className="text-purple-600">
                    Allocated: {formatCurrency(currentTotalAllocated, budgetForm.currency)}
                  </span>
                  <span className={currentUnallocated > 0 ? 'text-emerald-600' : 'text-slate-500'}>
                    Unallocated Reserve: {formatCurrency(currentUnallocated, budgetForm.currency)}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      currentTotalAllocated > (Number(budgetForm.totalBudget) || 0)
                        ? 'bg-rose-500'
                        : 'bg-purple-600'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        (currentTotalAllocated / (Number(budgetForm.totalBudget) || 1)) * 100
                      )}%`
                    }}
                  />
                </div>
              </div>

              {/* Dynamic Category Allocations Table */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Departmental & Category Allocations
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddAllocationRow}
                    className="px-3 py-1 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center gap-1 transition"
                  >
                    <Plus size={13} /> Add Category
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
                  <table className="w-full text-left text-xs align-middle">
                    <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="px-3 py-2.5">Category</th>
                        <th className="px-3 py-2.5 w-40">Allocated Amount</th>
                        <th className="px-3 py-2.5">Description / Purpose</th>
                        <th className="px-3 py-2.5 w-12 text-center"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {budgetForm.allocations.map((alloc, idx) => (
                        <tr key={idx}>
                          <td className="p-2">
                            <select
                              value={alloc.category}
                              onChange={(e) => handleAllocationChange(idx, 'category', e.target.value)}
                              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              {standardCategories.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={alloc.allocatedAmount}
                              onChange={(e) =>
                                handleAllocationChange(idx, 'allocatedAmount', parseFloat(e.target.value) || 0)
                              }
                              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white font-mono font-bold text-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={alloc.description || ''}
                              onChange={(e) => handleAllocationChange(idx, 'description', e.target.value)}
                              placeholder="e.g. Reference & STEM titles"
                              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                          </td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveAllocationRow(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                              title="Remove category"
                            >
                              <X size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
              <button
                type="button"
                onClick={() => setShowCreateBudgetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSubmittingBudget}
                  onClick={() => handleSaveBudget('draft')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={isSubmittingBudget}
                  onClick={() => handleSaveBudget('pending_approval')}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Send size={14} /> Submit for Approval
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. BUDGET DETAILS VIEW MODAL */}
      {selectedBudgetDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
            {/* Fixed Header */}
            <div className="flex justify-between items-start px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                    {selectedBudgetDetail.name}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      (selectedBudgetDetail.status || 'active') === 'active'
                        ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : selectedBudgetDetail.status === 'pending_approval'
                        ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                        : selectedBudgetDetail.status === 'draft'
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        : 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {(selectedBudgetDetail.status || 'active').replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Code: <span className="font-mono font-bold text-purple-600 dark:text-purple-400">{selectedBudgetDetail.code}</span> |
                  Fiscal Year: <span className="font-bold">{selectedBudgetDetail.fiscalYear}</span> | Scope:{' '}
                  <span className="capitalize">{selectedBudgetDetail.scope}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBudgetDetail(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 custom-scrollbar min-h-0 text-xs">
              {/* Metric Overview Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Total Budget</p>
                  <p className="text-sm font-extrabold font-mono text-slate-900 dark:text-white mt-0.5">
                    {formatCurrency(selectedBudgetDetail.totalBudget, selectedBudgetDetail.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase">Allocated</p>
                  <p className="text-sm font-extrabold font-mono text-purple-600 dark:text-purple-400 mt-0.5">
                    {formatCurrency(
                      selectedBudgetDetail.allocatedAmount || selectedBudgetDetail.totalBudget,
                      selectedBudgetDetail.currency
                    )}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">Committed</p>
                  <p className="text-sm font-extrabold font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
                    {formatCurrency(selectedBudgetDetail.committedAmount, selectedBudgetDetail.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">Spent</p>
                  <p className="text-sm font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
                    {formatCurrency(selectedBudgetDetail.spentAmount, selectedBudgetDetail.currency)}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40">
                  <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Available</p>
                  <p className="text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {formatCurrency(selectedBudgetDetail.availableAmount, selectedBudgetDetail.currency)}
                  </p>
                </div>
              </div>

              {/* Category Allocations */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Category Allocation Utilization
                </h4>
                <div className="space-y-2.5">
                  {(selectedBudgetDetail.allocations || []).map((a, i) => {
                    const alloc = Number(a.allocatedAmount) || 0;
                    const comm = Number(a.committedAmount) || 0;
                    const spent = Number(a.spentAmount) || 0;
                    const pct = alloc > 0 ? Math.min(100, Math.round(((comm + spent) / alloc) * 100)) : 0;

                    return (
                      <div
                        key={i}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0b1329] space-y-1.5 text-xs"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-900 dark:text-white">{a.category}</span>
                          <span className="font-mono text-slate-500">
                            {formatCurrency(comm + spent, selectedBudgetDetail.currency)} /{' '}
                            {formatCurrency(alloc, selectedBudgetDetail.currency)} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-purple-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rejection Reason Notice */}
              {selectedBudgetDetail.status === 'rejected' && selectedBudgetDetail.rejection_reason && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-xs">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle size={14} /> Rejection Reason:
                  </p>
                  <p className="mt-1">{selectedBudgetDetail.rejection_reason}</p>
                </div>
              )}

              {/* Linked Purchase Orders */}
              {selectedBudgetDetail.purchaseOrders && selectedBudgetDetail.purchaseOrders.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Linked Purchase Orders
                  </h4>
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                        <tr>
                          <th className="px-3 py-2">PO #</th>
                          <th className="px-3 py-2">Items</th>
                          <th className="px-3 py-2">Amount</th>
                          <th className="px-3 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {selectedBudgetDetail.purchaseOrders.map((p) => (
                          <tr key={p.id}>
                            <td className="px-3 py-2 font-mono font-bold text-purple-600 dark:text-purple-400">{p.poNumber}</td>
                            <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{p.items}</td>
                            <td className="px-3 py-2 font-mono font-bold">
                              {formatCurrency(p.amount, selectedBudgetDetail.currency)}
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300 uppercase">
                                {p.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Action Footer */}
            <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
              <button
                type="button"
                onClick={() => setSelectedBudgetDetail(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Close View
              </button>

              <div className="flex items-center gap-2">
                {selectedBudgetDetail.status === 'draft' && (
                  <button
                    onClick={() => handleSubmitForApproval(selectedBudgetDetail.id)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 flex items-center gap-1.5 transition shadow-sm"
                  >
                    <Send size={14} /> Submit for Approval
                  </button>
                )}

                {selectedBudgetDetail.status === 'pending_approval' && (
                  <>
                    <button
                      onClick={() => handleApproveBudget(selectedBudgetDetail.id)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1.5 transition shadow-sm"
                    >
                      <Check size={14} /> Approve Budget
                    </button>
                    <button
                      onClick={() => {
                        setRejectingBudgetId(selectedBudgetDetail.id);
                        setRejectionReason('');
                        setShowRejectModal(true);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 transition"
                    >
                      Reject
                    </button>
                  </>
                )}

                {selectedBudgetDetail.status === 'active' && (
                  <>
                    <button
                      onClick={() => {
                        setRevisionAmount(selectedBudgetDetail.totalBudget);
                        setRevisionReason('');
                        setShowRevisionModal(true);
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/60 transition"
                    >
                      Request Revision
                    </button>
                    <button
                      onClick={() => handleCloseBudget(selectedBudgetDetail.id)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                    >
                      Close Fiscal Year
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. REJECT BUDGET DIALOG */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="text-rose-600" size={18} /> Reject Fiscal Budget
              </h3>
              <button
                type="button"
                onClick={() => setShowRejectModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
              <p className="text-xs text-slate-500">Please provide a formal rejection reason for the budget creator.</p>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Rejection Reason *</label>
                <textarea
                  rows={3}
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Allocation for Digital Resources exceeds fiscal threshold limits..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
              <button
                onClick={() => setShowRejectModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition shadow-sm"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. BUDGET REVISION DIALOG */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-between">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="text-purple-600" size={18} /> Request Budget Revision
              </h3>
              <button
                type="button"
                onClick={() => setShowRevisionModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">New Revised Total Budget *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={revisionAmount}
                  onChange={(e) => setRevisionAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Revision Justification Reason *</label>
                <textarea
                  rows={2}
                  required
                  value={revisionReason}
                  onChange={(e) => setRevisionReason(e.target.value)}
                  placeholder="e.g. Additional grant received for digital collections expansion..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
              <button
                onClick={() => setShowRevisionModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRevision}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-sm"
              >
                Record Revision
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
