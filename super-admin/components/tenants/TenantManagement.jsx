'use client';
import React, { useState } from 'react';
import {
  Building2,
  Plus,
  PauseCircle,
  PlayCircle,
  Users,
  BookOpen,
  GitBranch,
  X,
  Search,
  Pencil,
  Eye,
  KeyRound,
  Trash2,
  CheckCircle2
} from 'lucide-react';
import { api } from '../../lib/api';
import TenantDetailsModal from './TenantDetailsModal';
import DeleteTenantModal from './DeleteTenantModal';

const TIERS = [
  { value: 'basic', label: 'Basic' },
  { value: 'standard', label: 'Standard' },
  { value: 'premium', label: 'Premium' }
];

export default function TenantManagement({ tenants = [], refetchTenants }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPlanTenant, setEditingPlanTenant] = useState(null);
  const [newPlanTier, setNewPlanTier] = useState('basic');

  // Modals for details inspection & deletion
  const [selectedTenantForDetails, setSelectedTenantForDetails] = useState(null);
  const [deletingTenant, setDeletingTenant] = useState(null);
  const [successToast, setSuccessToast] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [actionError, setActionError] = useState('');

  const [orgName, setOrgName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [password, setPassword] = useState('');
  const [tier, setTier] = useState('basic');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const filteredTenants = tenants.filter(t => {
    const matchSearch = (t.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (t.subdomain || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchStatus = statusFilter === 'all' ? true : statusFilter === 'active' ? t.isActive : !t.isActive;
    const matchTier = tierFilter === 'all' ? true : t.tier === tierFilter;
    return matchSearch && matchStatus && matchTier;
  });

  const handleCreateTenant = async (e) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      await api.post('/platform/tenants', { orgName, subdomain, adminName, adminEmail, adminPhone, phone: adminPhone, password, tier });
      await refetchTenants();
      setShowAddModal(false);
      setOrgName('');
      setSubdomain('');
      setAdminName('');
      setAdminEmail('');
      setAdminPhone('');
      setPassword('');
      setTier('basic');
    } catch (err) {
      setSaveError(err.message || 'Failed to create tenant');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleSuspend = async (tenant) => {
    setActionError('');
    const action = tenant.isActive ? 'suspend' : 'activate';
    if (!window.confirm(`${action === 'suspend' ? 'Suspend' : 'Activate'} "${tenant.name}"?`)) return;
    try {
      await api.patch(`/platform/tenants/${tenant.id}/${action}`, {});
      await refetchTenants();
    } catch (err) {
      setActionError(err.message || `Failed to ${action} tenant`);
    }
  };

  const handleUpdatePlan = async (e) => {
    e.preventDefault();
    if (!editingPlanTenant) return;
    setActionError('');
    setIsSaving(true);
    try {
      await api.put(`/platform/tenants/${editingPlanTenant.id}/plan`, { tier: newPlanTier });
      await refetchTenants();
      setEditingPlanTenant(null);
    } catch (err) {
      setActionError(err.message || 'Failed to update tenant subscription plan');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Tenant Governance</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
            Global SaaS Organization Provisioning, Plan Upgrades & Cluster Isolation
          </p>
        </div>
        <button className="btn btn-primary text-xs rounded-xl" onClick={() => { setSaveError(''); setShowAddModal(true); }}>
          <Plus size={15} /> Provision New Tenant
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
          <span>{actionError}</span>
          <button onClick={() => setActionError('')}><X size={14} /></button>
        </div>
      )}

      {successToast && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400 flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast('')}><X size={14} /></button>
        </div>
      )}

      {/* Filter Controls */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className="input-field pl-9 py-2 text-xs"
            placeholder="Search tenant name or subdomain..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto">
          <select className="input-field py-2 text-xs w-auto" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>

          <select className="input-field py-2 text-xs w-auto" value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
            <option value="all">All Plans</option>
            <option value="basic">Basic Plan</option>
            <option value="standard">Standard Plan</option>
            <option value="premium">Premium Plan</option>
          </select>
        </div>
      </div>

      {/* Grid of Tenant Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredTenants.length === 0 ? (
          <div className="col-span-full glass-card p-12 text-center text-xs text-slate-400">
            No matching tenants found in platform index.
          </div>
        ) : (
          filteredTenants.map((tenant) => (
            <div key={tenant.id} className="glass-card p-6 flex flex-col justify-between hover:border-indigo-500/40 transition-all duration-200">
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                      <Building2 size={20} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug truncate">{tenant.name}</h3>
                      <span className="font-mono text-xs text-indigo-600 dark:text-cyan-400 block truncate">{tenant.subdomain}.libraricore.com</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      onClick={() => { setEditingPlanTenant(tenant); setNewPlanTier(tenant.tier); }}
                      className="badge badge-premium text-[10px] capitalize hover:opacity-80 transition cursor-pointer flex items-center gap-1"
                      title="Click to upgrade/downgrade subscription tier"
                    >
                      {tenant.tier} <Pencil size={10} />
                    </button>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tenant.isActive ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10' : 'text-rose-500 bg-rose-500/10'}`}>
                      {tenant.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 dark:bg-white/[0.03] p-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 mb-5">
                  <div className="flex items-center gap-1.5"><Users size={14} className="text-cyan-500 shrink-0" /> {tenant.userCount} Users</div>
                  <div className="flex items-center gap-1.5"><BookOpen size={14} className="text-indigo-500 shrink-0" /> {tenant.bookCount} Books</div>
                  <div className="flex items-center gap-1.5"><GitBranch size={14} className="text-emerald-500 shrink-0" /> {tenant.branchCount}/{tenant.maxBranches}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-white/5">
                <button
                  className="btn btn-secondary text-xs flex-1 justify-center py-2.5 rounded-xl flex items-center gap-1.5 text-indigo-600 dark:text-cyan-400 font-semibold cursor-pointer"
                  onClick={() => setSelectedTenantForDetails(tenant.id)}
                  title="View all information, admin credentials, users, and reset password"
                >
                  <Eye size={14} /> Details & Logins
                </button>
                <button
                  className={`btn text-xs flex-1 justify-center py-2.5 rounded-xl cursor-pointer ${tenant.isActive ? 'btn-secondary text-amber-500 hover:bg-amber-500/10' : 'btn-emerald'}`}
                  onClick={() => handleToggleSuspend(tenant)}
                >
                  {tenant.isActive ? (
                    <><PauseCircle size={14} /> Suspend</>
                  ) : (
                    <><PlayCircle size={14} /> Activate</>
                  )}
                </button>
                <button
                  className="btn btn-secondary text-xs py-2.5 px-3 rounded-xl text-rose-500 hover:bg-rose-500/15 hover:border-rose-500/30 cursor-pointer shrink-0"
                  onClick={() => setDeletingTenant(tenant)}
                  title={`Delete ${tenant.name} workspace permanently`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Provision Tenant Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[460px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleCreateTenant}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Provision Tenant Workspace</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setShowAddModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Organization Name</label>
              <input className="input-field" value={orgName} onChange={(e) => setOrgName(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Subdomain</label>
              <input className="input-field font-mono" value={subdomain} onChange={(e) => setSubdomain(e.target.value.toLowerCase())} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Admin Full Name</label>
              <input className="input-field" value={adminName} onChange={(e) => setAdminName(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Admin Email</label>
              <input type="email" className="input-field" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
              <input type="tel" className="input-field" placeholder="+1 (555) 000-0000" value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Temporary Password</label>
              <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Subscription Plan Tier</label>
              <select className="input-field" value={tier} onChange={(e) => setTier(e.target.value)}>
                {TIERS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {saveError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isSaving}>
                {isSaving ? 'Provisioning...' : 'Provision Tenant'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Change Subscription Plan Modal */}
      {editingPlanTenant && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[400px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleUpdatePlan}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Change Subscription Tier</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setEditingPlanTenant(null)}>
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update plan tier for <strong className="text-slate-900 dark:text-white">{editingPlanTenant.name}</strong>
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Select New Tier</label>
              <select className="input-field" value={newPlanTier} onChange={(e) => setNewPlanTier(e.target.value)}>
                {TIERS.map((t) => (
                  <option key={t.value} value={t.value}>{t.label} Tier</option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setEditingPlanTenant(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isSaving}>
                {isSaving ? 'Updating...' : 'Confirm Tier Change'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tenant Full Details & Credentials Modal */}
      {selectedTenantForDetails && (
        <TenantDetailsModal
          tenantId={selectedTenantForDetails}
          isOpen={Boolean(selectedTenantForDetails)}
          onClose={() => setSelectedTenantForDetails(null)}
          onTenantUpdated={refetchTenants}
        />
      )}

      {/* Delete Tenant Modal */}
      {deletingTenant && (
        <DeleteTenantModal
          tenant={deletingTenant}
          isOpen={Boolean(deletingTenant)}
          onClose={() => setDeletingTenant(null)}
          onDeleted={async (deleted) => {
            setSuccessToast(`Tenant "${deleted.name}" was successfully deleted.`);
            await refetchTenants();
            setTimeout(() => setSuccessToast(''), 4000);
          }}
        />
      )}
    </div>
  );
}
