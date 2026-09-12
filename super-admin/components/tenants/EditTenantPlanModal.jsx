import React, { useState, useEffect } from 'react';
import { CreditCard, Check, ShieldAlert } from 'lucide-react';
import Modal from '../ui/Modal';
import { TENANT_PLANS } from '../../lib/constants';

export default function EditTenantPlanModal({
  isOpen,
  onClose,
  tenant,
  onSubmit,
  isSubmitting,
}) {
  const [selectedPlan, setSelectedPlan] = useState('standard');

  useEffect(() => {
    if (tenant) {
      setSelectedPlan(tenant.planTier || 'standard');
    }
  }, [tenant]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!tenant) return;
    onSubmit(tenant.id, selectedPlan);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Update Plan for ${tenant?.name || 'Tenant'}`}
      description="Change subscription tier and dynamically scale features, bandwidth quotas, and branch limits."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Current Plan</p>
            <p className="text-sm font-bold text-white capitalize">{tenant?.planTier || 'standard'}</p>
          </div>
          <span className="text-xs font-mono text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded">
            {tenant?.subdomain}.libraricore.io
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Select New Subscription Tier
          </label>
          <div className="space-y-2">
            {TENANT_PLANS.map((plan) => (
              <label
                key={plan.id}
                className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                  selectedPlan === plan.id
                    ? 'bg-indigo-600/10 border-indigo-500 text-white shadow-md'
                    : 'bg-slate-900/40 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="planTier"
                    value={plan.id}
                    checked={selectedPlan === plan.id}
                    onChange={(e) => setSelectedPlan(e.target.value)}
                    className="accent-indigo-500"
                  />
                  <div>
                    <span className="text-sm font-semibold">{plan.label}</span>
                  </div>
                </div>
                {selectedPlan === plan.id && (
                  <Check className="w-4 h-4 text-indigo-400" />
                )}
              </label>
            ))}
          </div>
        </div>

        <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white rounded-xl hover:bg-slate-800/80 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl shadow-lg shadow-indigo-600/30 transition-all"
          >
            {isSubmitting ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            Save Plan Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
