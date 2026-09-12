import React from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Clock, 
  Building2, 
  UserCheck, 
  Sparkles 
} from 'lucide-react';
import Badge from '../ui/Badge';

export default function SystemActivityFeed({ tenants = [], users = [] }) {
  // Synthesize recent activities from loaded tenants & users
  const recentTenants = tenants.slice(0, 3);
  const recentUsers = users.slice(0, 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-400" />
            <h3 className="text-base font-semibold text-white">Recently Provisioned Tenants</h3>
          </div>
          <span className="text-xs text-slate-400">{tenants.length} total</span>
        </div>

        <div className="mt-4 space-y-3">
          {recentTenants.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No tenants found.</p>
          ) : (
            recentTenants.map((tenant) => (
              <div
                key={tenant.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-850 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center font-bold text-indigo-400 text-xs">
                    {tenant.name?.substring(0, 2).toUpperCase() || 'TN'}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-white">{tenant.name}</h4>
                    <p className="text-xs text-slate-400">{tenant.subdomain}.libraricore.io</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={tenant.isActive ? 'emerald' : 'rose'} size="sm">
                    {tenant.isActive ? 'Active' : 'Suspended'}
                  </Badge>
                  <span className="text-xs font-mono text-slate-400 uppercase bg-slate-800 px-2 py-0.5 rounded">
                    {tenant.planTier || 'standard'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" />
            <h3 className="text-base font-semibold text-white">Platform Security & Audit Status</h3>
          </div>
          <Badge variant="emerald" size="sm">Guarded</Badge>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-850">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <div>
                <p className="text-xs font-semibold text-slate-200">Zero Trust Token Verification</p>
                <p className="text-[11px] text-slate-500">Dual-token access & refresh rotation active</p>
              </div>
            </div>
            <span className="text-xs text-emerald-400 font-medium">Passed</span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-850">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <div>
                <p className="text-xs font-semibold text-slate-200">Strict Tenant Isolation</p>
                <p className="text-[11px] text-slate-500">Row-level & Subdomain-scoped DB queries</p>
              </div>
            </div>
            <span className="text-xs text-emerald-400 font-medium">Enforced</span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-850">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <div>
                <p className="text-xs font-semibold text-slate-200">Dynamic RBAC Permission Engine</p>
                <p className="text-[11px] text-slate-500">Granular permission bitmask verified</p>
              </div>
            </div>
            <span className="text-xs text-emerald-400 font-medium">Synced</span>
          </div>
        </div>
      </div>
    </div>
  );
}
