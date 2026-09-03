import React, { useState, useEffect } from 'react';
import { CreditCard, Check, ShieldAlert, Sparkles, Sliders } from 'lucide-react';
import Modal from '../ui/Modal';

export default function EditPlanModal({
  isOpen,
  onClose,
  plan,
  onSubmit,
  isSubmitting,
}) {
  const [formData, setFormData] = useState({
    name: '',
    priceMonthly: 0,
    priceAnnual: 0,
    maxBranches: 1,
    maxBooks: 1000,
    maxMembers: 500,
    maxAiQueriesPerMonth: 100,
    features: [],
  });

  const [featureInput, setFeatureInput] = useState('');

  useEffect(() => {
    if (plan) {
      setFormData({
        name: plan.name || plan.tier || '',
        priceMonthly: plan.priceMonthly ?? plan.pricing?.monthly ?? 0,
        priceAnnual: plan.priceAnnual ?? plan.pricing?.annual ?? 0,
        maxBranches: plan.maxBranches ?? plan.limits?.maxBranches ?? 1,
        maxBooks: plan.maxBooks ?? plan.limits?.maxBooks ?? 1000,
        maxMembers: plan.maxMembers ?? plan.limits?.maxMembers ?? 500,
        maxAiQueriesPerMonth: plan.maxAiQueriesPerMonth ?? plan.limits?.maxAiQueriesPerMonth ?? 100,
        features: Array.isArray(plan.features) ? plan.features : [],
      });
    }
  }, [plan]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value,
    }));
  };

  const handleAddFeature = () => {
    if (!featureInput.trim()) return;
    setFormData((prev) => ({
      ...prev,
      features: [...prev.features, featureInput.trim()],
    }));
    setFeatureInput('');
  };

  const handleRemoveFeature = (idx) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!plan) return;
    const tier = plan.tier || plan.name?.toLowerCase();
    onSubmit(tier, formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Configure Subscription Tier: ${plan?.name || plan?.tier || 'Plan'}`}
      description="Update pricing rates, capacity thresholds, quota allocations, and enabled enterprise features."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Monthly Price (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-500 font-bold text-sm">$</span>
              <input
                type="number"
                name="priceMonthly"
                min="0"
                step="1"
                value={formData.priceMonthly}
                onChange={handleChange}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Annual Price (USD)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-500 font-bold text-sm">$</span>
              <input
                type="number"
                name="priceAnnual"
                min="0"
                step="1"
                value={formData.priceAnnual}
                onChange={handleChange}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors font-mono"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
              Max Branches
            </label>
            <input
              type="number"
              name="maxBranches"
              min="1"
              value={formData.maxBranches}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
              Max Books
            </label>
            <input
              type="number"
              name="maxBooks"
              min="100"
              step="500"
              value={formData.maxBooks}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
              Max Members
            </label>
            <input
              type="number"
              name="maxMembers"
              min="50"
              step="100"
              value={formData.maxMembers}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 uppercase mb-1">
              AI Quota / Mo
            </label>
            <input
              type="number"
              name="maxAiQueriesPerMonth"
              min="0"
              step="50"
              value={formData.maxAiQueriesPerMonth}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Included Feature Flags & Capabilities
          </label>
          <div className="flex items-center gap-2 mb-2">
            <input
              type="text"
              placeholder="Add feature capability..."
              value={featureInput}
              onChange={(e) => setFeatureInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddFeature();
                }
              }}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-750 text-white text-xs focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={handleAddFeature}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-750 text-white text-xs font-semibold rounded-xl border border-slate-700"
            >
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 bg-slate-950/40 rounded-xl border border-slate-800/80">
            {formData.features.map((feat, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs"
              >
                <span>{feat}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFeature(idx)}
                  className="hover:text-rose-400"
                >
                  ×
                </button>
              </span>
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
            Update Plan Tier
          </button>
        </div>
      </form>
    </Modal>
  );
}
