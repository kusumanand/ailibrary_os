'use client';
import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Plus,
  Lock,
  DollarSign,
  Building2,
  CheckCircle2,
  X,
  FileText,
  Truck,
  Receipt,
  Calendar,
  Layers,
  Sparkles,
  Download,
  Search,
  Filter,
  Check,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  Clock,
  Eye,
  Send,
  SlidersHorizontal,
  Bookmark,
  RefreshCw,
  Archive,
  Info
} from 'lucide-react';
import { api } from '../lib/api';
import BudgetAllocationTab from './erp/BudgetAllocationTab';

const ERP_TABS = [
  { id: 'overview', label: 'Procurement Overview', icon: ShoppingBag },
  { id: 'budgets', label: 'Fiscal Budgets', icon: DollarSign },
  { id: 'pos', label: 'Purchase Orders', icon: FileText },
  { id: 'publishers', label: 'Publisher Directory', icon: Building2 },
  { id: 'acquisitions', label: 'Acquisition Requests', icon: Sparkles },
  { id: 'receiving', label: 'Goods Receiving', icon: Truck },
  { id: 'invoices', label: 'Invoices & 3-Way Match', icon: Receipt }
];

const STANDARD_CATEGORIES = [
  'Book Acquisition',
  'E-Books & Audiobooks',
  'Journals & Periodicals',
  'Digital Resources & Databases',
  'Library Equipment & Racks',
  'Technology & Barcodes',
  'Binding & Maintenance',
  'Other / Reserve'
];

const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£'
};

export default function ERPModule({ activeTenant, activeRole, onNavigate = () => {} }) {
  const [activeTab, setActiveTab] = useState('overview');

  const [dashboard, setDashboard] = useState(null);
  const [publishers, setPublishers] = useState([]);
  const [acquisitions, setAcquisitions] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [branches, setBranches] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters for Budgets
  const [budgetSearch, setBudgetSearch] = useState('');
  const [budgetStatusFilter, setBudgetStatusFilter] = useState('');
  const [budgetYearFilter, setBudgetYearFilter] = useState('');

  // Modals & Drawers
  const [showPubModal, setShowPubModal] = useState(false);
  const [showAcqModal, setShowAcqModal] = useState(false);
  const [showPoModal, setShowPoModal] = useState(false);
  const [showReceivingModal, setShowReceivingModal] = useState(false);
  const [showCreateBudgetModal, setShowCreateBudgetModal] = useState(false);
  const [selectedBudgetDetail, setSelectedBudgetDetail] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectingBudgetId, setRejectingBudgetId] = useState(null);
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revisionAmount, setRevisionAmount] = useState('');
  const [revisionReason, setRevisionReason] = useState('');

  // Forms
  const [pubForm, setPubForm] = useState({ name: '', code: '', contactPerson: '', email: '', phone: '', address: '', paymentTerms: 'Net 30' });
  const [acqForm, setAcqForm] = useState({ title: '', author: '', isbn: '', publisher: '', quantity: 1, estimatedUnitCost: 50 });
  const [poForm, setPoForm] = useState({ items: '', amount: 1500, vendorId: '', budgetId: '', budgetCategory: 'Book Acquisition' });
  const [recForm, setRecForm] = useState({ poId: '', bookId: '', barcode: '', receivedQuantity: 1 });

  // Create Budget Form State
  const [budgetForm, setBudgetForm] = useState({
    name: 'Library Acquisition Budget 2026-27',
    code: 'ACQ-2026-27',
    fiscalYear: '2026-2027',
    budgetType: 'Annual Acquisition',
    currency: 'INR',
    totalBudget: 1000000,
    scope: 'tenant',
    branchId: '',
    description: 'Annual procurement budget for physical titles, journals, and digital research resources.',
    status: 'draft',
    allocations: [
      { category: 'Book Acquisition', allocatedAmount: 500000, description: 'Physical books and reference texts' },
      { category: 'E-Books & Audiobooks', allocatedAmount: 150000, description: 'Digital catalog and DRM licenses' },
      { category: 'Journals & Periodicals', allocatedAmount: 100000, description: 'Monthly subscriptions and periodicals' },
      { category: 'Digital Resources & Databases', allocatedAmount: 100000, description: 'Academic journal portals' },
      { category: 'Library Equipment & Racks', allocatedAmount: 100000, description: 'Storage racks and scanners' },
      { category: 'Other / Reserve', allocatedAmount: 50000, description: 'Contingency procurement' }
    ]
  });
  const [budgetFormError, setBudgetFormError] = useState('');
  const [isSubmittingBudget, setIsSubmittingBudget] = useState(false);

  // Fetch Dashboard & ERP Data
  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const [dashRes, pubRes, acqRes, poRes, bRes, invRes, brRes] = await Promise.all([
        api.get('/erp/dashboard').catch(() => null),
        api.get('/erp/publishers').catch(() => []),
        api.get('/erp/acquisitions').catch(() => []),
        api.get('/erp/purchase-orders').catch(() => []),
        api.get('/erp/budgets').catch(() => []),
        api.get('/erp/invoices').catch(() => []),
        api.get('/branches').catch(() => [])
      ]);

      if (dashRes) setDashboard(dashRes);
      if (Array.isArray(pubRes)) setPublishers(pubRes);
      if (Array.isArray(acqRes)) setAcquisitions(acqRes);
      if (Array.isArray(poRes)) setPurchaseOrders(poRes);
      if (Array.isArray(bRes)) setBudgets(bRes);
      if (Array.isArray(invRes)) setInvoices(invRes);
      if (Array.isArray(brRes)) setBranches(brRes);
    } catch (err) {
      setError(err.message || 'Failed to load ERP metrics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  // Format currency helpers
  const formatCurrency = (val, cur = 'INR') => {
    const sym = CURRENCY_SYMBOLS[cur] || '₹';
    const num = Number(val) || 0;
    if (cur === 'INR') {
      return `${sym}${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    }
    return `${sym}${num.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  };

  // Handlers
  const handlePubSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/erp/publishers', pubForm);
      setShowPubModal(false);
      setPubForm({ name: '', code: '', contactPerson: '', email: '', phone: '', address: '', paymentTerms: 'Net 30' });
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed adding publisher');
    }
  };

  const handleAcqSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/erp/acquisitions', acqForm);
      setShowAcqModal(false);
      setAcqForm({ title: '', author: '', isbn: '', publisher: '', quantity: 1, estimatedUnitCost: 50 });
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed creating acquisition request');
    }
  };

  const handlePoSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/erp/purchase-orders', poForm);
      setShowPoModal(false);
      setPoForm({ items: '', amount: 1500, vendorId: '', budgetId: '', budgetCategory: 'Book Acquisition' });
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed creating purchase order');
    }
  };

  const handleReceivingSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/erp/receiving', recForm);
      setShowReceivingModal(false);
      setRecForm({ poId: '', bookId: '', barcode: '', receivedQuantity: 1 });
      await loadDashboard();
      alert('Shipment received & copy added to live inventory!');
    } catch (err) {
      alert(err.message || 'Failed receiving shipment');
    }
  };

  // Create Budget Form Helpers
  const currentTotalAllocated = budgetForm.allocations.reduce((sum, a) => sum + (Number(a.allocatedAmount) || 0), 0);
  const currentUnallocated = Math.max(0, (Number(budgetForm.totalBudget) || 0) - currentTotalAllocated);

  const handleAddAllocationRow = () => {
    setBudgetForm({
      ...budgetForm,
      allocations: [
        ...budgetForm.allocations,
        { category: 'New Category', allocatedAmount: 0, description: '' }
      ]
    });
  };

  const handleRemoveAllocationRow = (index) => {
    const next = budgetForm.allocations.filter((_, i) => i !== index);
    setBudgetForm({ ...budgetForm, allocations: next });
  };

  const handleAllocationChange = (index, field, value) => {
    const next = [...budgetForm.allocations];
    next[index] = { ...next[index], [field]: value };
    setBudgetForm({ ...budgetForm, allocations: next });
  };

  const handleSaveBudget = async (statusTarget = 'draft') => {
    setBudgetFormError('');
    if (!budgetForm.name.trim()) {
      setBudgetFormError('Budget Name is required');
      return;
    }
    const total = Number(budgetForm.totalBudget);
    if (!total || total <= 0) {
      setBudgetFormError('Total Budget must be greater than zero');
      return;
    }
    if (currentTotalAllocated > total) {
      setBudgetFormError(`Total allocated amount (${formatCurrency(currentTotalAllocated, budgetForm.currency)}) exceeds the Total Budget (${formatCurrency(total, budgetForm.currency)})`);
      return;
    }

    setIsSubmittingBudget(true);
    try {
      await api.post('/erp/budgets', {
        ...budgetForm,
        totalBudget: total,
        status: statusTarget
      });
      setShowCreateBudgetModal(false);
      await loadDashboard();
    } catch (err) {
      setBudgetFormError(err.message || 'Failed to save fiscal budget');
    } finally {
      setIsSubmittingBudget(false);
    }
  };

  // Lifecycle Actions
  const handleSubmitForApproval = async (budgetId) => {
    try {
      await api.post(`/erp/budgets/${budgetId}/submit`);
      await loadDashboard();
      if (selectedBudgetDetail && selectedBudgetDetail.id === budgetId) {
        const updated = await api.get(`/erp/budgets/${budgetId}`);
        setSelectedBudgetDetail(updated);
      }
    } catch (err) {
      alert(err.message || 'Failed submitting budget');
    }
  };

  const handleApproveBudget = async (budgetId) => {
    try {
      await api.post(`/erp/budgets/${budgetId}/approve`);
      await loadDashboard();
      if (selectedBudgetDetail && selectedBudgetDetail.id === budgetId) {
        const updated = await api.get(`/erp/budgets/${budgetId}`);
        setSelectedBudgetDetail(updated);
      }
    } catch (err) {
      alert(err.message || 'Failed approving budget');
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) {
      alert('Rejection reason is mandatory.');
      return;
    }
    try {
      await api.post(`/erp/budgets/${rejectingBudgetId}/reject`, { reason: rejectionReason });
      setShowRejectModal(false);
      setRejectionReason('');
      setRejectingBudgetId(null);
      await loadDashboard();
      if (selectedBudgetDetail && selectedBudgetDetail.id === rejectingBudgetId) {
        const updated = await api.get(`/erp/budgets/${rejectingBudgetId}`);
        setSelectedBudgetDetail(updated);
      }
    } catch (err) {
      alert(err.message || 'Failed rejecting budget');
    }
  };

  const handleCloseBudget = async (budgetId) => {
    if (!confirm('Are you sure you want to close this fiscal year budget?')) return;
    try {
      await api.post(`/erp/budgets/${budgetId}/close`, { notes: 'Fiscal year closed by administrator.' });
      await loadDashboard();
      if (selectedBudgetDetail && selectedBudgetDetail.id === budgetId) {
        const updated = await api.get(`/erp/budgets/${budgetId}`);
        setSelectedBudgetDetail(updated);
      }
    } catch (err) {
      alert(err.message || 'Failed closing budget');
    }
  };

  const handleConfirmRevision = async () => {
    const num = Number(revisionAmount);
    if (!num || num <= 0 || !revisionReason.trim()) {
      alert('Valid revised amount and reason are required.');
      return;
    }
    try {
      await api.post(`/erp/budgets/${selectedBudgetDetail.id}/revise`, {
        revisedAmount: num,
        reason: revisionReason
      });
      setShowRevisionModal(false);
      setRevisionAmount('');
      setRevisionReason('');
      await loadDashboard();
      const updated = await api.get(`/erp/budgets/${selectedBudgetDetail.id}`);
      setSelectedBudgetDetail(updated);
    } catch (err) {
      alert(err.message || 'Failed revising budget');
    }
  };

  const handleViewBudget = async (b) => {
    try {
      const detail = await api.get(`/erp/budgets/${b.id}`);
      setSelectedBudgetDetail(detail);
    } catch (err) {
      setSelectedBudgetDetail(b);
    }
  };

  const handleExportCsv = () => {
    window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/erp/export/csv`, '_blank');
  };

  // Filtered budgets
  const filteredBudgets = budgets.filter(b => {
    const nameStr = b.name || '';
    const codeStr = b.code || '';
    const matchSearch = !budgetSearch || nameStr.toLowerCase().includes(budgetSearch.toLowerCase()) || codeStr.toLowerCase().includes(budgetSearch.toLowerCase());
    const matchStatus = !budgetStatusFilter || b.status === budgetStatusFilter;
    const matchYear = !budgetYearFilter || b.fiscalYear === budgetYearFilter;
    return matchSearch && matchStatus && matchYear;
  });

  // Calculate aggregated budget stats
  const totalApprovedBudget = budgets.filter(b => b.status === 'active' || b.status === 'approved').reduce((sum, b) => sum + (b.totalBudget || 0), 0);
  const totalCommittedAmount = budgets.reduce((sum, b) => sum + (b.committedAmount || 0), 0);
  const totalSpentAmount = budgets.reduce((sum, b) => sum + (b.spentAmount || 0), 0);
  const totalAvailableAmount = Math.max(0, totalApprovedBudget - totalCommittedAmount - totalSpentAmount);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ShoppingBag className="text-purple-600 dark:text-purple-400" size={24} />
            ERP & Procurement Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Publisher directory, acquisition requests, purchase orders, fiscal budget commitment, and goods receiving intake
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            onClick={() => setShowPoModal(true)}
            className="h-9 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Plus size={15} /> Create Purchase Order
          </button>
          <button
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Financial Metric Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Publishers</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{dashboard?.activePublishers || publishers.length}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Total POs</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1">{dashboard?.totalPOs || purchaseOrders.length}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Fiscal Budget</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1">{formatCurrency(totalApprovedBudget || dashboard?.allocatedBudget || 1000000)}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">Committed POs</p>
          <p className="text-xl font-extrabold text-indigo-600 mt-1">{formatCurrency(totalCommittedAmount || dashboard?.committedBudget || 0)}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-wider">Available Funds</p>
          <p className="text-xl font-extrabold text-cyan-600 mt-1">{formatCurrency(totalAvailableAmount || dashboard?.remainingBudget || 1000000)}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Pending Reqs</p>
          <p className="text-xl font-extrabold text-amber-600 mt-1">{dashboard?.pendingRequests || acquisitions.filter(a => a.status === 'submitted').length}</p>
        </div>
      </div>

      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold shadow-xs">
        {ERP_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${activeTab === t.id ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB: Overview */}
      {activeTab === 'overview' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Active Purchase Orders Ledger</h3>
            <button onClick={() => setShowPoModal(true)} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5">
              <Plus size={14} /> New Purchase Order
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">PO Number</th>
                  <th className="px-4 py-3">Vendor / Publisher</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Linked Budget</th>
                  <th className="px-4 py-3">Order Total</th>
                  <th className="px-4 py-3">Approval Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {purchaseOrders.length === 0 ? (
                  <tr><td colSpan={6} className="py-6 text-center text-slate-400">No purchase orders submitted yet.</td></tr>
                ) : (
                  purchaseOrders.map((po) => (
                    <tr key={po.id}>
                      <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400">{po.poNumber}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{po.vendor}</td>
                      <td className="px-4 py-3 text-slate-500">{po.items}</td>
                      <td className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{po.budgetName || 'General Acquisition'}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{formatCurrency(po.amount)}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">
                          {po.status || 'approved'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Fiscal Acquisition Budgets (Extracted for strict SRP) */}
      {activeTab === 'budgets' && (
        <BudgetAllocationTab
          budgets={budgets}
          branches={branches}
          canManage={canManage}
          formatCurrency={formatCurrency}
          onRefresh={fetchBudgets}
          onCreateBudget={async (data) => {
            await api.post('/erp/budgets', data);
            await fetchBudgets();
          }}
          onSubmitBudget={handleSubmitBudget}
          onApproveBudget={handleApproveBudget}
          onRejectBudget={handleRejectBudget}
          onReviseBudget={handleReviseBudget}
          onCloseBudget={handleCloseBudget}
        />
      )}

      {/* TAB: Purchase Orders */}
      {activeTab === 'pos' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Purchase Orders Registry</h3>
            <button onClick={() => setShowPoModal(true)} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5">
              <Plus size={14} /> Create Purchase Order
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">PO Number</th>
                  <th className="px-4 py-3">Vendor / Publisher</th>
                  <th className="px-4 py-3">Items Description</th>
                  <th className="px-4 py-3">Linked Budget</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {purchaseOrders.map(po => (
                  <tr key={po.id}>
                    <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400">{po.poNumber}</td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{po.vendor}</td>
                    <td className="px-4 py-3 text-slate-500">{po.items}</td>
                    <td className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{po.budgetName || 'General Acquisition'}</td>
                    <td className="px-4 py-3 font-mono font-bold">{formatCurrency(po.amount)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">
                        {po.status || 'approved'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Publisher Directory */}
      {activeTab === 'publishers' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Publishers & Suppliers Directory</h3>
            <button onClick={() => setShowPubModal(true)} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5">
              <Plus size={14} /> Add Publisher
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Publisher Name</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Contact Person</th>
                  <th className="px-4 py-3">Email / Phone</th>
                  <th className="px-4 py-3">Payment Terms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {publishers.map(p => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-purple-600 font-bold">{p.code || 'PUB-1001'}</td>
                    <td className="px-4 py-3 text-slate-500">{p.contactPerson || 'N/A'}</td>
                    <td className="px-4 py-3 text-slate-500">{p.email || p.phone || 'contact@publisher.com'}</td>
                    <td className="px-4 py-3 font-semibold">{p.paymentTerms || 'Net 30'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Acquisition Requests */}
      {activeTab === 'acquisitions' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Staff Acquisition Requests Queue</h3>
            <button onClick={() => setShowAcqModal(true)} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5">
              <Plus size={14} /> Request Material
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Est Unit Cost</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {acquisitions.map(a => (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{a.title}</td>
                    <td className="px-4 py-3 text-slate-500">{a.author || 'N/A'}</td>
                    <td className="px-4 py-3 font-bold">{a.quantity}</td>
                    <td className="px-4 py-3 font-mono font-bold">{formatCurrency(a.estimatedUnitCost)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-600 uppercase">
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Goods Receiving */}
      {activeTab === 'receiving' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Goods Receiving & Intake</h3>
            <button onClick={() => setShowReceivingModal(true)} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5">
              <Truck size={14} /> Intake Shipment
            </button>
          </div>
          <p className="text-xs text-slate-500">Scan delivery receipts and automatically generate accession barcode copies in live inventory.</p>
        </div>
      )}

      {/* TAB: Invoices */}
      {activeTab === 'invoices' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Invoices & 3-Way Match Verification</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Invoice Number</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Payment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {invoices.map(inv => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3 font-mono font-bold text-purple-600">{inv.invoiceNumber}</td>
                    <td className="px-4 py-3 font-bold">{inv.vendor}</td>
                    <td className="px-4 py-3 font-mono font-bold">{formatCurrency(inv.amount)}</td>
                    <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">{inv.status}</span></td>
                    <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-600 uppercase">{inv.paymentStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: CREATE BUDGET MODAL                                              */}
      {/* ========================================================================= */}
      {showCreateBudgetModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-5 my-8">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <DollarSign className="text-purple-600" size={20} /> Create Fiscal Acquisition Budget
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Setup fiscal year envelopes, currency, departmental allocations & approvals</p>
              </div>
              <button type="button" onClick={() => setShowCreateBudgetModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {budgetFormError && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle size={15} /> {budgetFormError}
              </div>
            )}

            <div className="space-y-4 text-xs">
              {/* Basic Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Budget Name *</label>
                  <input
                    type="text"
                    required
                    value={budgetForm.name}
                    onChange={(e) => setBudgetForm({ ...budgetForm, name: e.target.value })}
                    placeholder="e.g. Library Acquisition Budget 2026-27"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Budget Code *</label>
                  <input
                    type="text"
                    required
                    value={budgetForm.code}
                    onChange={(e) => setBudgetForm({ ...budgetForm, code: e.target.value })}
                    placeholder="ACQ-2026-27"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Fiscal Year *</label>
                  <select
                    value={budgetForm.fiscalYear}
                    onChange={(e) => setBudgetForm({ ...budgetForm, fiscalYear: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-bold"
                  >
                    <option value="2026-2027">2026–2027 (1 Apr 2026 – 31 Mar 2027)</option>
                    <option value="2025-2026">2025–2026</option>
                    <option value="2027-2028">2027–2028</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">Currency *</label>
                  <select
                    value={budgetForm.currency}
                    onChange={(e) => setBudgetForm({ ...budgetForm, currency: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-bold"
                  >
                    <option value="INR">INR (₹ Indian Rupee)</option>
                    <option value="USD">USD ($ US Dollar)</option>
                    <option value="EUR">EUR (€ Euro)</option>
                    <option value="GBP">GBP (£ British Pound)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1">Total Budget Amount *</label>
                  <input
                    type="number"
                    min="1"
                    step="100"
                    required
                    value={budgetForm.totalBudget}
                    onChange={(e) => setBudgetForm({ ...budgetForm, totalBudget: parseFloat(e.target.value) || 0 })}
                    placeholder="1000000"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono font-bold text-sm text-purple-600"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">Budget Type</label>
                  <select
                    value={budgetForm.budgetType}
                    onChange={(e) => setBudgetForm({ ...budgetForm, budgetType: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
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
                  <label className="block font-bold mb-1">Budget Scope</label>
                  <select
                    value={budgetForm.scope}
                    onChange={(e) => setBudgetForm({ ...budgetForm, scope: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-semibold"
                  >
                    <option value="tenant">Entire Tenant (Centralized)</option>
                    <option value="branch">Specific Branch</option>
                  </select>
                </div>

                {budgetForm.scope === 'branch' && (
                  <div>
                    <label className="block font-bold mb-1">Select Branch *</label>
                    <select
                      value={budgetForm.branchId}
                      onChange={(e) => setBudgetForm({ ...budgetForm, branchId: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
                    >
                      <option value="">Select Branch...</option>
                      {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold mb-1">Description / Fiscal Notes</label>
                <textarea
                  rows={2}
                  value={budgetForm.description}
                  onChange={(e) => setBudgetForm({ ...budgetForm, description: e.target.value })}
                  placeholder="Notes on allocation criteria, fiscal limits and departmental procurement guidelines..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
                />
              </div>

              {/* Live Allocation Computation Bar */}
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/40 space-y-2">
                <div className="flex justify-between items-center font-bold">
                  <span>Total Budget: {formatCurrency(budgetForm.totalBudget, budgetForm.currency)}</span>
                  <span className="text-purple-600">Allocated: {formatCurrency(currentTotalAllocated, budgetForm.currency)}</span>
                  <span className={currentUnallocated > 0 ? 'text-emerald-600' : 'text-slate-500'}>
                    Unallocated Reserve: {formatCurrency(currentUnallocated, budgetForm.currency)}
                  </span>
                </div>
                {/* Visual Progress Meter */}
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      currentTotalAllocated > (Number(budgetForm.totalBudget) || 0) ? 'bg-rose-500' : 'bg-purple-600'
                    }`}
                    style={{
                      width: `${Math.min(100, (currentTotalAllocated / (Number(budgetForm.totalBudget) || 1)) * 100)}%`
                    }}
                  />
                </div>
              </div>

              {/* Dynamic Category Allocations Table */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">Departmental & Category Allocations</h4>
                  <button
                    type="button"
                    onClick={handleAddAllocationRow}
                    className="px-3 py-1 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-purple-600 dark:text-purple-400 hover:bg-purple-50 flex items-center gap-1"
                  >
                    <Plus size={13} /> Add Category
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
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
                              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] font-semibold"
                            >
                              {STANDARD_CATEGORIES.map(c => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-2">
                            <input
                              type="number"
                              min="0"
                              value={alloc.allocatedAmount}
                              onChange={(e) => handleAllocationChange(idx, 'allocatedAmount', parseFloat(e.target.value) || 0)}
                              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] font-mono font-bold text-purple-600"
                            />
                          </td>
                          <td className="p-2">
                            <input
                              type="text"
                              value={alloc.description || ''}
                              onChange={(e) => handleAllocationChange(idx, 'description', e.target.value)}
                              placeholder="e.g. Reference & STEM titles"
                              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30]"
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

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowCreateBudgetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSubmittingBudget}
                  onClick={() => handleSaveBudget('draft')}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-300 transition-all"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={isSubmittingBudget}
                  onClick={() => handleSaveBudget('pending_approval')}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-1.5"
                >
                  <Send size={14} /> Submit for Approval
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: BUDGET DETAILS VIEW DRAWER                                       */}
      {/* ========================================================================= */}
      {selectedBudgetDetail && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-5 my-8">
            <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{selectedBudgetDetail.name}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    (selectedBudgetDetail.status || 'active') === 'active' ? 'bg-emerald-100 text-emerald-700' :
                    selectedBudgetDetail.status === 'pending_approval' ? 'bg-amber-100 text-amber-700' :
                    selectedBudgetDetail.status === 'draft' ? 'bg-slate-100 text-slate-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {(selectedBudgetDetail.status || 'active').replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Code: <span className="font-mono font-bold text-purple-600">{selectedBudgetDetail.code}</span> | Fiscal Year: <span className="font-bold">{selectedBudgetDetail.fiscalYear}</span> | Scope: <span className="capitalize">{selectedBudgetDetail.scope}</span>
                </p>
              </div>
              <button type="button" onClick={() => setSelectedBudgetDetail(null)} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            {/* Metric Overview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold text-slate-500 uppercase">Total Budget</p>
                <p className="text-sm font-extrabold font-mono text-slate-900 dark:text-white mt-0.5">{formatCurrency(selectedBudgetDetail.totalBudget, selectedBudgetDetail.currency)}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold text-purple-600 uppercase">Allocated</p>
                <p className="text-sm font-extrabold font-mono text-purple-600 mt-0.5">{formatCurrency(selectedBudgetDetail.allocatedAmount || selectedBudgetDetail.totalBudget, selectedBudgetDetail.currency)}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold text-indigo-600 uppercase">Committed</p>
                <p className="text-sm font-extrabold font-mono text-indigo-600 mt-0.5">{formatCurrency(selectedBudgetDetail.committedAmount, selectedBudgetDetail.currency)}</p>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
                <p className="text-[10px] font-bold text-amber-600 uppercase">Spent</p>
                <p className="text-sm font-extrabold font-mono text-amber-600 mt-0.5">{formatCurrency(selectedBudgetDetail.spentAmount, selectedBudgetDetail.currency)}</p>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40">
                <p className="text-[10px] font-bold text-emerald-600 uppercase">Available</p>
                <p className="text-sm font-extrabold font-mono text-emerald-600 mt-0.5">{formatCurrency(selectedBudgetDetail.availableAmount, selectedBudgetDetail.currency)}</p>
              </div>
            </div>

            {/* Category Allocations with Progress Bars */}
            <div className="space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">Category Allocation Utilization</h4>
              <div className="space-y-2.5">
                {(selectedBudgetDetail.allocations || []).map((a, i) => {
                  const alloc = Number(a.allocatedAmount) || 0;
                  const comm = Number(a.committedAmount) || 0;
                  const spent = Number(a.spentAmount) || 0;
                  const pct = alloc > 0 ? Math.min(100, Math.round(((comm + spent) / alloc) * 100)) : 0;

                  return (
                    <div key={i} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0b1329] space-y-1.5 text-xs">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900 dark:text-white">{a.category}</span>
                        <span className="font-mono text-slate-500">
                          {formatCurrency(comm + spent, selectedBudgetDetail.currency)} / {formatCurrency(alloc, selectedBudgetDetail.currency)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-purple-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rejection Reason Notice if any */}
            {selectedBudgetDetail.status === 'rejected' && selectedBudgetDetail.rejection_reason && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs">
                <p className="font-bold flex items-center gap-1.5"><AlertTriangle size={14} /> Rejection Reason:</p>
                <p className="mt-1">{selectedBudgetDetail.rejection_reason}</p>
              </div>
            )}

            {/* Linked Purchase Orders */}
            {selectedBudgetDetail.purchaseOrders && selectedBudgetDetail.purchaseOrders.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">Linked Purchase Orders</h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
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
                      {selectedBudgetDetail.purchaseOrders.map(p => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-mono font-bold text-purple-600">{p.poNumber}</td>
                          <td className="px-3 py-2 text-slate-600">{p.items}</td>
                          <td className="px-3 py-2 font-mono font-bold">{formatCurrency(p.amount, selectedBudgetDetail.currency)}</td>
                          <td className="px-3 py-2"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">{p.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Drawer Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedBudgetDetail(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Close View
              </button>

              <div className="flex items-center gap-2">
                {selectedBudgetDetail.status === 'draft' && (
                  <button
                    onClick={() => handleSubmitForApproval(selectedBudgetDetail.id)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 flex items-center gap-1.5"
                  >
                    <Send size={14} /> Submit for Approval
                  </button>
                )}

                {selectedBudgetDetail.status === 'pending_approval' && (
                  <>
                    <button
                      onClick={() => handleApproveBudget(selectedBudgetDetail.id)}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1.5"
                    >
                      <Check size={14} /> Approve Budget
                    </button>
                    <button
                      onClick={() => {
                        setRejectingBudgetId(selectedBudgetDetail.id);
                        setRejectionReason('');
                        setShowRejectModal(true);
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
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
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 hover:bg-purple-100"
                    >
                      Request Revision
                    </button>
                    <button
                      onClick={() => handleCloseBudget(selectedBudgetDetail.id)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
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

      {/* ========================================================================= */}
      {/* MODAL 3: REJECT BUDGET DIALOG                                             */}
      {/* ========================================================================= */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="text-rose-600" size={18} /> Reject Fiscal Budget
            </h3>
            <p className="text-xs text-slate-500">Please provide a formal rejection reason for the budget creator.</p>
            <div>
              <label className="block text-xs font-bold mb-1">Rejection Reason *</label>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Allocation for Digital Resources exceeds fiscal threshold limits..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button onClick={() => setShowRejectModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100">Cancel</button>
              <button onClick={handleConfirmReject} className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white hover:bg-rose-500">Confirm Rejection</button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: BUDGET REVISION DIALOG                                           */}
      {/* ========================================================================= */}
      {showRevisionModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="text-purple-600" size={18} /> Request Budget Revision
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">New Revised Total Budget *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={revisionAmount}
                  onChange={(e) => setRevisionAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Revision Justification Reason *</label>
                <textarea
                  rows={2}
                  required
                  value={revisionReason}
                  onChange={(e) => setRevisionReason(e.target.value)}
                  placeholder="e.g. Additional grant received for digital collections expansion..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button onClick={() => setShowRevisionModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100">Cancel</button>
              <button onClick={handleConfirmRevision} className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500">Record Revision</button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: DRAFT PURCHASE ORDER (WITH BUDGET SELECTION & VALIDATION)        */}
      {/* ========================================================================= */}
      {showPoModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form onSubmit={handlePoSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Draft Purchase Order</h3>
              <button type="button" onClick={() => setShowPoModal(false)} className="text-slate-400"><X size={18} /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Acquisition Items Description *</label>
                <input type="text" required value={poForm.items} onChange={(e) => setPoForm({ ...poForm, items: e.target.value })} placeholder="15x Computer Science Textbooks" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
              </div>

              <div>
                <label className="block font-bold mb-1">Select Active Budget (Fiscal Commitment)</label>
                <select
                  value={poForm.budgetId}
                  onChange={(e) => setPoForm({ ...poForm, budgetId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-semibold"
                >
                  <option value="">General Acquisition Envelope (Unlinked)</option>
                  {budgets.filter(b => b.status === 'active' || b.status === 'approved').map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code}) — Available: {formatCurrency(b.availableAmount, b.currency)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1">Budget Category</label>
                <select
                  value={poForm.budgetCategory}
                  onChange={(e) => setPoForm({ ...poForm, budgetCategory: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
                >
                  {STANDARD_CATEGORIES.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1">Total PO Amount *</label>
                <input type="number" min="1" required value={poForm.amount} onChange={(e) => setPoForm({ ...poForm, amount: parseFloat(e.target.value) || 0 })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-mono font-bold" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={() => setShowPoModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white">Approve & Send PO</button>
            </div>
          </form>
        </div>
      )}

      {/* Add Publisher Modal */}
      {showPubModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form onSubmit={handlePubSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Add Publisher / Supplier</h3>
              <button type="button" onClick={() => setShowPubModal(false)} className="text-slate-400"><X size={18} /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Publisher Name *</label>
                <input type="text" required value={pubForm.name} onChange={(e) => setPubForm({ ...pubForm, name: e.target.value })} placeholder="Pearson Education" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
              </div>
              <div>
                <label className="block font-bold mb-1">Contact Email</label>
                <input type="email" value={pubForm.email} onChange={(e) => setPubForm({ ...pubForm, email: e.target.value })} placeholder="orders@pearson.com" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={() => setShowPubModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white">Save Publisher</button>
            </div>
          </form>
        </div>
      )}

      {/* Acquisition Request Modal */}
      {showAcqModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form onSubmit={handleAcqSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Submit Material Request</h3>
              <button type="button" onClick={() => setShowAcqModal(false)} className="text-slate-400"><X size={18} /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Book Title *</label>
                <input type="text" required value={acqForm.title} onChange={(e) => setAcqForm({ ...acqForm, title: e.target.value })} placeholder="Clean Architecture" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
              </div>
              <div>
                <label className="block font-bold mb-1">Quantity</label>
                <input type="number" min="1" value={acqForm.quantity} onChange={(e) => setAcqForm({ ...acqForm, quantity: parseInt(e.target.value, 10) })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button type="button" onClick={() => setShowAcqModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white">Submit Request</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
