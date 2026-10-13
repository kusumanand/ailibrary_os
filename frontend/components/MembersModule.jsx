'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  RefreshCw,
  QrCode,
  CreditCard,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Pencil,
  Trash2,
  ShieldAlert,
  FileSpreadsheet,
  Download,
  Upload,
  Printer,
  ChevronLeft,
  ChevronRight,
  X,
  FileText,
  IndianRupee,
  UserCheck,
  UserX,
  Info,
  Mail
} from 'lucide-react';

import { checkTabAccess } from '../lib/rbac-config';
import { api, downloadCsv } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import MemberMetricsCards from './members/MemberMetricsCards';
import MemberTable from './members/MemberTable';
import MemberProfileDrawer from './members/MemberProfileDrawer';
import MemberCardModal from './members/MemberCardModal';
import MemberFormModal from './members/MemberFormModal';
import MemberImportModal from './members/MemberImportModal';
import MemberSuspendModal from './members/MemberSuspendModal';
import MemberReplaceCardModal from './members/MemberReplaceCardModal';
import MemberCommunicationSection from './members/MemberCommunicationSection';
import MemberCommModal from './members/MemberCommModal';


export default function MembersModule({ activeTenant, searchTerm = '' }) {
  const { activeBranchId } = useBranch();
  const [activeSection, setActiveSection] = useState('directory'); // 'directory' | 'communication'
  const [showCommModal, setShowCommModal] = useState(null);
  const [stats, setStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    inactiveMembers: 0,
    expiringSoon: 0,
    suspendedMembers: 0,
    newThisMonth: 0,
    membersWithFines: 0
  });

  const [members, setMembers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState(searchTerm || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [planFilter, setPlanFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [quickFilter, setQuickFilter] = useState('all');

  useEffect(() => {
    if (typeof searchTerm === 'string') {
      setSearchQuery(searchTerm);
    }
  }, [searchTerm]);

  // Master Lists for Filters
  const [plans, setPlans] = useState([]);
  const [branches, setBranches] = useState([]);

  // Modals & Drawers
  const [showAddModal, setShowAddModal] = useState(false);
  const [profileMember, setProfileMember] = useState(null);
  const [profileTab, setProfileTab] = useState('overview'); // overview, loans, history, notes, card
  const [showPassModal, setShowPassModal] = useState(null);
  const [showEditModal, setShowEditModal] = useState(null);
  const [showSuspendModal, setShowSuspendModal] = useState(null);
  const [showCardModal, setShowCardModal] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);

  // Forms State
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', phone: '', membershipPlanId: '', branchId: '',
    address: '', city: '', state: '', pincode: '', dateOfBirth: '', expiryDate: ''
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Note State
  const [newNote, setNewNote] = useState('');
  const [isNoteAdding, setIsNoteAdding] = useState(false);

  // Bulk Import State
  const [csvText, setCsvText] = useState('');
  const [importSummary, setImportSummary] = useState(null);

  // Fetch Dashboard Stats & Options
  const loadOptionsAndStats = useCallback(async () => {
    try {
      const branchParam = activeBranchId ? `?branchId=${activeBranchId}` : '';
      const [statsData, plansData, branchesData] = await Promise.all([
        api.get(`/members/dashboard${branchParam}`).catch(() => null),
        api.get('/membership-plans').catch(() => []),
        api.get('/branches').catch(() => [])
      ]);
      if (statsData) setStats(statsData);
      if (Array.isArray(plansData)) setPlans(plansData);
      if (Array.isArray(branchesData)) setBranches(branchesData);
      if (activeBranchId) {
        setFormData(prev => ({ ...prev, branchId: activeBranchId }));
        setBranchFilter(activeBranchId);
      } else {
        setBranchFilter('');
      }
    } catch (err) {
      console.error('Failed loading member options:', err);
    }
  }, [activeBranchId]);

  // Fetch Member Directory List
  const loadMembers = useCallback(async (page = 1) => {
    setIsLoading(true);
    setError('');
    try {
      let statusParam = statusFilter;
      if (quickFilter !== 'all') statusParam = quickFilter;

      const effectiveBranch = branchFilter || activeBranchId;

      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString()
      });
      if (searchQuery) queryParams.append('search', searchQuery);
      if (statusParam) queryParams.append('status', statusParam);
      if (planFilter) queryParams.append('planId', planFilter);
      if (effectiveBranch) queryParams.append('branchId', effectiveBranch);

      const res = await api.get(`/members?${queryParams.toString()}`);
      if (res && Array.isArray(res.data)) {
        setMembers(res.data);
        setPagination(res.pagination || { page: 1, limit: 15, total: res.data.length, totalPages: 1 });
      } else if (Array.isArray(res)) {
        setMembers(res);
      }
    } catch (err) {
      setError(err.message || 'Failed to load member directory');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, quickFilter, branchFilter, activeBranchId, pagination.limit, searchQuery, planFilter]);

  useEffect(() => {
    loadOptionsAndStats();
  }, [loadOptionsAndStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMembers(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [loadMembers]);

  // Handle Fetch Member Single Profile
  const handleOpenProfile = async (memberId) => {
    try {
      const data = await api.get(`/members/${memberId}`);
      setProfileMember(data);
      setProfileTab('overview');
    } catch (err) {
      alert(err.message || 'Failed to load member profile');
    }
  };

  const resetMemberForm = () => {
    setFormData({
      name: '', email: '', password: '', phone: '', membershipPlanId: '', branchId: activeBranchId || '',
      address: '', city: '', state: '', pincode: '', dateOfBirth: '', expiryDate: ''
    });
    setFormError('');
  };

  // Create Member Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name?.trim(),
        email: formData.email?.trim().toLowerCase(),
        phone: formData.phone?.trim() || null,
        membershipPlanId: formData.membershipPlanId ? formData.membershipPlanId : null,
        branchId: formData.branchId || activeBranchId || null,
        password: formData.password?.trim() || null,
        address: formData.address?.trim() || null,
        city: formData.city?.trim() || null,
        state: formData.state?.trim() || null,
        pincode: formData.pincode?.trim() || null,
        dateOfBirth: formData.dateOfBirth || null,
        expiryDate: formData.expiryDate || null
      };
      await api.post('/members', payload);
      resetMemberForm();
      setShowAddModal(false);
      await loadOptionsAndStats();
      await loadMembers(1);
    } catch (err) {
      setFormError(err.message || 'Failed to register member');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Member Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!showEditModal) return;
    setFormError('');
    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name?.trim(),
        email: formData.email?.trim().toLowerCase(),
        phone: formData.phone?.trim() || null,
        membershipPlanId: formData.membershipPlanId ? formData.membershipPlanId : null,
        branchId: formData.branchId || activeBranchId || null,
        address: formData.address?.trim() || null,
        city: formData.city?.trim() || null,
        state: formData.state?.trim() || null,
        pincode: formData.pincode?.trim() || null,
        dateOfBirth: formData.dateOfBirth || null,
        expiryDate: formData.expiryDate || null
      };
      await api.put(`/members/${showEditModal.id}`, payload);
      setShowEditModal(null);
      await loadMembers(pagination.page);
      if (profileMember?.id === showEditModal.id) {
        handleOpenProfile(showEditModal.id);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to update member profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Suspend/Activate Member Submit
  const handleSuspendSubmit = async (action, reason) => {
    if (!showSuspendModal) return;
    try {
      await api.post(`/members/${showSuspendModal.id}/suspend`, { action, reason });
      setShowSuspendModal(null);
      await loadOptionsAndStats();
      await loadMembers(pagination.page);
      if (profileMember?.id === showSuspendModal.id) {
        handleOpenProfile(showSuspendModal.id);
      }
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  // Replace Card Submit
  const handleReplaceCardSubmit = async (reason) => {
    if (!showCardModal) return;
    try {
      await api.post(`/members/${showCardModal.id}/card/replace`, { reason });
      setShowCardModal(null);
      await loadMembers(pagination.page);
      if (profileMember?.id === showCardModal.id) {
        handleOpenProfile(showCardModal.id);
      }
    } catch (err) {
      alert(err.message || 'Failed to replace library card');
    }
  };

  // Add Internal Note Submit
  const handleAddNoteSubmit = async (e) => {
    e.preventDefault();
    if (!profileMember || !newNote.trim()) return;
    setIsNoteAdding(true);
    try {
      const added = await api.post(`/members/${profileMember.id}/notes`, { note: newNote });
      setProfileMember(prev => ({
        ...prev,
        notes: [added, ...(prev.notes || [])]
      }));
      setNewNote('');
    } catch (err) {
      alert(err.message || 'Failed to add note');
    } finally {
      setIsNoteAdding(false);
    }
  };

  // Renew Membership Submit
  const handleRenewMembership = async (memberId) => {
    try {
      await api.post(`/members/${memberId}/renew`, { months: 12 });
      alert('Membership renewed for 12 months!');
      await loadOptionsAndStats();
      await loadMembers(pagination.page);
      if (profileMember?.id === memberId) {
        handleOpenProfile(memberId);
      }
    } catch (err) {
      alert(err.message || 'Failed to renew membership');
    }
  };

  // Bulk Import CSV
  const handleBulkImportSubmit = async (e) => {
    e.preventDefault();
    if (!csvText.trim()) return;
    setFormError('');
    setIsSubmitting(true);
    try {
      const lines = csvText.trim().split('\n');
      const parsedMembers = [];
      for (let i = 0; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim().replace(/^"|"$/g, ''));
        if (parts.length >= 2 && parts[0] && parts[1]) {
          parsedMembers.push({
            name: parts[0],
            email: parts[1],
            phone: parts[2] || '',
            membershipPlanId: parts[3] || ''
          });
        }
      }

      if (parsedMembers.length === 0) {
        setFormError('No valid rows parsed from CSV text');
        setIsSubmitting(false);
        return;
      }

      const res = await api.post('/members/bulk-import', { members: parsedMembers });
      setImportSummary(res.summary);
      await loadOptionsAndStats();
      await loadMembers(1);
    } catch (err) {
      setFormError(err.message || 'Bulk import failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Export CSV Trigger
  const handleExportCsv = async () => {
    try {
      await downloadCsv('/members/export/csv', `members_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      alert(err.message || 'Failed to export members CSV');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Users className="text-purple-600 dark:text-purple-400" size={24} />
            Member Directory & Library Card Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage library members, digital cards, barcodes, membership renewals, borrowing status, and fines
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            onClick={() => { setShowImportModal(true); setCsvText(''); setImportSummary(null); setFormError(''); }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Upload size={14} /> Import CSV
          </button>
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            onClick={() => {
              resetMemberForm();
              setShowAddModal(true);
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <UserPlus size={15} /> Add New Member
          </button>
        </div>
      </div>

      {/* Sub-Module Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-[#1e293b] pb-2">
        <button
          onClick={() => setActiveSection('directory')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSection === 'directory'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <Users size={16} />
          <span>Member Directory & Cards</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] ${activeSection === 'directory' ? 'bg-purple-700 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}>
            {stats.totalMembers || members.length}
          </span>
        </button>

        <button
          onClick={() => setActiveSection('communication')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSection === 'communication'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <Mail size={16} />
          <span>Send Email & WhatsApp Dispatch</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold">
            Live
          </span>
        </button>
      </div>

      {activeSection === 'communication' ? (
        <MemberCommunicationSection
          members={members}
          activeTenant={activeTenant}
          initialSelectedMember={showCommModal}
        />
      ) : (
        <>
          {/* Real-time Dashboard Cards (Extracted for strict SRP) */}
          <MemberMetricsCards stats={stats} />

          {/* Filter & Search Bar */}
          <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Name, Member ID, Email, Phone, Card Number, Barcode..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Filter Dropdowns */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-semibold"
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active Members</option>
                  <option value="inactive">Inactive</option>
                  <option value="expiring_soon">Expiring Soon (&lt;15 days)</option>
                  <option value="suspended">Suspended / Blocked</option>
                </select>

                {plans.length > 0 && (
                  <select
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-semibold"
                  >
                    <option value="">All Membership Plans</option>
                    {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                )}

                {branches.length > 0 && (
                  <select
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-semibold"
                  >
                    <option value="">All Home Branches</option>
                    {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                )}

                <button
                  onClick={() => { setSearchQuery(''); setStatusFilter(''); setPlanFilter(''); setBranchFilter(''); setQuickFilter('all'); }}
                  className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Reset Filters"
                >
                  <RefreshCw size={14} />
                </button>
              </div>
            </div>

            {/* Quick Filter Pills */}
            <div className="flex items-center gap-1.5 pt-1 overflow-x-auto text-xs font-semibold">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider mr-1">Quick:</span>
              {['all', 'active', 'expiring_soon', 'suspended'].map(f => (
                <button
                  key={f}
                  onClick={() => setQuickFilter(f)}
                  className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${quickFilter === f ? 'bg-purple-600 text-white font-bold shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
                >
                  {f.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Main Members Data Table (Extracted for strict SRP) */}
          <MemberTable
            members={members}
            pagination={pagination}
            isLoading={isLoading}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            planFilter={planFilter}
            onClearFilters={() => { setSearchQuery(''); setStatusFilter(''); setPlanFilter(''); setBranchFilter(''); setQuickFilter('all'); }}
            onPageChange={loadMembers}
            onOpenProfile={handleOpenProfile}
            onOpenPassModal={(m) => setShowPassModal(m)}
            onOpenEditModal={(m) => { setShowEditModal(m); setFormData({ ...m }); }}
            onOpenSuspendModal={(m) => setShowSuspendModal(m)}
            onOpenCardModal={(m) => setShowCardModal(m)}
            onOpenCommModal={(m) => setShowCommModal(m)}
          />
        </>
      )}

      {/* Quick Dispatch Modal */}
      <MemberCommModal
        isOpen={Boolean(showCommModal)}
        member={showCommModal}
        onClose={() => setShowCommModal(null)}
        onSuccess={() => loadMembers(pagination.page)}
      />

      {/* Member Profile Drawer (Extracted for strict SRP) */}
      <MemberProfileDrawer
        member={profileMember}
        profileTab={profileTab}
        setProfileTab={setProfileTab}
        onClose={() => setProfileMember(null)}
        onRenew={handleRenewMembership}
        onViewPass={(m) => setShowPassModal(m)}
        newNote={newNote}
        setNewNote={setNewNote}
        isNoteAdding={isNoteAdding}
        onAddNote={handleAddNoteSubmit}
        onOpenCommModal={(m) => setShowCommModal(m)}
      />


      {/* Digital Library Card Pass Modal (Extracted for strict SRP) */}
      <MemberCardModal
        member={showPassModal}
        activeTenant={activeTenant}
        onClose={() => setShowPassModal(null)}
      />

      {/* Add / Edit Member Modal (Extracted for strict SRP) */}
      <MemberFormModal
        isOpen={Boolean(showAddModal || showEditModal)}
        isEdit={Boolean(showEditModal)}
        formData={formData}
        setFormData={setFormData}
        formError={formError}
        plans={plans}
        branches={branches}
        isSubmitting={isSubmitting}
        onClose={() => { resetMemberForm(); setShowAddModal(false); setShowEditModal(null); }}
        onSubmit={showAddModal ? handleAddSubmit : handleEditSubmit}
      />

      {/* Bulk Import Modal (Extracted for strict SRP) */}
      <MemberImportModal
        isOpen={showImportModal}
        csvText={csvText}
        setCsvText={setCsvText}
        importSummary={importSummary}
        isSubmitting={isSubmitting}
        onClose={() => { setCsvText(''); setImportSummary(null); setFormError(''); setShowImportModal(false); }}
        onSubmit={handleBulkImportSubmit}
      />

      {/* Suspend / Block / Activate Member Modal (Extracted for strict SRP) */}
      <MemberSuspendModal
        member={showSuspendModal}
        onClose={() => setShowSuspendModal(null)}
        onSubmit={handleSuspendSubmit}
      />

      {/* Replace Card Modal (Extracted for strict SRP) */}
      <MemberReplaceCardModal
        member={showCardModal}
        onClose={() => setShowCardModal(null)}
        onSubmit={handleReplaceCardSubmit}
      />
    </div>
  );
}
