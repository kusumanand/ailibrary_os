import React, { useState, useEffect } from 'react';
import { Building2, Globe, Mail, ShieldAlert, Check, X } from 'lucide-react';
import Modal from '../ui/Modal';
import { TENANT_PLANS } from '../../lib/constants';

export default function CreateTenantModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}) {
  const [formData, setFormData] = useState({
    name: '',
    subdomain: '',
    planTier: 'standard',
    adminEmail: '',
    adminName: '',
  });
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: '',
        subdomain: '',
        planTier: 'standard',
        adminEmail: '',
        adminName: '',
      });
      setValidationError('');
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'subdomain') {
      setFormData((prev) => ({
        ...prev,
        subdomain: value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.subdomain.trim()) {
      setValidationError('Tenant name and subdomain are required.');
      return;
    }
    setValidationError('');
    onSubmit(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Provision New Library Tenant"
      description="Create a dedicated tenant instance with isolated database scoping and initial subscription tier."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 pt-2">
        {validationError && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Tenant Organization Name
          </label>
          <div className="relative">
            <Building2 className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              name="name"
              placeholder="e.g. Stanford Central Library"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
            Subdomain Identifier
          </label>
          <div className="relative flex items-center">
            <Globe className="w-4 h-4 absolute left-3 text-slate-500" />
            <input
              type="text"
              name="subdomain"
              placeholder="e.g. stanford-lib"
              value={formData.subdomain}
              onChange={handleChange}
              required
              className="w-full pl-9 pr-28 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors font-mono"
            />
            <span className="absolute right-3 text-xs text-slate-500 font-mono select-none">
              .libraricore.io
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Initial Subscription Tier
            </label>
            <select
              name="planTier"
              value={formData.planTier}
              onChange={handleChange}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors capitalize"
            >
              {TENANT_PLANS.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Admin Contact Email (Optional)
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="email"
                name="adminEmail"
                placeholder="admin@tenant.edu"
                value={formData.adminEmail}
                onChange={handleChange}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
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
            Provision Tenant
          </button>
        </div>
      </form>
    </Modal>
  );
}
