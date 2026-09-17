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
import { api, downloadCsv } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import BudgetAllocationTab from './erp/BudgetAllocationTab';
import ErpMetricsCards from './erp/ErpMetricsCards';
import ErpOverviewTab from './erp/ErpOverviewTab';
import ErpPurchaseOrdersTab from './erp/ErpPurchaseOrdersTab';
import ErpPublishersTab from './erp/ErpPublishersTab';
import ErpAcquisitionsTab from './erp/ErpAcquisitionsTab';
import ErpReceivingTab from './erp/ErpReceivingTab';
import ErpInvoicesTab from './erp/ErpInvoicesTab';
import ErpPurchaseOrderModal from './erp/ErpPurchaseOrderModal';
import ErpPublisherModal from './erp/ErpPublisherModal';
import ErpAcquisitionModal from './erp/ErpAcquisitionModal';
import ErpReceivingModal from './erp/ErpReceivingModal';
import ErpBudgetModals from './erp/ErpBudgetModals';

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
  const { activeBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('overview');

  const canManage = ['tenant_admin', 'super_admin', 'librarian'].includes((activeRole || '').toLowerCase());

  const [dashboard, setDashboard] = useState(null);
  const [publishers, setPublishers] = useState([]);
  const [acquisitions, setAcquisitions] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [branches, setBranches] = useState([]);
  const [books, setBooks] = useState([]);
  const [shelves, setShelves] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingReceiving, setIsSubmittingReceiving] = useState(false);
  const [error, setError] = useState('');

  // Server-side pagination state for Purchase Orders
  const [poPagination, setPoPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [poSearch, setPoSearch] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState('');
  const [isPoLoading, setIsPoLoading] = useState(false);

  // Server-side pagination state for Publisher Directory
  const [pubPagination, setPubPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [pubSearch, setPubSearch] = useState('');
  const [isPubLoading, setIsPubLoading] = useState(false);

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

  // Server-side Purchase Orders fetching
  const loadPurchaseOrders = async (
    page = poPagination.page,
    limit = poPagination.limit,
    search = poSearch,
    status = poStatusFilter
  ) => {
    setIsPoLoading(true);
    try {
      const branchParam = activeBranchId ? `&branchId=${activeBranchId}` : '';
      const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';
      const statusParam = status ? `&status=${encodeURIComponent(status)}` : '';
      const res = await api.get(
        `/erp/purchase-orders?paginate=true&page=${page}&limit=${limit}${searchParam}${statusParam}${branchParam}`
      );
      if (res && res.data) {
        setPurchaseOrders(res.data);
        setPoPagination(res.pagination || { page, limit, total: res.data.length, totalPages: 1 });
      } else if (Array.isArray(res)) {
        setPurchaseOrders(res);
        setPoPagination({ page: 1, limit, total: res.length, totalPages: 1 });
      }
    } catch (err) {
      console.error('Failed loading purchase orders:', err);
    } finally {
      setIsPoLoading(false);
    }
  };

  // Server-side Publishers fetching
  const loadPublishers = async (
    page = pubPagination.page,
    limit = pubPagination.limit,
    search = pubSearch
  ) => {
    setIsPubLoading(true);
    try {
      const searchParam = search ? `&search=${encodeURIComponent(search)}` : '';
      const res = await api.get(
        `/erp/publishers?paginate=true&page=${page}&limit=${limit}${searchParam}`
      );
      if (res && res.data) {
        setPublishers(res.data);
        setPubPagination(res.pagination || { page, limit, total: res.data.length, totalPages: 1 });
      } else if (Array.isArray(res)) {
        setPublishers(res);
        setPubPagination({ page: 1, limit, total: res.length, totalPages: 1 });
      }
    } catch (err) {
      console.error('Failed loading publishers:', err);
    } finally {
      setIsPubLoading(false);
    }
  };

  // PO Handlers for Pagination & Filtering
  const handlePoPageChange = (newPage) => {
    loadPurchaseOrders(newPage, poPagination.limit, poSearch, poStatusFilter);
  };

  const handlePoLimitChange = (newLimit) => {
    loadPurchaseOrders(1, newLimit, poSearch, poStatusFilter);
  };

  const handlePoSearchChange = (newSearch) => {
    setPoSearch(newSearch);
    loadPurchaseOrders(1, poPagination.limit, newSearch, poStatusFilter);
  };

  const handlePoStatusFilterChange = (newStatus) => {
    setPoStatusFilter(newStatus);
    loadPurchaseOrders(1, poPagination.limit, poSearch, newStatus);
  };

  // Publisher Handlers for Pagination & Filtering
  const handlePubPageChange = (newPage) => {
    loadPublishers(newPage, pubPagination.limit, pubSearch);
  };

  const handlePubLimitChange = (newLimit) => {
    loadPublishers(1, newLimit, pubSearch);
  };

  const handlePubSearchChange = (newSearch) => {
    setPubSearch(newSearch);
    loadPublishers(1, pubPagination.limit, newSearch);
  };

  // Fetch Dashboard & ERP Data
  const loadDashboard = async () => {
    setIsLoading(true);
    try {
      const branchParam = activeBranchId ? `?branchId=${activeBranchId}` : '';
      const [dashRes, acqRes, bRes, invRes, brRes, booksRes, shelvesRes] = await Promise.all([
        api.get(`/erp/dashboard${branchParam}`).catch(() => null),
        api.get(`/erp/acquisitions${branchParam}`).catch(() => []),
        api.get(`/erp/budgets${branchParam}`).catch(() => []),
        api.get(`/erp/invoices${branchParam}`).catch(() => []),
        api.get('/branches').catch(() => []),
        api.get('/books').catch(() => []),
        api.get('/shelves').catch(() => [])
      ]);

      if (dashRes) setDashboard(dashRes);
      if (Array.isArray(acqRes)) setAcquisitions(acqRes);
      if (Array.isArray(bRes)) setBudgets(bRes);
      if (Array.isArray(invRes)) setInvoices(invRes);
      if (Array.isArray(brRes)) setBranches(brRes);

      if (booksRes && Array.isArray(booksRes.data)) setBooks(booksRes.data);
      else if (Array.isArray(booksRes)) setBooks(booksRes);

      if (shelvesRes && Array.isArray(shelvesRes.data)) setShelves(shelvesRes.data);
      else if (Array.isArray(shelvesRes)) setShelves(shelvesRes);

      if (activeBranchId) {
        setBudgetForm(prev => ({ ...prev, branchId: activeBranchId, scope: 'branch' }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load ERP metrics');
    } finally {
      setIsLoading(false);
    }

    // Load server-side paginated tables
    loadPurchaseOrders(1, poPagination.limit, poSearch, poStatusFilter);
    loadPublishers(1, pubPagination.limit, pubSearch);
  };

  useEffect(() => {
    loadDashboard();
  }, [activeBranchId]);

  const fetchBudgets = async () => {
    try {
      const bRes = await api.get('/erp/budgets').catch(() => []);
      if (Array.isArray(bRes)) setBudgets(bRes);
    } catch (err) {
      console.error('Failed loading budgets:', err);
    }
  };

  const handleSubmitBudget = async (budgetId) => {
    try {
      await api.post(`/erp/budgets/${budgetId}/submit`);
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed submitting budget');
    }
  };

  const handleRejectBudget = async (budgetId, reason = 'Budget rejected by administrator') => {
    try {
      await api.post(`/erp/budgets/${budgetId}/reject`, { reason });
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed rejecting budget');
    }
  };

  const handleReviseBudget = async (budgetId, revisedAmount, reason = 'Budget revision requested') => {
    try {
      await api.post(`/erp/budgets/${budgetId}/revise`, { revisedAmount, reason });
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed revising budget');
    }
  };

  // Format currency helpers
  const formatCurrency = (val, cur = 'INR') => {
    const sym = CURRENCY_SYMBOLS[cur] || '₹';
    const num = Number(val) || 0;
    if (cur === 'INR') {
      return `${sym}${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    }
    return `${sym}${num.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  };

  const resetPubForm = () => {
    setPubForm({ name: '', code: '', contactPerson: '', email: '', phone: '', address: '', paymentTerms: 'Net 30' });
  };

  const resetAcqForm = () => {
    setAcqForm({ title: '', author: '', isbn: '', publisher: '', quantity: 1, estimatedUnitCost: 50 });
  };

  const resetPoForm = () => {
    setPoForm({ items: '', amount: 1500, vendorId: '', budgetId: '', budgetCategory: 'Book Acquisition' });
  };

  const resetRecForm = () => {
    setRecForm({ poId: '', bookId: '', barcode: '', receivedQuantity: 1 });
  };

  const resetBudgetForm = () => {
    setBudgetForm({
      name: 'Library Acquisition Budget 2026-27',
      code: 'ACQ-2026-27',
      fiscalYear: '2026-2027',
      budgetType: 'Annual Acquisition',
      currency: 'INR',
      totalBudget: 1000000,
      scope: activeBranchId ? 'branch' : 'tenant',
      branchId: activeBranchId || '',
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
    setBudgetFormError('');
  };

  // Handlers
  const handlePubSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/erp/publishers', pubForm);
      resetPubForm();
      setShowPubModal(false);
      await loadPublishers(pubPagination.page, pubPagination.limit, pubSearch);
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed adding publisher');
    }
  };

  const handleAcqSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/erp/acquisitions', acqForm);
      resetAcqForm();
      setShowAcqModal(false);
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed creating acquisition request');
    }
  };

  const handlePoSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/erp/purchase-orders', poForm);
      resetPoForm();
      setShowPoModal(false);
      await loadPurchaseOrders(poPagination.page, poPagination.limit, poSearch, poStatusFilter);
      await loadDashboard();
    } catch (err) {
      alert(err.message || 'Failed creating purchase order');
    }
  };

  const handleReceivingSubmit = async (e) => {
    e.preventDefault();
    setIsSubmittingReceiving(true);
    try {
      await api.post('/erp/receiving', recForm);
      resetRecForm();
      setShowReceivingModal(false);
      await loadDashboard();
      alert('Shipment received & copy added to live inventory!');
    } catch (err) {
      alert(err.message || 'Failed receiving shipment');
    } finally {
      setIsSubmittingReceiving(false);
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

  const handleExportCsv = async () => {
    try {
      await downloadCsv('/erp/export/csv', `erp_procurement_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      alert(err.message || 'Failed to export ERP CSV');
    }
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
      {/* Header, Metric KPI Cards, and Tab Switcher (Extracted for strict SRP) */}
      <ErpMetricsCards
        dashboard={dashboard}
        publishers={publishers}
        purchaseOrders={purchaseOrders}
        acquisitions={acquisitions}
        totalApprovedBudget={totalApprovedBudget}
        totalCommittedAmount={totalCommittedAmount}
        totalAvailableAmount={totalAvailableAmount}
        formatCurrency={formatCurrency}
        onOpenPoModal={() => setShowPoModal(true)}
        onExportCsv={handleExportCsv}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        tabs={ERP_TABS}
      />

      {/* TAB 1: Overview (Extracted for strict SRP) */}
      {activeTab === 'overview' && (
        <ErpOverviewTab
          purchaseOrders={purchaseOrders}
          formatCurrency={formatCurrency}
          onOpenPoModal={() => setShowPoModal(true)}
        />
      )}

      {/* TAB 2: Fiscal Acquisition Budgets (Extracted for strict SRP) */}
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
          onOpenDetail={(budget) => setSelectedBudgetDetail(budget)}
          onOpenCreateModal={() => {
            resetBudgetForm();
            setShowCreateBudgetModal(true);
          }}
        />
      )}

      {/* TAB 3: Purchase Orders (Extracted for strict SRP) */}
      {activeTab === 'pos' && (
        <ErpPurchaseOrdersTab
          purchaseOrders={purchaseOrders}
          pagination={poPagination}
          onPageChange={handlePoPageChange}
          onLimitChange={handlePoLimitChange}
          search={poSearch}
          onSearchChange={handlePoSearchChange}
          statusFilter={poStatusFilter}
          onStatusFilterChange={handlePoStatusFilterChange}
          isLoading={isPoLoading}
          formatCurrency={formatCurrency}
          onOpenPoModal={() => {
            resetPoForm();
            setShowPoModal(true);
          }}
        />
      )}

      {/* TAB 4: Publisher Directory (Extracted for strict SRP) */}
      {activeTab === 'publishers' && (
        <ErpPublishersTab
          publishers={publishers}
          pagination={pubPagination}
          onPageChange={handlePubPageChange}
          onLimitChange={handlePubLimitChange}
          search={pubSearch}
          onSearchChange={handlePubSearchChange}
          isLoading={isPubLoading}
          onOpenPubModal={() => {
            resetPubForm();
            setShowPubModal(true);
          }}
        />
      )}

      {/* TAB 5: Acquisition Requests (Extracted for strict SRP) */}
      {activeTab === 'acquisitions' && (
        <ErpAcquisitionsTab
          acquisitions={acquisitions}
          formatCurrency={formatCurrency}
          onOpenAcqModal={() => {
            resetAcqForm();
            setShowAcqModal(true);
          }}
        />
      )}

      {/* TAB 6: Goods Receiving (Extracted for strict SRP) */}
      {activeTab === 'receiving' && (
        <ErpReceivingTab
          purchaseOrders={purchaseOrders}
          onOpenReceivingModal={() => {
            resetRecForm();
            setShowReceivingModal(true);
          }}
          onIntakePo={(po) => {
            resetRecForm();
            setRecForm((prev) => ({ ...prev, poId: po.id }));
            setShowReceivingModal(true);
          }}
        />
      )}

      {/* TAB 7: Invoices & 3-Way Match (Extracted for strict SRP) */}
      {activeTab === 'invoices' && (
        <ErpInvoicesTab
          invoices={invoices}
          formatCurrency={formatCurrency}
        />
      )}

      {/* Budget Action Modals (Extracted for strict SRP) */}
      <ErpBudgetModals
        showCreateBudgetModal={showCreateBudgetModal}
        setShowCreateBudgetModal={(val) => {
          if (!val) resetBudgetForm();
          setShowCreateBudgetModal(val);
        }}
        budgetForm={budgetForm}
        setBudgetForm={setBudgetForm}
        budgetFormError={budgetFormError}
        branches={branches}
        standardCategories={STANDARD_CATEGORIES}
        currentTotalAllocated={currentTotalAllocated}
        currentUnallocated={currentUnallocated}
        handleAddAllocationRow={handleAddAllocationRow}
        handleRemoveAllocationRow={handleRemoveAllocationRow}
        handleAllocationChange={handleAllocationChange}
        isSubmittingBudget={isSubmittingBudget}
        handleSaveBudget={handleSaveBudget}
        selectedBudgetDetail={selectedBudgetDetail}
        setSelectedBudgetDetail={setSelectedBudgetDetail}
        handleSubmitForApproval={handleSubmitForApproval}
        handleApproveBudget={handleApproveBudget}
        handleCloseBudget={handleCloseBudget}
        setRejectingBudgetId={setRejectingBudgetId}
        setShowRejectModal={setShowRejectModal}
        setRevisionAmount={setRevisionAmount}
        setRevisionReason={setRevisionReason}
        setShowRevisionModal={setShowRevisionModal}
        showRejectModal={showRejectModal}
        rejectionReason={rejectionReason}
        setRejectionReason={setRejectionReason}
        handleConfirmReject={handleConfirmReject}
        showRevisionModal={showRevisionModal}
        revisionAmount={revisionAmount}
        revisionReason={revisionReason}
        handleConfirmRevision={handleConfirmRevision}
        formatCurrency={formatCurrency}
      />

      {/* Draft Purchase Order Modal (Extracted for strict SRP) */}
      <ErpPurchaseOrderModal
        isOpen={showPoModal}
        onClose={() => {
          resetPoForm();
          setShowPoModal(false);
        }}
        poForm={poForm}
        setPoForm={setPoForm}
        budgets={budgets}
        standardCategories={STANDARD_CATEGORIES}
        formatCurrency={formatCurrency}
        onSubmit={handlePoSubmit}
      />

      {/* Add Publisher Modal (Extracted for strict SRP) */}
      <ErpPublisherModal
        isOpen={showPubModal}
        onClose={() => {
          resetPubForm();
          setShowPubModal(false);
        }}
        pubForm={pubForm}
        setPubForm={setPubForm}
        onSubmit={handlePubSubmit}
      />

      {/* Acquisition Request Modal (Extracted for strict SRP) */}
      <ErpAcquisitionModal
        isOpen={showAcqModal}
        onClose={() => {
          resetAcqForm();
          setShowAcqModal(false);
        }}
        acqForm={acqForm}
        setAcqForm={setAcqForm}
        onSubmit={handleAcqSubmit}
      />

      {/* Goods Receiving & Intake Modal (Extracted for strict SRP) */}
      <ErpReceivingModal
        isOpen={showReceivingModal}
        onClose={() => {
          resetRecForm();
          setShowReceivingModal(false);
        }}
        recForm={recForm}
        setRecForm={setRecForm}
        purchaseOrders={purchaseOrders}
        books={books}
        branches={branches}
        shelves={shelves}
        onSubmit={handleReceivingSubmit}
        isSubmitting={isSubmittingReceiving}
      />
    </div>
  );
}
