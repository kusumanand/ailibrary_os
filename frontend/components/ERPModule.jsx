'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  FileText,
  Building2,
  IndianRupee,
  Download,
  Printer,
  RefreshCw,
  AlertTriangle,
  Lock
} from 'lucide-react';
import { api, downloadCsv } from '../lib/api';
import { useBranch } from '../context/BranchContext';

// Simplified Modular Subcomponents
import ProcurementKpiCards from './erp/ProcurementKpiCards';
import VendorsTab from './erp/VendorsTab';
import VendorModal from './erp/VendorModal';
import PurchaseOrdersTab from './erp/PurchaseOrdersTab';
import PurchaseOrderModal from './erp/PurchaseOrderModal';
import PurchaseOrderViewModal from './erp/PurchaseOrderViewModal';
import ReceiveOrderModal from './erp/ReceiveOrderModal';
import BudgetTab from './erp/BudgetTab';
import BudgetModal from './erp/BudgetModal';

const PROCUREMENT_TABS = [
  { id: 'pos', label: 'Purchase Orders', icon: FileText },
  { id: 'vendors', label: 'Vendors & Suppliers', icon: Building2 },
  { id: 'budget', label: 'Procurement Budget', icon: IndianRupee }
];

export default function ERPModule({ activeTenant, activeRole }) {
  const { activeBranchId, isBranchLocked, activeBranchName, setActiveBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('pos');
  const [branchFilter, setBranchFilter] = useState('');

  const canManage = ['tenant_admin', 'super_admin', 'librarian'].includes((activeRole || '').toLowerCase());

  // Master Data
  const [dashboard, setDashboard] = useState(null);
  const [branches, setBranches] = useState([]);
  const [books, setBooks] = useState([]);
  const [shelves, setShelves] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Vendors state
  const [vendors, setVendors] = useState([]);
  const [vendorSearch, setVendorSearch] = useState('');
  const [vendorStatusFilter, setVendorStatusFilter] = useState('all');
  const [vendorPagination, setVendorPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isVendorsLoading, setIsVendorsLoading] = useState(false);

  // Purchase Orders state
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [poSearch, setPoSearch] = useState('');
  const [poStatusFilter, setPoStatusFilter] = useState('all');
  const [poPagination, setPoPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isPoLoading, setIsPoLoading] = useState(false);

  // Budget state
  const [budgetSummary, setBudgetSummary] = useState(null);
  const [isBudgetLoading, setIsBudgetLoading] = useState(false);

  // Modals state
  const [showVendorModal, setShowVendorModal] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [isSavingVendor, setIsSavingVendor] = useState(false);

  const [showPoModal, setShowPoModal] = useState(false);
  const [isSavingPo, setIsSavingPo] = useState(false);

  const [viewingPo, setViewingPo] = useState(null);

  const [receivingPo, setReceivingPo] = useState(null);
  const [isSubmittingReceiving, setIsSubmittingReceiving] = useState(false);

  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [isSavingBudget, setIsSavingBudget] = useState(false);

  useEffect(() => {
    setBranchFilter(activeBranchId || '');
  }, [activeBranchId]);

  const effectiveBranch = isBranchLocked ? (activeBranchId || '') : (branchFilter !== undefined ? branchFilter : (activeBranchId || ''));

  // Load master dropdown records
  const loadMasterData = useCallback(async () => {
    try {
      const [bRes, bookRes, shelfRes] = await Promise.allSettled([
        api.get('/branches'),
        api.get('/books'),
        api.get('/shelves')
      ]);

      if (bRes.status === 'fulfilled') {
        const data = Array.isArray(bRes.value) ? bRes.value : (bRes.value?.data || []);
        setBranches(data);
      }
      if (bookRes.status === 'fulfilled') {
        const data = Array.isArray(bookRes.value) ? bookRes.value : (bookRes.value?.data || []);
        setBooks(data);
      }
      if (shelfRes.status === 'fulfilled') {
        const data = Array.isArray(shelfRes.value) ? shelfRes.value : (shelfRes.value?.data || []);
        setShelves(data);
      }
    } catch (e) {
      console.error('Error loading procurement master dropdowns:', e);
    }
  }, []);

  // Fetch Dashboard KPIs
  const loadDashboard = useCallback(async () => {
    try {
      const query = effectiveBranch ? `?branchId=${effectiveBranch}` : '';
      const data = await api.get(`/erp/dashboard${query}`);
      setDashboard(data);
    } catch (err) {
      console.error('Failed to load procurement dashboard:', err);
    }
  }, [effectiveBranch]);

  // Fetch Vendors
  const loadVendors = useCallback(async () => {
    setIsVendorsLoading(true);
    try {
      const params = new URLSearchParams({
        page: vendorPagination.page,
        limit: vendorPagination.limit
      });
      if (vendorSearch.trim()) params.append('search', vendorSearch.trim());
      if (vendorStatusFilter && vendorStatusFilter !== 'all') params.append('status', vendorStatusFilter);

      const res = await api.get(`/erp/vendors?${params.toString()}`);
      if (res?.data && res?.pagination) {
        setVendors(res.data);
        setVendorPagination(res.pagination);
      } else if (Array.isArray(res)) {
        setVendors(res);
      }
    } catch (err) {
      console.error('Failed to load vendors:', err);
    } finally {
      setIsVendorsLoading(false);
    }
  }, [vendorPagination.page, vendorPagination.limit, vendorSearch, vendorStatusFilter]);

  // Fetch Purchase Orders
  const loadPurchaseOrders = useCallback(async () => {
    setIsPoLoading(true);
    try {
      const params = new URLSearchParams({
        page: poPagination.page,
        limit: poPagination.limit
      });
      if (effectiveBranch) params.append('branchId', effectiveBranch);
      if (poSearch.trim()) params.append('search', poSearch.trim());
      if (poStatusFilter && poStatusFilter !== 'all') params.append('status', poStatusFilter);

      const res = await api.get(`/erp/purchase-orders?${params.toString()}`);
      if (res?.data && res?.pagination) {
        setPurchaseOrders(res.data);
        setPoPagination(res.pagination);
      } else if (Array.isArray(res)) {
        setPurchaseOrders(res);
      }
    } catch (err) {
      console.error('Failed to load purchase orders:', err);
    } finally {
      setIsPoLoading(false);
    }
  }, [poPagination.page, poPagination.limit, effectiveBranch, poSearch, poStatusFilter]);

  // Fetch Budget
  const loadBudget = useCallback(async () => {
    setIsBudgetLoading(true);
    try {
      const query = effectiveBranch ? `?branchId=${effectiveBranch}` : '';
      const data = await api.get(`/erp/budgets/summary${query}`);
      setBudgetSummary(data);
    } catch (err) {
      console.error('Failed to load budget summary:', err);
    } finally {
      setIsBudgetLoading(false);
    }
  }, [effectiveBranch]);

  // Main init effect
  useEffect(() => {
    (async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        await Promise.all([
          loadMasterData(),
          loadDashboard(),
          loadPurchaseOrders(),
          loadVendors(),
          loadBudget()
        ]);
      } catch (err) {
        setLoadError(err.message || 'Failed to initialize procurement module');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [loadMasterData, loadDashboard, loadPurchaseOrders, loadVendors, loadBudget]);

  // Subscriptions when filters change
  useEffect(() => {
    if (activeTab === 'pos') loadPurchaseOrders();
  }, [activeTab, loadPurchaseOrders]);

  useEffect(() => {
    if (activeTab === 'vendors') loadVendors();
  }, [activeTab, loadVendors]);

  useEffect(() => {
    if (activeTab === 'budget') loadBudget();
  }, [activeTab, loadBudget]);

  const handleBranchChange = (newBranch) => {
    setBranchFilter(newBranch);
    if (!isBranchLocked && setActiveBranchId) {
      setActiveBranchId(newBranch);
    }
  };

  // Vendor Handlers
  const handleSaveVendor = async (form) => {
    setIsSavingVendor(true);
    try {
      if (editingVendor) {
        await api.put(`/erp/vendors/${editingVendor.id}`, form);
      } else {
        await api.post('/erp/vendors', form);
      }
      setShowVendorModal(false);
      setEditingVendor(null);
      await Promise.all([loadVendors(), loadDashboard()]);
    } catch (err) {
      alert(err.message || 'Failed to save vendor');
    } finally {
      setIsSavingVendor(false);
    }
  };

  const handleToggleVendorStatus = async (vendor) => {
    try {
      await api.put(`/erp/vendors/${vendor.id}`, { isActive: !vendor.isActive });
      await Promise.all([loadVendors(), loadDashboard()]);
    } catch (err) {
      alert(err.message || 'Failed to update vendor status');
    }
  };

  const handleDeleteVendor = async (vendor) => {
    if (!confirm(`Are you sure you want to delete vendor "${vendor.name}"?`)) return;
    try {
      await api.delete(`/erp/vendors/${vendor.id}`);
      await Promise.all([loadVendors(), loadDashboard()]);
    } catch (err) {
      alert(err.message || 'Failed to delete vendor');
    }
  };

  // PO Handlers
  const handleSavePo = async (formData) => {
    setIsSavingPo(true);
    try {
      await api.post('/erp/purchase-orders', formData);
      setShowPoModal(false);
      await Promise.all([loadPurchaseOrders(), loadDashboard(), loadBudget()]);
    } catch (err) {
      alert(err.message || 'Failed to create purchase order');
    } finally {
      setIsSavingPo(false);
    }
  };

  const handlePoStatusChange = async (poId, newStatus) => {
    try {
      await api.patch(`/erp/purchase-orders/${poId}/status`, { status: newStatus });
      await Promise.all([loadPurchaseOrders(), loadDashboard(), loadBudget()]);
    } catch (err) {
      alert(err.message || 'Failed to update order status');
    }
  };

  const handleReceiveConfirm = async (receiveData) => {
    setIsSubmittingReceiving(true);
    try {
      await api.post(`/erp/purchase-orders/${receiveData.poId}/receive`, receiveData);
      setReceivingPo(null);
      await Promise.all([loadPurchaseOrders(), loadDashboard(), loadBudget()]);
      alert('Books received successfully! Physical copies recorded in live inventory.');
    } catch (err) {
      alert(err.message || 'Failed to process receiving');
    } finally {
      setIsSubmittingReceiving(false);
    }
  };

  // Budget Handler
  const handleSaveBudget = async (budgetData) => {
    setIsSavingBudget(true);
    try {
      await api.put('/erp/budgets/quick-update', budgetData);
      setShowBudgetModal(false);
      await Promise.all([loadBudget(), loadDashboard()]);
    } catch (err) {
      alert(err.message || 'Failed to update budget');
    } finally {
      setIsSavingBudget(false);
    }
  };

  // Export CSV
  const handleExportCsv = async () => {
    try {
      await downloadCsv('/erp/export/csv', `library_procurement_orders_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      alert(err.message || 'Failed to export procurement CSV');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-20 bg-slate-100 dark:bg-[#111a30] rounded-2xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-100 dark:bg-[#111a30] rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-slate-100 dark:bg-[#111a30] rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-8 bg-white dark:bg-[#111a30] rounded-2xl border border-rose-200 dark:border-rose-900/30 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle size={24} />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Unable to Load Procurement Module</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">{loadError}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5 transition"
        >
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs print:hidden">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ShoppingBag className="text-purple-600 dark:text-purple-400" size={24} />
            Vendors, Purchase Orders & Budget
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Library book purchasing, supplier management, order receiving, and fiscal budget tracking
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          {/* Branch Selector */}
          {isBranchLocked ? (
            <div className="h-9 px-3 rounded-xl text-xs border border-purple-200 dark:border-purple-900/40 bg-purple-500/10 font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5 whitespace-nowrap">
              <Lock size={12} /> {activeBranchName}
            </div>
          ) : branches.length > 1 ? (
            <select
              value={effectiveBranch}
              onChange={(e) => handleBranchChange(e.target.value)}
              className="h-9 px-3 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
            >
              <option value="">All Branches</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          ) : null}

          {/* Print Button */}
          <button
            onClick={() => window.print()}
            title="Print Procurement Report"
            className="h-9 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer"
          >
            <Printer size={14} /> Print
          </button>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Top Real-Time KPI Cards */}
      <ProcurementKpiCards dashboard={dashboard} currencySymbol="₹" />

      {/* Navigation Tabs Bar */}
      <div className="flex items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold shadow-xs overflow-x-auto print:hidden">
        {PROCUREMENT_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 shrink-0 cursor-pointer ${activeTab === t.id ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab View */}
      {activeTab === 'pos' && (
        <PurchaseOrdersTab
          purchaseOrders={purchaseOrders}
          isLoading={isPoLoading}
          search={poSearch}
          setSearch={setPoSearch}
          statusFilter={poStatusFilter}
          setStatusFilter={setPoStatusFilter}
          pagination={poPagination}
          onPageChange={(page) => setPoPagination(prev => ({ ...prev, page }))}
          onCreatePo={() => setShowPoModal(true)}
          onViewPo={(po) => setViewingPo(po)}
          onReceivePo={(po) => setReceivingPo(po)}
          onStatusChange={handlePoStatusChange}
          canManage={canManage}
          currencySymbol="₹"
        />
      )}

      {activeTab === 'vendors' && (
        <VendorsTab
          vendors={vendors}
          isLoading={isVendorsLoading}
          search={vendorSearch}
          setSearch={setVendorSearch}
          statusFilter={vendorStatusFilter}
          setStatusFilter={setVendorStatusFilter}
          pagination={vendorPagination}
          onPageChange={(page) => setVendorPagination(prev => ({ ...prev, page }))}
          onAddVendor={() => {
            setEditingVendor(null);
            setShowVendorModal(true);
          }}
          onEditVendor={(v) => {
            setEditingVendor(v);
            setShowVendorModal(true);
          }}
          onDeleteVendor={handleDeleteVendor}
          onToggleStatus={handleToggleVendorStatus}
          canManage={canManage}
        />
      )}

      {activeTab === 'budget' && (
        <BudgetTab
          budgetSummary={budgetSummary}
          recentPos={purchaseOrders}
          isLoading={isBudgetLoading}
          onEditBudget={() => setShowBudgetModal(true)}
          canManage={canManage}
          currencySymbol="₹"
        />
      )}

      {/* Modals */}
      <VendorModal
        isOpen={showVendorModal}
        onClose={() => {
          setShowVendorModal(false);
          setEditingVendor(null);
        }}
        vendor={editingVendor}
        onSave={handleSaveVendor}
        isSaving={isSavingVendor}
      />

      <PurchaseOrderModal
        isOpen={showPoModal}
        onClose={() => setShowPoModal(false)}
        vendors={vendors}
        books={books}
        branches={branches}
        activeBranchId={effectiveBranch}
        onSave={handleSavePo}
        isSaving={isSavingPo}
        currencySymbol="₹"
      />

      <PurchaseOrderViewModal
        isOpen={Boolean(viewingPo)}
        onClose={() => setViewingPo(null)}
        po={viewingPo}
        currencySymbol="₹"
      />

      <ReceiveOrderModal
        isOpen={Boolean(receivingPo)}
        onClose={() => setReceivingPo(null)}
        po={receivingPo}
        shelves={shelves}
        branches={branches}
        onConfirm={handleReceiveConfirm}
        isSubmitting={isSubmittingReceiving}
      />

      <BudgetModal
        isOpen={showBudgetModal}
        onClose={() => setShowBudgetModal(false)}
        budget={budgetSummary}
        onSave={handleSaveBudget}
        isSaving={isSavingBudget}
        currencySymbol="₹"
      />
    </div>
  );
}
