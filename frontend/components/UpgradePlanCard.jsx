'use client';
import React, { useState } from 'react';
import { Lock, Sparkles, ShieldCheck, ArrowRight, CheckCircle2, CreditCard } from 'lucide-react';
import { api, getStoredUser, isDemoTenantAdmin } from '../lib/api';
import { getPlan } from '../config/plans';

export default function UpgradePlanCard({ featureName, requiredPlan = 'PREMIUM', activeTenant, onPlanUpgraded }) {
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const storedUser = getStoredUser();
  const isDemoAdmin = isDemoTenantAdmin(storedUser);
  const planInfo = getPlan(requiredPlan);

  const handleUpgrade = async () => {
    setIsUpgrading(true);
    setError('');

    if (!isDemoAdmin) {
      setIsUpgrading(false);
      setError('To unlock this feature, please upgrade your subscription from the Subscriptions & Plans module.');
      return;
    }

    try {
      const targetTier = (requiredPlan || 'PREMIUM').toLowerCase();
      const updatedTenant = await api.patch('/tenant/subscription', { tier: targetTier });
      setSuccess(true);
      if (onPlanUpgraded) {
        setTimeout(() => {
          onPlanUpgraded(updatedTenant.tier || targetTier);
        }, 800);
      }
    } catch (err) {
      console.error('Plan upgrade error:', err);
      setError(err.message || 'Failed to upgrade plan. Please try again.');
    } finally {
      setIsUpgrading(false);
    }
  };

  return (
    <div className="w-full min-h-[500px] flex items-center justify-center p-6">
      <div className="max-w-xl w-full glass-card p-8 text-center bg-white dark:bg-[#0b1120] border border-amber-500/30 shadow-2xl relative overflow-hidden">
        {/* Glow ambient background */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Lock Icon Header */}
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto mb-6 shadow-inner">
          <Lock size={32} />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-300 text-xs font-semibold uppercase tracking-wider mb-4">
          <Sparkles size={13} className="text-amber-500" /> {requiredPlan} Plan Feature
        </div>

        <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-3">
          Feature Lock Overlay
        </h2>

        <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 leading-relaxed">
          <span className="text-slate-900 dark:text-white font-bold">{featureName || 'This feature'}</span> requires the{' '}
          <span className="text-amber-600 dark:text-amber-400 font-extrabold">{requiredPlan}</span> plan. Upgrade your plan to unlock advanced tools and real-time reports.
        </p>

        {/* Feature comparison highlights */}
        <div className="grid grid-cols-2 gap-3 text-left mb-8 bg-slate-50 dark:bg-white/[0.03] p-4 rounded-xl border border-slate-200 dark:border-white/5">
          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
            <CheckCircle2 size={16} className="text-amber-500 shrink-0" />
            <span>Multi-Branch & Cloud ERP</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
            <CheckCircle2 size={16} className="text-amber-500 shrink-0" />
            <span>AI Demand Analytics</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
            <CheckCircle2 size={16} className="text-amber-500 shrink-0" />
            <span>RFID & DRM Reader</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
            <CheckCircle2 size={16} className="text-amber-500 shrink-0" />
            <span>WhatsApp & SMS Alerts</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl">
            {error}
          </div>
        )}

        {success ? (
          <div className="flex items-center justify-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm bg-emerald-500/10 border border-emerald-500/20 py-3.5 px-6 rounded-xl">
            <ShieldCheck size={18} /> Plan Upgraded Successfully! Unlocking Feature...
          </div>
        ) : (
          <button
            onClick={handleUpgrade}
            disabled={isUpgrading}
            className="btn btn-amber w-full sm:w-auto px-8 py-3.5 rounded-xl font-extrabold text-sm shadow-lg justify-center mx-auto"
          >
            {isUpgrading ? (
              <span>Upgrading Plan...</span>
            ) : (
              <>
                <span>Upgrade Plan to {planInfo.name} ({planInfo.priceFormatted})</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
