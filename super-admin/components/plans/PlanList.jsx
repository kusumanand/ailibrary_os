import React, { useState } from 'react';
import { 
  CreditCard, 
  Check, 
  Edit3, 
  Sparkles, 
  Layers, 
  ShieldCheck, 
  BookOpen, 
  GitBranch, 
  Users 
} from 'lucide-react';
import Badge from '../ui/Badge';
import EditPlanModal from './EditPlanModal';

export default function PlanList({
  plans = [],
  onUpdatePlan,
  isActionLoading,
}) {
  const [editingPlan, setEditingPlan] = useState(null);

  const handlePlanSave = async (tier, updatedData) => {
    await onUpdatePlan(tier, updatedData);
    setEditingPlan(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-indigo-400" />
            Subscription Tiers & Capacity Governance
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure platform-wide subscription limits, quota enforcement, and tier monetization.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const tier = plan.tier || plan.name?.toLowerCase() || 'tier';
          const monthly = plan.priceMonthly ?? plan.pricing?.monthly ?? 0;
          const annual = plan.priceAnnual ?? plan.pricing?.annual ?? 0;
          const branches = plan.maxBranches ?? plan.limits?.maxBranches ?? 1;
          const books = plan.maxBooks ?? plan.limits?.maxBooks ?? 1000;
          const members = plan.maxMembers ?? plan.limits?.maxMembers ?? 500;
          const aiQuota = plan.maxAiQueriesPerMonth ?? plan.limits?.maxAiQueriesPerMonth ?? 100;
          const features = Array.isArray(plan.features) ? plan.features : [];

          const isEnterprise = tier === 'enterprise';
          const isStandard = tier === 'standard';

          return (
            <div
              key={tier}
              className={`relative glass-panel rounded-2xl p-6 border transition-all duration-300 flex flex-col justify-between ${
                isEnterprise
                  ? 'border-emerald-500/40 shadow-lg shadow-emerald-500/10'
                  : isStandard
                  ? 'border-indigo-500/40 shadow-lg shadow-indigo-500/10'
                  : 'border-slate-800'
              }`}
            >
              {isEnterprise && (
                <div className="absolute -top-3 right-6 px-3 py-0.5 bg-emerald-500 text-slate-950 font-bold text-[10px] uppercase tracking-wider rounded-full shadow-md">
                  Most Popular Enterprise
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white capitalize">{plan.name || tier}</h3>
                  <button
                    onClick={() => setEditingPlan(plan)}
                    className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                    title="Edit Plan Limits & Pricing"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-white">${monthly}</span>
                  <span className="text-xs text-slate-400">/ month</span>
                  <span className="text-xs text-slate-500 font-mono ml-auto">(${annual}/yr)</span>
                </div>

                {/* Limits Grid */}
                <div className="mt-6 grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-slate-850">
                  <div className="flex items-center gap-2">
                    <GitBranch className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Branches</p>
                      <p className="text-xs font-bold text-white font-mono">{branches}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Book Limit</p>
                      <p className="text-xs font-bold text-white font-mono">{books >= 999999 ? 'Unlimited' : books.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">Members</p>
                      <p className="text-xs font-bold text-white font-mono">{members >= 999999 ? 'Unlimited' : members.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <div>
                      <p className="text-[10px] text-slate-500 uppercase">AI Queries</p>
                      <p className="text-xs font-bold text-white font-mono">{aiQuota}/mo</p>
                    </div>
                  </div>
                </div>

                {/* Features List */}
                <div className="mt-5 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Included Capabilities
                  </p>
                  <ul className="space-y-1.5">
                    {features.length === 0 ? (
                      <li className="text-xs text-slate-500">Core library features included.</li>
                    ) : (
                      features.map((f, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs text-slate-300">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{typeof f === 'string' ? f : f.name || JSON.stringify(f)}</span>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800">
                <button
                  onClick={() => setEditingPlan(plan)}
                  className="w-full py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-xl border border-slate-750 transition-colors"
                >
                  Configure Tier
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <EditPlanModal
        isOpen={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        plan={editingPlan}
        onSubmit={handlePlanSave}
        isSubmitting={isActionLoading}
      />
    </div>
  );
}
