'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { api, downloadCsv } from '../lib/api';
import BranchMetricsCards from './branches/BranchMetricsCards';
import BranchDirectoryTab from './branches/BranchDirectoryTab';
import BranchTransfersTab from './branches/BranchTransfersTab';
import BranchComparisonTab from './branches/BranchComparisonTab';
import BranchProfileDrawer from './branches/BranchProfileDrawer';
import BranchFormModal from './branches/BranchFormModal';
import BranchTransferModal from './branches/BranchTransferModal';

const BRANCH_TYPES = [
  { value: 'academic', label: 'Academic / Campus Branch' },
  { value: 'public', label: 'Public Library Branch' },
  { value: 'main', label: 'Central Main Library' },
  { value: 'community', label: 'Community Learning Center' },
  { value: 'digital', label: 'Digital Resource Center' }
];

/**
 * BranchesModule
 * Single Responsibility: Coordinator orchestrating branch state, network operations, and modular views.
 */
export default function BranchesModule({ branches = [], refetchBranches, activeTenant }) {
  const [activeTab, setActiveTab] = useState('directory'); // directory, transfers, comparison

  const [stats, setStats] = useState({
    totalBranches: 0,
    activeBranches: 0,
    totalCopies: 0,
    activeLoans: 0,
    totalMembers: 0,
    pendingTransfers: 0
  });

  const [branchList, setBranchList] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Drawers
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [profileBranch, setProfileBranch] = useState(null);

  // Forms State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    contactPhone: '',
    city: '',
    state: '',
    pincode: '',
    branchType: 'academic',
    managerId: '',
    operatingHours: '09:00 AM - 06:00 PM'
  });
  const [transferForm, setTransferForm] = useState({ copyBarcode: '', toBranchId: '', reason: '' });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const maxBranches = activeTenant?.tier === 'basic' ? 1 : activeTenant?.tier === 'standard' ? 5 : 'Unlimited';

  // Fetch Dashboard Stats & Master Staff
  const loadOptionsAndStats = useCallback(async () => {
    try {
      const [statsData, staffData] = await Promise.all([
        api.get('/branches/dashboard').catch(() => null),
        api.get('/staff').catch(() => [])
      ]);
      if (statsData) setStats(statsData);
      const staffArr = Array.isArray(staffData?.data) ? staffData.data : Array.isArray(staffData) ? staffData : [];
      setStaffList(staffArr);
    } catch (err) {
      console.error('Failed loading branch options:', err);
    }
  }, []);

  // Fetch Branch Directory
  const loadBranches = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const queryParams = new URLSearchParams();
      if (searchQuery) queryParams.append('search', searchQuery);

      const res = await api.get(`/branches?${queryParams.toString()}`);
      if (Array.isArray(res)) {
        setBranchList(res);
      }
    } catch (err) {
      setError(err.message || 'Failed to load branch directory');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery]);

  // Fetch Cross-Branch Transfers
  const loadTransfers = useCallback(async () => {
    try {
      const res = await api.get('/branches/transfers');
      if (Array.isArray(res)) setTransfers(res);
    } catch (err) {
      console.error('Failed loading book transfers:', err);
    }
  }, []);

  useEffect(() => {
    loadOptionsAndStats();
  }, [loadOptionsAndStats]);

  useEffect(() => {
    if (activeTab === 'directory' || activeTab === 'comparison') loadBranches();
    if (activeTab === 'transfers') loadTransfers();
  }, [activeTab, loadBranches, loadTransfers]);

  // Open Single Branch Overview Drawer
  const handleOpenProfile = async (branchId) => {
    try {
      const data = await api.get(`/branches/${branchId}`);
      setProfileBranch(data);
    } catch (err) {
      alert(err.message || 'Failed to load branch details');
    }
  };

  const resetBranchForm = () => {
    setFormData({
      name: '',
      code: '',
      address: '',
      contactPhone: '',
      city: '',
      state: '',
      pincode: '',
      branchType: 'academic',
      managerId: '',
      operatingHours: '09:00 AM - 06:00 PM'
    });
    setFormError('');
  };

  const resetTransferForm = () => {
    setTransferForm({ copyBarcode: '', toBranchId: '', reason: '' });
    setFormError('');
  };

  // Create Branch Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await api.post('/branches', formData);
      resetBranchForm();
      setShowAddModal(false);
      await loadOptionsAndStats();
      await loadBranches();
      if (refetchBranches) await refetchBranches();
    } catch (err) {
      setFormError(err.message || 'Failed to create branch');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Branch Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingBranch) return;
    setFormError('');
    setIsSubmitting(true);
    try {
      await api.put(`/branches/${editingBranch.id}`, formData);
      setEditingBranch(null);
      await loadBranches();
      if (refetchBranches) await refetchBranches();
      if (profileBranch?.id === editingBranch.id) {
        handleOpenProfile(editingBranch.id);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to update branch');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Deactivate Branch
  const handleDeactivate = async (branch) => {
    if (!window.confirm(`Deactivate branch "${branch.name}"? Ensure staff & copies are reassigned first.`)) return;
    try {
      await api.del(`/branches/${branch.id}`);
      await loadOptionsAndStats();
      await loadBranches();
      if (refetchBranches) await refetchBranches();
    } catch (err) {
      alert(err.message || 'Failed to deactivate branch');
    }
  };

  // Create Transfer Submit
  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await api.post('/branches/transfers', transferForm);
      resetTransferForm();
      setShowTransferModal(false);
      await loadOptionsAndStats();
      if (activeTab === 'transfers') loadTransfers();
      alert('Book copy transfer requested successfully!');
    } catch (err) {
      setFormError(err.message || 'Failed to request copy transfer');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Change Transfer Status
  const handleTransferStatusChange = async (transferId, status) => {
    try {
      await api.post(`/branches/transfers/${transferId}/status`, { status });
      await loadOptionsAndStats();
      await loadTransfers();
      alert(`Transfer status updated to ${status}!`);
    } catch (err) {
      alert(err.message || 'Failed to update transfer status');
    }
  };

  // Export CSV Trigger
  const handleExportCsv = async () => {
    try {
      await downloadCsv('/branches/export/csv', `branches_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      alert(err.message || 'Failed to export branches CSV');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner, KPIs & Tab Switcher */}
      <BranchMetricsCards
        activeTenant={activeTenant}
        branchCount={branchList.length}
        maxBranches={maxBranches}
        stats={stats}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onExportCsv={handleExportCsv}
        onOpenTransferModal={() => {
          resetTransferForm();
          setShowTransferModal(true);
        }}
        onOpenAddModal={() => {
          resetBranchForm();
          setShowAddModal(true);
        }}
      />

      {/* Error Message */}
      {error && (
        <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200">
          {error}
        </div>
      )}

      {/* TAB 1: Branch Directory */}
      {activeTab === 'directory' && (
        <BranchDirectoryTab
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isLoading={isLoading}
          branchList={branchList}
          onOpenProfile={handleOpenProfile}
          onEditBranch={(branch) => {
            setEditingBranch(branch);
            setFormData({ ...branch, contactPhone: branch.contactPhone || '' });
          }}
          onDeactivateBranch={handleDeactivate}
        />
      )}

      {/* TAB 2: Cross-Branch Transfers */}
      {activeTab === 'transfers' && (
        <BranchTransfersTab
          transfers={transfers}
          onOpenTransferModal={() => {
            resetTransferForm();
            setShowTransferModal(true);
          }}
          onTransferStatusChange={handleTransferStatusChange}
        />
      )}

      {/* TAB 3: Branch Comparison Matrix */}
      {activeTab === 'comparison' && (
        <BranchComparisonTab branchList={branchList} />
      )}

      {/* Profile Overview Drawer */}
      <BranchProfileDrawer
        profileBranch={profileBranch}
        onClose={() => setProfileBranch(null)}
      />

      {/* Add / Edit Branch Modal */}
      <BranchFormModal
        isOpen={showAddModal || Boolean(editingBranch)}
        isEdit={Boolean(editingBranch)}
        formData={formData}
        setFormData={setFormData}
        branchTypes={BRANCH_TYPES}
        staffList={staffList}
        formError={formError}
        isSubmitting={isSubmitting}
        onSubmit={showAddModal ? handleAddSubmit : handleEditSubmit}
        onClose={() => {
          resetBranchForm();
          setShowAddModal(false);
          setEditingBranch(null);
        }}
      />

      {/* Book Copy Transfer Modal */}
      <BranchTransferModal
        isOpen={showTransferModal}
        transferForm={transferForm}
        setTransferForm={setTransferForm}
        branchList={branchList}
        formError={formError}
        isSubmitting={isSubmitting}
        onSubmit={handleTransferSubmit}
        onClose={() => {
          resetTransferForm();
          setShowTransferModal(false);
        }}
      />
    </div>
  );
}
