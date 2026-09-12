import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Search, 
  Plus, 
  Filter, 
  Edit3, 
  Power, 
  ShieldAlert, 
  CheckCircle2, 
  ExternalLink,
  Layers,
  Globe
} from 'lucide-react';
import Badge from '../ui/Badge';
import CreateTenantModal from './CreateTenantModal';
import EditTenantPlanModal from './EditTenantPlanModal';

export default function TenantManagement({
  tenants = [],
  onRefresh,
  onCreateTenant,
  onUpdatePlan,
  onSuspendTenant,
  onActivateTenant,
  isActionLoading,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);

  const filteredTenants = useMemo(() => {
    return tenants.filter((t) => {
      const matchesSearch =
        (t.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.subdomain || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (t.id || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'active'
          ? t.isActive
          : !t.isActive;

      const matchesPlan =
        planFilter === 'all' ? true : (t.planTier || '').toLowerCase() === planFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesPlan;
    });
  }, [tenants, searchTerm, statusFilter, planFilter]);

  const handleCreateSubmit = async (formData) => {
    await onCreateTenant(formData);
    setIsCreateOpen(false);
  };

  const handlePlanSubmit = async (tenantId, planTier) => {
    await onUpdatePlan(tenantId, planTier);
    setEditingTenant(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-400" />
            Tenant Organizations & Libraries
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Provision, monitor, and configure isolated university and institutional tenants.
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/30 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Provision New Tenant
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="glass-panel rounded-2xl p-4 border border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search by tenant name, subdomain, or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900/80 border border-slate-750 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-500"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-750 px-3 py-1.5 rounded-xl">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-300 focus:outline-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="active">Active Only</option>
              <option value="suspended">Suspended Only</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-750 px-3 py-1.5 rounded-xl">
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-300 focus:outline-none cursor-pointer capitalize"
            >
              <option value="all">All Plans</option>
              <option value="free">Free</option>
              <option value="basic">Basic</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tenants Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/80 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Organization</th>
                <th className="px-4 py-3.5">Subdomain & Routing</th>
                <th className="px-4 py-3.5">Plan Tier</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Created Date</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredTenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500 text-xs">
                    No tenants matching the search and filter criteria.
                  </td>
                </tr>
              ) : (
                filteredTenants.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="px-5 py-4 font-medium text-white">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center font-bold text-indigo-400 text-xs">
                          {t.name?.charAt(0) || 'T'}
                        </div>
                        <div>
                          <div className="font-semibold">{t.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">ID: {t.id}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 font-mono text-xs text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-slate-500" />
                        <span>{t.subdomain}</span>
                        <span className="text-slate-600">.libraricore.io</span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase font-mono bg-slate-800 text-indigo-300 border border-indigo-500/20">
                        {t.planTier || 'standard'}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <Badge variant={t.isActive ? 'emerald' : 'rose'} size="sm">
                        {t.isActive ? 'Active' : 'Suspended'}
                      </Badge>
                    </td>

                    <td className="px-4 py-4 text-xs text-slate-400">
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : 'N/A'}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditingTenant(t)}
                          className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                          title="Change subscription plan"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        {t.isActive ? (
                          <button
                            onClick={() => onSuspendTenant(t.id)}
                            disabled={isActionLoading}
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                            title="Suspend Tenant"
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => onActivateTenant(t.id)}
                            disabled={isActionLoading}
                            className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                            title="Activate Tenant"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateTenantModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreateSubmit}
        isSubmitting={isActionLoading}
      />

      <EditTenantPlanModal
        isOpen={Boolean(editingTenant)}
        onClose={() => setEditingTenant(null)}
        tenant={editingTenant}
        onSubmit={handlePlanSubmit}
        isSubmitting={isActionLoading}
      />
    </div>
  );
}
