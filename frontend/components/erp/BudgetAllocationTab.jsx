import React, { useState } from 'react';
import { 
  DollarSign, 
  Plus, 
  Search, 
  Trash2, 
  Send, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  X, 
  AlertTriangle 
} from 'lucide-react';

/**
 * BudgetAllocationTab
 * Single Responsibility: Manages fiscal budget listings, category allocations, utilization progress, and creation/detail modals.
 */
export default function BudgetAllocationTab({
  budgets = [],
  branches = [],
  canManage,
  formatCurrency,
  onRefresh,
  onCreateBudget,
  onSubmitBudget,
  onApproveBudget,
  onRejectBudget,
  onReviseBudget,
  onCloseBudget
}) {
  const [budgetSearch, setBudgetSearch] = useState('');
  const [budgetStatusFilter, setBudgetStatusFilter] = useState('');
  const [budgetFiscalFilter, setBudgetFiscalFilter] = useState('');

  const fiscalYearsList = Array.from(new Set(budgets.map(b => b.fiscalYear).filter(Boolean)));

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedBudgetDetail, setSelectedBudgetDetail] = useState(null);
  const [budgetFormError, setBudgetFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: '',
    code: '',
    fiscalYear: '2026-2027',
    budgetType: 'Annual Acquisition',
    currency: 'INR',
    totalBudget: '',
    scope: 'tenant',
    branchId: '',
    description: '',
    allocations: [
      { category: 'Book Acquisition', allocatedAmount: '' },
      { category: 'Digital & Periodicals', allocatedAmount: '' },
      { category: 'Binding & Preservation', allocatedAmount: '' }
    ]
  });

  const filteredBudgets = budgets.filter(b => {
    if (budgetStatusFilter && b.status !== budgetStatusFilter) return false;
    if (budgetFiscalFilter && b.fiscalYear !== budgetFiscalFilter) return false;
    if (budgetSearch) {
      const q = budgetSearch.toLowerCase();
      return (b.name?.toLowerCase().includes(q) || b.code?.toLowerCase().includes(q));
    }
    return true;
  });

  const handleAllocationChange = (index, field, value) => {
    const updated = [...form.allocations];
    updated[index] = { ...updated[index], [field]: value };
    setForm({ ...form, allocations: updated });
  };

  const handleAddAllocationRow = () => {
    setForm({
      ...form,
      allocations: [...form.allocations, { category: '', allocatedAmount: '' }]
    });
  };

  const handleRemoveAllocationRow = (index) => {
    const updated = form.allocations.filter((_, i) => i !== index);
    setForm({ ...form, allocations: updated });
  };

  const handleSave = async (initialStatus = 'draft') => {
    setBudgetFormError('');
    if (!form.name.trim()) return setBudgetFormError('Budget name is required');
    if (!form.totalBudget || parseFloat(form.totalBudget) <= 0) {
      return setBudgetFormError('Valid total budget amount is required');
    }

    const totalAlloc = form.allocations.reduce((acc, a) => acc + (parseFloat(a.allocatedAmount) || 0), 0);
    if (totalAlloc > parseFloat(form.totalBudget)) {
      return setBudgetFormError(`Sum of allocations (${formatCurrency(totalAlloc, form.currency)}) exceeds total budget`);
    }

    setIsSubmitting(true);
    try {
      await onCreateBudget({
        ...form,
        totalBudget: parseFloat(form.totalBudget),
        status: initialStatus
      });
      setShowCreateModal(false);
      setForm({
        name: '',
        code: '',
        fiscalYear: '2026-2027',
        budgetType: 'Annual Acquisition',
        currency: 'INR',
        totalBudget: '',
        scope: 'tenant',
        branchId: '',
        description: '',
        allocations: [
          { category: 'Book Acquisition', allocatedAmount: '' },
          { category: 'Digital & Periodicals', allocatedAmount: '' },
          { category: 'Binding & Preservation', allocatedAmount: '' }
        ]
      });
    } catch (err) {
      setBudgetFormError(err.message || 'Error saving budget');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="text-purple-600" size={20} /> Fiscal Acquisition Budgets & Category Allocations
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Manage annual fiscal envelopes, departmental allocations, PO commitments, approvals & real-time spending
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            {canManage && (
              <button
                onClick={() => {
                  setBudgetFormError('');
                  setShowCreateModal(true);
                }}
                className="h-9 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2 whitespace-nowrap"
              >
                <Plus size={15} /> Create Budget
              </button>
            )}
            <button
              onClick={onRefresh}
              className="h-9 p-2 rounded-xl text-slate-500 hover:text-purple-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
              title="Refresh Budgets"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Search budget name, code..."
              value={budgetSearch}
              onChange={(e) => setBudgetSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs w-56 text-slate-900 dark:text-white"
            />
          </div>

          <select
            value={budgetStatusFilter}
            onChange={(e) => setBudgetStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-slate-50 dark:bg-[#0b1329]"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={budgetFiscalFilter}
            onChange={(e) => setBudgetFiscalFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border text-xs font-bold bg-slate-50 dark:bg-[#0b1329]"
          >
            <option value="">All Fiscal Years</option>
            {fiscalYearsList.map(y => (
              <option key={y} value={y}>FY {y}</option>
            ))}
          </select>
        </div>

        {/* Budgets Grid */}
        {filteredBudgets.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 dark:bg-[#0b1329] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center mx-auto">
              <DollarSign size={24} />
            </div>
            <div>
              <p className="font-bold text-sm text-slate-800 dark:text-slate-200">No Fiscal Budgets Found</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                {budgetSearch || budgetStatusFilter || budgetFiscalFilter
                  ? 'No budgets match your active search and filter criteria. Try clearing filters.'
                  : 'No fiscal budgets have been created for this tenant yet.'}
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setBudgetFormError('');
                  setShowCreateModal(true);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white shadow-md hover:bg-purple-500 transition-all inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Create Fiscal Budget
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {filteredBudgets.map((b) => {
              const total = Number(b.totalBudget) || 0;
              const spent = Number(b.spentAmount) || 0;
              const committed = Number(b.committedAmount) || 0;
              const avail = Math.max(0, total - committed - spent);
              const spentPct = total > 0 ? Math.min(100, Math.round(((spent + committed) / total) * 100)) : 0;

              return (
                <div
                  key={b.id}
                  onClick={() => setSelectedBudgetDetail(b)}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0e172a] hover:border-purple-500/50 hover:shadow-md transition-all cursor-pointer space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{b.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">{b.code} • FY {b.fiscalYear}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      b.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                      b.status === 'pending_approval' ? 'bg-amber-100 text-amber-700' :
                      b.status === 'draft' ? 'bg-slate-100 text-slate-700' : 'bg-rose-100 text-rose-700'
                    }`}>
                      {b.status?.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Envelope:</span>
                      <span className="font-bold font-mono text-slate-900 dark:text-white">{formatCurrency(total, b.currency)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Available:</span>
                      <span className="font-bold font-mono text-emerald-600">{formatCurrency(avail, b.currency)}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-slate-500">
                      <span>Utilization</span>
                      <span>{spentPct}%</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${spentPct >= 90 ? 'bg-rose-500' : spentPct >= 70 ? 'bg-amber-500' : 'bg-purple-600'}`}
                        style={{ width: `${spentPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal 1: Create Budget Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
            {/* Fixed Header */}
            <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <DollarSign className="text-purple-600" size={20} /> Create Fiscal Acquisition Budget
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Setup fiscal year envelopes, currency, departmental allocations & approvals</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Library Acquisition Budget 2026-27"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Code *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="ACQ-2026-27"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Fiscal Year *</label>
                  <select
                    value={form.fiscalYear}
                    onChange={(e) => setForm({ ...form, fiscalYear: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="2026-2027">2026–2027 (1 Apr 2026 – 31 Mar 2027)</option>
                    <option value="2025-2026">2025–2026</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Currency *</label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="INR">INR (₹ Indian Rupee)</option>
                    <option value="USD">USD ($ US Dollar)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Total Budget Envelope *</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={form.totalBudget}
                    onChange={(e) => setForm({ ...form, totalBudget: e.target.value })}
                    placeholder="500000.00"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Category Allocations */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Category Breakdown Allocations
                  </span>
                  <button
                    type="button"
                    onClick={handleAddAllocationRow}
                    className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-bold flex items-center gap-1"
                  >
                    <Plus size={14} /> Add Category
                  </button>
                </div>

                <div className="space-y-2">
                  {form.allocations.map((a, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Category Name (e.g. Books, Journals)"
                        value={a.category}
                        onChange={(e) => handleAllocationChange(idx, 'category', e.target.value)}
                        className="flex-1 p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <input
                        type="number"
                        placeholder="Amount"
                        value={a.allocatedAmount}
                        onChange={(e) => handleAllocationChange(idx, 'allocatedAmount', e.target.value)}
                        className="w-36 p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      {form.allocations.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAllocationRow(idx)}
                          className="p-2 text-rose-500 hover:text-rose-700 transition"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSave('draft')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-600 transition"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSave('pending_approval')}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white flex items-center gap-1.5 shadow-md hover:from-purple-500 hover:to-indigo-500 transition disabled:opacity-50"
              >
                <Send size={14} /> Submit for Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Budget Detail Modal */}
      {selectedBudgetDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
            {/* Fixed Header */}
            <div className="flex justify-between items-start px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{selectedBudgetDetail.name}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    selectedBudgetDetail.status === 'active' ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  }`}>
                    {selectedBudgetDetail.status?.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Code: <span className="font-mono font-bold text-purple-600 dark:text-purple-400">{selectedBudgetDetail.code}</span> | FY: {selectedBudgetDetail.fiscalYear}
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
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Total Budget</p>
                  <p className="text-sm font-extrabold font-mono mt-0.5 text-slate-900 dark:text-white">{formatCurrency(selectedBudgetDetail.totalBudget, selectedBudgetDetail.currency)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase">Committed</p>
                  <p className="text-sm font-extrabold font-mono text-purple-600 dark:text-purple-400 mt-0.5">{formatCurrency(selectedBudgetDetail.committedAmount, selectedBudgetDetail.currency)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                  <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">Spent</p>
                  <p className="text-sm font-extrabold font-mono text-amber-600 dark:text-amber-400 mt-0.5">{formatCurrency(selectedBudgetDetail.spentAmount, selectedBudgetDetail.currency)}</p>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40">
                  <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Available</p>
                  <p className="text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">{formatCurrency(selectedBudgetDetail.availableAmount, selectedBudgetDetail.currency)}</p>
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
              {canManage && selectedBudgetDetail.status === 'draft' && (
                <button
                  type="button"
                  onClick={async () => {
                    await onSubmitBudget(selectedBudgetDetail.id);
                    setSelectedBudgetDetail(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-sm"
                >
                  Submit for Approval
                </button>
              )}
              {canManage && selectedBudgetDetail.status === 'pending_approval' && (
                <button
                  type="button"
                  onClick={async () => {
                    await onApproveBudget(selectedBudgetDetail.id);
                    setSelectedBudgetDetail(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition shadow-sm"
                >
                  Approve & Activate
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedBudgetDetail(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
