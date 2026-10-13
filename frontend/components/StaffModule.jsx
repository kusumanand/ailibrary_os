'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  UserCog,
  UserPlus,
  Search,
  Filter,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Mail,
  Building,
  KeyRound,
  FileSpreadsheet,
  Download,
  Send,
  X,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Info,
  Layers,
  Activity,
  RotateCcw,
  Sliders,
  Check,
  Sparkles
} from 'lucide-react';
import { checkTabAccess } from '../lib/rbac-config';
import { api, downloadCsv } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import StaffMetricsCards from './staff/StaffMetricsCards';
import StaffDirectoryTable from './staff/StaffDirectoryTable';
import StaffInvitationsTable from './staff/StaffInvitationsTable';
import StaffRolesMatrix from './staff/StaffRolesMatrix';
import StaffActivityTable from './staff/StaffActivityTable';
import StaffProfileDrawer from './staff/StaffProfileDrawer';
import StaffEditModal from './staff/StaffEditModal';
import StaffInviteModal from './staff/StaffInviteModal';
import StaffRolePermissionsModal from './staff/StaffRolePermissionsModal';

const STAFF_ROLES = [
  { value: 'tenant_admin', label: 'Tenant Administrator' },
  { value: 'librarian', label: 'Senior Librarian' },
  { value: 'assistant_librarian', label: 'Assistant Librarian' }
];

export default function StaffModule({ currentUserId }) {
  const { activeBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('directory'); // directory, invitations, roles, activity

  const [stats, setStats] = useState({
    totalStaff: 0,
    activeStaff: 0,
    suspendedStaff: 0,
    librariansCount: 0,
    assistantsCount: 0,
    pendingInvitations: 0
  });

  const [staffList, setStaffList] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [rolesMatrix, setRolesMatrix] = useState([]);
  const [allPermissions, setAllPermissions] = useState([]);
  const [activities, setActivities] = useState([]);
  const [branches, setBranches] = useState([]);

  // Role Permissions Editor State
  const [editingRolePermissions, setEditingRolePermissions] = useState(null);
  const [roleSelectedPerms, setRoleSelectedPerms] = useState(new Set());
  const [permSearchQuery, setPermSearchQuery] = useState('');
  const [permDomainFilter, setPermDomainFilter] = useState('ALL');
  const [isSavingRolePerms, setIsSavingRolePerms] = useState(false);
  const [rolePermSuccessMessage, setRolePermSuccessMessage] = useState('');

  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals & Drawers
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [profileStaff, setProfileStaff] = useState(null);
  const [profileTab, setProfileTab] = useState('overview'); // overview, branches, permissions, activity
  const [showEditModal, setShowEditModal] = useState(null);

  // Forms State
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', role: 'librarian', branchId: '', branchIds: []
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Dashboard Stats & Options
  const loadOptionsAndStats = useCallback(async () => {
    try {
      const branchParam = activeBranchId ? `?branchId=${activeBranchId}` : '';
      const [statsData, branchesData, rolesData, activityData] = await Promise.all([
        api.get(`/staff/dashboard${branchParam}`).catch(() => null),
        api.get('/branches').catch(() => []),
        api.get('/staff/roles-permissions').catch(() => ({ roles: [], allPermissions: [] })),
        api.get(`/staff/activity${branchParam}`).catch(() => [])
      ]);
      if (statsData) setStats(statsData);
      if (Array.isArray(branchesData)) setBranches(branchesData);
      if (rolesData?.roles) setRolesMatrix(rolesData.roles);
      if (Array.isArray(rolesData?.allPermissions)) setAllPermissions(rolesData.allPermissions);
      if (Array.isArray(activityData)) setActivities(activityData);
      else if (activityData?.activityLogs) setActivities(activityData.activityLogs);
      if (activeBranchId) {
        setFormData(prev => ({ ...prev, branchId: activeBranchId, branchIds: [activeBranchId] }));
        setBranchFilter(activeBranchId);
      } else {
        setBranchFilter('');
      }
    } catch (err) {
      console.error('Failed loading staff options:', err);
    }
  }, [activeBranchId]);

  // Fetch Staff Directory
  const loadStaff = useCallback(async (page = 1) => {
    setIsLoading(true);
    setError('');
    try {
      const effectiveBranch = branchFilter || activeBranchId;
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString()
      });
      if (searchQuery) queryParams.append('search', searchQuery);
      if (roleFilter) queryParams.append('role', roleFilter);
      if (effectiveBranch) queryParams.append('branchId', effectiveBranch);
      if (statusFilter) queryParams.append('status', statusFilter);

      const res = await api.get(`/staff?${queryParams.toString()}`);
      if (res && Array.isArray(res.data)) {
        setStaffList(res.data);
        setPagination(res.pagination || { page: 1, limit: 15, total: res.data.length, totalPages: 1 });
      } else if (Array.isArray(res)) {
        setStaffList(res);
      }
    } catch (err) {
      setError(err.message || 'Failed to load staff directory');
    } finally {
      setIsLoading(false);
    }
  }, [branchFilter, activeBranchId, pagination.limit, searchQuery, roleFilter, statusFilter]);

  // Fetch Invitations
  const loadInvitations = useCallback(async () => {
    try {
      const branchParam = activeBranchId ? `?branchId=${activeBranchId}` : '';
      const res = await api.get(`/staff/invitations${branchParam}`);
      if (Array.isArray(res)) setInvitations(res);
    } catch (err) {
      console.error('Failed loading invitations:', err);
    }
  }, [activeBranchId]);

  // Fetch Activity Logs
  const loadActivities = useCallback(async () => {
    try {
      const branchParam = activeBranchId ? `?branchId=${activeBranchId}` : '';
      const res = await api.get(`/staff/activity${branchParam}`);
      if (Array.isArray(res)) setActivities(res);
    } catch (err) {
      console.error('Failed loading staff activity:', err);
    }
  }, [activeBranchId]);

  useEffect(() => {
    loadOptionsAndStats();
  }, [loadOptionsAndStats]);

  useEffect(() => {
    if (activeTab === 'directory') loadStaff(1);
    if (activeTab === 'invitations') loadInvitations();
    if (activeTab === 'activity') loadActivities();
  }, [activeTab, loadStaff, loadInvitations, loadActivities]);

  // Open Single Staff Profile Drawer
  const handleOpenProfile = async (staffId) => {
    try {
      const data = await api.get(`/staff/${staffId}`);
      setProfileStaff(data);
      setProfileTab('overview');
    } catch (err) {
      alert(err.message || 'Failed to load staff details');
    }
  };

  const resetStaffForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'librarian',
      branchId: activeBranchId || (branches[0]?.id || ''),
      branchIds: activeBranchId ? [activeBranchId] : (branches[0]?.id ? [branches[0].id] : [])
    });
    setFormError('');
  };

  // Invite Staff Submit
  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await api.post('/staff/invite', {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: formData.role,
        branchId: formData.branchId || null
      });
      resetStaffForm();
      setShowInviteModal(false);
      await loadOptionsAndStats();
      await loadInvitations();
    } catch (err) {
      setFormError(err.message || 'Failed to send invitation');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Direct Create Staff Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await api.post('/staff', formData);
      resetStaffForm();
      setShowAddModal(false);
      await loadOptionsAndStats();
      await loadStaff(1);
    } catch (err) {
      setFormError(err.message || 'Failed to create staff account');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Edit Staff Submit
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!showEditModal) return;
    setFormError('');
    setIsSubmitting(true);
    try {
      await api.put(`/staff/${showEditModal.id}`, formData);
      setShowEditModal(null);
      await loadStaff(pagination.page);
      if (profileStaff?.id === showEditModal.id) {
        handleOpenProfile(showEditModal.id);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to update staff account');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Suspend/Activate Staff Submit
  const handleSuspendSubmit = async (staffMember, action) => {
    if (staffMember.id === currentUserId) {
      alert('You cannot suspend your own logged-in account.');
      return;
    }
    if (!window.confirm(`${action === 'suspend' ? 'Suspend' : 'Activate'} ${staffMember.name}?`)) return;
    try {
      await api.post(`/staff/${staffMember.id}/suspend`, { action });
      await loadOptionsAndStats();
      await loadStaff(pagination.page);
      if (profileStaff?.id === staffMember.id) {
        handleOpenProfile(staffMember.id);
      }
    } catch (err) {
      alert(err.message || 'Failed to change staff account status');
    }
  };

  // Resend / Revoke Invitation
  const handleResendInvitation = async (invId) => {
    try {
      const res = await api.post(`/staff/invitations/${invId}/resend`, {});
      alert(`Invitation token updated: ${res.invitation?.token}`);
      await loadInvitations();
    } catch (err) {
      alert(err.message || 'Failed to resend invitation');
    }
  };

  const handleRevokeInvitation = async (invId) => {
    if (!window.confirm('Revoke this staff invitation token?')) return;
    try {
      await api.post(`/staff/invitations/${invId}/revoke`, {});
      await loadInvitations();
    } catch (err) {
      alert(err.message || 'Failed to revoke invitation');
    }
  };

  // Export Staff CSV Trigger
  const handleExportCsv = async () => {
    try {
      await downloadCsv('/staff/export/csv', `staff_directory_${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      alert(err.message || 'Failed to export staff CSV');
    }
  };

  // Role Permissions Editor Helpers & Computed Values
  const domainsList = ['ALL', ...Array.from(new Set(allPermissions.map(p => p.domain).filter(Boolean)))];

  const domainPermsMap = {};
  allPermissions.forEach(p => {
    const d = p.domain || 'General';
    if (!domainPermsMap[d]) domainPermsMap[d] = [];
    domainPermsMap[d].push(p);
  });

  const filteredPermissions = allPermissions.filter(p => {
    const matchesDomain = permDomainFilter === 'ALL' || p.domain === permDomainFilter;
    const q = permSearchQuery.trim().toLowerCase();
    const matchesQuery = !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.id || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.domain || '').toLowerCase().includes(q);
    return matchesDomain && matchesQuery;
  });

  const filteredDomainPermsMap = {};
  filteredPermissions.forEach(p => {
    const d = p.domain || 'General';
    if (!filteredDomainPermsMap[d]) filteredDomainPermsMap[d] = [];
    filteredDomainPermsMap[d].push(p);
  });
  const filteredDomains = Object.keys(filteredDomainPermsMap);

  // Open Role Permissions Editor
  const handleOpenEditRole = (roleObj) => {
    setEditingRolePermissions(roleObj);
    setRoleSelectedPerms(new Set(roleObj.permissions || []));
    setPermSearchQuery('');
    setPermDomainFilter('ALL');
    setRolePermSuccessMessage('');
  };

  // Toggle single permission
  const handleTogglePermission = (permId) => {
    setRoleSelectedPerms(prev => {
      const next = new Set(prev);
      if (next.has(permId)) {
        next.delete(permId);
      } else {
        next.add(permId);
      }
      return next;
    });
  };

  // Toggle all permissions in a domain
  const handleToggleAllInDomain = (domain, selectAll) => {
    const domainPerms = (domainPermsMap[domain] || []).map(p => p.id);
    setRoleSelectedPerms(prev => {
      const next = new Set(prev);
      domainPerms.forEach(id => {
        if (selectAll) next.add(id);
        else next.delete(id);
      });
      return next;
    });
  };

  // Select all filtered
  const handleSelectAllFiltered = () => {
    setRoleSelectedPerms(prev => {
      const next = new Set(prev);
      filteredPermissions.forEach(p => next.add(p.id));
      return next;
    });
  };

  // Deselect all filtered
  const handleDeselectAllFiltered = () => {
    setRoleSelectedPerms(prev => {
      const next = new Set(prev);
      filteredPermissions.forEach(p => next.delete(p.id));
      return next;
    });
  };

  // Reset to Role Defaults in modal
  const handleResetToRoleDefaults = () => {
    if (!editingRolePermissions) return;
    const defaults = editingRolePermissions.defaultPermissions || [];
    setRoleSelectedPerms(new Set(defaults));
  };

  // Save role permissions
  const handleSaveRolePermissions = async () => {
    if (!editingRolePermissions) return;
    setIsSavingRolePerms(true);
    try {
      await api.put('/staff/roles-permissions', {
        role: editingRolePermissions.role,
        permissions: Array.from(roleSelectedPerms)
      });
      await loadOptionsAndStats();
      setRolePermSuccessMessage(`Saved ${roleSelectedPerms.size} permissions for ${editingRolePermissions.label}!`);
      setTimeout(() => {
        setEditingRolePermissions(null);
        setRolePermSuccessMessage('');
      }, 900);
    } catch (err) {
      alert(err.message || 'Failed to update role permissions');
    } finally {
      setIsSavingRolePerms(false);
    }
  };

  // Reset role permissions to system default
  const handleResetRolePermissions = async (roleName) => {
    if (!window.confirm(`Reset ${roleName.replace('_', ' ')} permissions back to system defaults?`)) return;
    try {
      await api.post('/staff/roles-permissions/reset', { role: roleName });
      await loadOptionsAndStats();
      alert(`Permissions for ${roleName.replace('_', ' ')} have been reset to defaults.`);
    } catch (err) {
      alert(err.message || 'Failed to reset role permissions');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <UserCog className="text-purple-600 dark:text-purple-400" size={24} />
            Staff & Team Access Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage library staff accounts, invitations, RBAC permissions, branch access, and audit activity
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center gap-2"
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            onClick={() => {
              resetStaffForm();
              setShowInviteModal(true);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-100 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-200 border border-purple-200 dark:border-purple-800/40 transition-all flex items-center gap-2"
          >
            <Send size={14} /> Invite Staff
          </button>
          <button
            onClick={() => {
              resetStaffForm();
              setShowAddModal(true);
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2"
          >
            <UserPlus size={15} /> Add Staff Direct
          </button>
        </div>
      </div>

      {/* Real-time Dashboard Cards (Extracted for strict SRP) */}
      <StaffMetricsCards stats={stats} />

      {/* Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold w-fit shadow-xs">
        <button
          onClick={() => setActiveTab('directory')}
          className={`px-4 py-2 rounded-xl transition-all ${activeTab === 'directory' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Staff Directory
        </button>
        <button
          onClick={() => setActiveTab('invitations')}
          className={`px-4 py-2 rounded-xl transition-all ${activeTab === 'invitations' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Pending Invitations ({stats.pendingInvitations})
        </button>
        <button
          onClick={() => setActiveTab('roles')}
          className={`px-4 py-2 rounded-xl transition-all ${activeTab === 'roles' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Roles & Permission Matrix
        </button>
        <button
          onClick={() => setActiveTab('activity')}
          className={`px-4 py-2 rounded-xl transition-all ${activeTab === 'activity' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
        >
          Staff Activity Logs
        </button>
      </div>

      {/* TAB 1: Staff Directory (Extracted for strict SRP) */}
      {activeTab === 'directory' && (
        <StaffDirectoryTable
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          roleFilter={roleFilter}
          setRoleFilter={setRoleFilter}
          branchFilter={branchFilter}
          setBranchFilter={setBranchFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          staffRoles={STAFF_ROLES}
          branches={branches}
          staffList={staffList}
          isLoading={isLoading}
          onOpenProfile={handleOpenProfile}
          onOpenEdit={(s) => {
            setShowEditModal(s);
            setFormData({ name: s.name, email: s.email, role: s.role, branchId: s.branchId || '', branchIds: s.accessibleBranchIds || [] });
            setFormError('');
          }}
          onToggleSuspend={handleSuspendSubmit}
        />
      )}

      {/* TAB 2: Pending Invitations (Extracted for strict SRP) */}
      {activeTab === 'invitations' && (
        <StaffInvitationsTable
          invitations={invitations}
          onOpenInviteModal={() => setShowInviteModal(true)}
          onResend={handleResendInvitation}
          onRevoke={handleRevokeInvitation}
        />
      )}

      {/* TAB 3: Roles & Permissions Matrix (Extracted for strict SRP) */}
      {activeTab === 'roles' && (
        <StaffRolesMatrix
          rolesMatrix={rolesMatrix}
          allPermissions={allPermissions}
          onRefresh={loadOptionsAndStats}
          onResetDefaults={handleResetRolePermissions}
          onOpenEditRole={handleOpenEditRole}
        />
      )}

      {/* TAB 4: Staff Activity Audit Logs (Extracted for strict SRP) */}
      {activeTab === 'activity' && (
        <StaffActivityTable activities={activities} />
      )}

      {/* Staff Single Profile Drawer (Extracted for strict SRP) */}
      <StaffProfileDrawer
        staff={profileStaff}
        onClose={() => setProfileStaff(null)}
      />

      {/* Edit Staff Modal (Extracted for strict SRP) */}
      <StaffEditModal
        showEditModal={showEditModal}
        formData={formData}
        setFormData={setFormData}
        formError={formError}
        setFormError={setFormError}
        staffRoles={STAFF_ROLES}
        branches={branches}
        isSubmitting={isSubmitting}
        onClose={() => { setShowEditModal(null); setFormError(''); }}
        onSubmit={handleEditSubmit}
      />

      {/* Invite / Add Staff Modal (Extracted for strict SRP) */}
      <StaffInviteModal
        isOpen={Boolean(showInviteModal || showAddModal)}
        isInvite={Boolean(showInviteModal)}
        formData={formData}
        setFormData={setFormData}
        formError={formError}
        staffRoles={STAFF_ROLES}
        branches={branches}
        isSubmitting={isSubmitting}
        onClose={() => { resetStaffForm(); setShowInviteModal(false); setShowAddModal(false); }}
        onSubmit={showInviteModal ? handleInviteSubmit : handleAddSubmit}
      />

      {/* Role Permissions Editor Modal (Extracted for strict SRP) */}
      <StaffRolePermissionsModal
        editingRolePermissions={editingRolePermissions}
        roleSelectedPerms={roleSelectedPerms}
        rolePermSuccessMessage={rolePermSuccessMessage}
        permSearchQuery={permSearchQuery}
        setPermSearchQuery={setPermSearchQuery}
        permDomainFilter={permDomainFilter}
        setPermDomainFilter={setPermDomainFilter}
        domainsList={domainsList}
        domainPermsMap={domainPermsMap}
        filteredDomains={filteredDomains}
        filteredDomainPermsMap={filteredDomainPermsMap}
        isSavingRolePerms={isSavingRolePerms}
        onClose={() => setEditingRolePermissions(null)}
        onSelectAllFiltered={handleSelectAllFiltered}
        onDeselectAllFiltered={handleDeselectAllFiltered}
        onToggleAllInDomain={handleToggleAllInDomain}
        onTogglePermission={handleTogglePermission}
        onResetToRoleDefaults={handleResetToRoleDefaults}
        onSaveRolePermissions={handleSaveRolePermissions}
      />
    </div>
  );
}
