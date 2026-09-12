'use client';
import React, { useState } from 'react';
import { Check, X, ArrowRight, Sparkles, CreditCard, ShieldCheck, AlertCircle, Info, Lock } from 'lucide-react';
import { api, saveAuth, getStoredUser, isDemoTenantAdmin } from '../lib/api';
import { PLANS_LIST, getPlan } from '../config/plans';

export default function SubscriptionModule({ activeTenant, setActiveTenant }) {
  const [isSwitching, setIsSwitching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [upgradeModalPlan, setUpgradeModalPlan] = useState(null);
  const [isProcessingUpgrade, setIsProcessingUpgrade] = useState(false);

  const storedUser = getStoredUser();
  const isDemoAdmin = isDemoTenantAdmin(storedUser);
  const currentTierId = (activeTenant?.tier || storedUser?.subscription_tier || 'basic').toLowerCase();

  const handleSwitchPlan = async (tierId) => {
    setErrorMessage('');
    setSuccessMessage('');
    setIsSwitching(true);
    try {
      const updated = await api.patch('/tenant/subscription', { tier: tierId });

      const authRaw = localStorage.getItem('ailibrary_auth') || localStorage.getItem('libraricore_auth');
      const auth = authRaw ? JSON.parse(authRaw) : null;
      if (storedUser && auth) {
        const newUser = { ...storedUser, subscription_tier: updated.tier };
        saveAuth(newUser, auth.tokens);
      }

      if (setActiveTenant) {
        setActiveTenant({ ...activeTenant, tier: updated.tier });
      }
      setSuccessMessage(`Successfully switched to ${getPlan(updated.tier).name} plan!`);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setErrorMessage(err.message || 'Failed to switch plan');
    } finally {
      setIsSwitching(false);
    }
  };

  const handleNormalUpgradeCheckout = async () => {
    if (!upgradeModalPlan) return;
    setIsProcessingUpgrade(true);
    setErrorMessage('');
    try {
      // Simulate real checkout gateway flow / payment verification
      setSuccessMessage(`Upgrade order for ${upgradeModalPlan.name} initiated. Please complete invoice checkout.`);
      setUpgradeModalPlan(null);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      setErrorMessage(err.message || 'Upgrade checkout failed.');
    } finally {
      setIsProcessingUpgrade(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Subscription & Plan Tiering</h1>
            {isDemoAdmin && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 uppercase tracking-wide">
                Demo Admin Sandbox
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Platform feature gating, capacity quotas & subscription governance
          </p>
        </div>
        <span className="badge badge-premium">
          <Sparkles size={13} /> Active Tier: {currentTierId.toUpperCase()}
        </span>
      </div>

      {/* Demo Account Notice Banner */}
      {isDemoAdmin ? (
        <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-900 dark:text-indigo-200 flex items-start gap-3">
          <Info size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-extrabold text-indigo-700 dark:text-indigo-300 mb-0.5">Demo Testing Mode Active</div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              As the designated demo Tenant Admin, instant direct plan switching is enabled for interactive evaluation of all tier features (Basic ↔ Standard ↔ Premium). Normal customer accounts are gated by subscription checkout.
            </p>
          </div>
        </div>
      ) : null}

      {/* Notifications */}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <AlertCircle size={16} /> {errorMessage}
        </div>
      )}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
          <ShieldCheck size={16} /> {successMessage}
        </div>
      )}

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS_LIST.map((t) => {
          const isCurrent = currentTierId === t.id.toLowerCase();
          const tierRank = { basic: 1, standard: 2, premium: 3 };
          const isUpgrade = (tierRank[t.id.toLowerCase()] || 0) > (tierRank[currentTierId] || 0);

          return (
            <div
              key={t.id}
              className={`glass-card p-6 flex flex-col justify-between transition-all duration-200 ${
                isCurrent 
                  ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-600/10 ring-2 ring-indigo-500/20' 
                  : 'hover:border-slate-300 dark:hover:border-white/20'
              }`}
            >
              <div>
                {isCurrent && (
                  <span className="badge badge-premium mb-3">
                    Current Active Plan
                  </span>
                )}
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{t.name}</h3>
                <div className="text-2xl font-black text-indigo-600 dark:text-cyan-400 my-2">{t.priceFormatted}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">{t.description}</p>

                <div className="space-y-2.5 mb-6 text-xs">
                  {t.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-2.5">
                      {f.included ? (
                        <Check size={14} className="text-emerald-500 shrink-0" />
                      ) : (
                        <X size={14} className="text-slate-400 dark:text-slate-600 shrink-0" />
                      )}
                      <span className={f.included ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400 line-through'}>
                        {f.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button depending on Account Type & Current Plan */}
              {isCurrent ? (
                <button
                  type="button"
                  disabled
                  className="btn btn-secondary w-full justify-center text-xs py-2.5 rounded-xl opacity-60 cursor-not-allowed"
                >
                  Current Active Plan
                </button>
              ) : isDemoAdmin ? (
                /* Demo Tenant Admin: Direct Instant Switch */
                <button
                  type="button"
                  className="btn btn-primary w-full justify-center text-xs py-2.5 rounded-xl font-bold cursor-pointer"
                  onClick={() => handleSwitchPlan(t.id)}
                  disabled={isSwitching}
                >
                  {isSwitching ? 'Switching...' : `Switch to ${t.name}`} <ArrowRight size={14} />
                </button>
              ) : isUpgrade ? (
                /* Real Customer: Upgrade Checkout Flow */
                <button
                  type="button"
                  className="btn btn-primary w-full justify-center text-xs py-2.5 rounded-xl font-bold cursor-pointer shadow-md"
                  onClick={() => setUpgradeModalPlan(t)}
                >
                  Upgrade to {t.name} ({t.priceFormatted}) <CreditCard size={14} />
                </button>
              ) : (
                /* Real Customer: Downgrade info / contact support */
                <div className="text-center py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 text-[11px] font-semibold">
                  Included in Current Plan
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Upgrade Checkout Modal for Real Customer Accounts */}
      {upgradeModalPlan && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Upgrade Subscription</h3>
                  <span className="text-[11px] text-slate-400">Secure Payment Checkout</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUpgradeModalPlan(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-[#0b1329] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-slate-400">Selected Plan:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">{upgradeModalPlan.name} Tier</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-slate-400">Monthly Billing:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{upgradeModalPlan.priceFormatted}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-slate-400">Applicable GST (18%):</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">₹{(upgradeModalPlan.monthlyPrice * 0.18).toFixed(2)}</span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-800 pt-2 flex justify-between items-center text-xs font-black text-purple-600 dark:text-purple-400">
                <span>Total Amount:</span>
                <span className="text-sm font-mono">₹{(upgradeModalPlan.monthlyPrice * 1.18).toFixed(2)} / month</span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                <span>Instant activation upon payment completion</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
                <span>256-bit encrypted SSL checkout</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUpgradeModalPlan(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleNormalUpgradeCheckout}
                disabled={isProcessingUpgrade}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-extrabold shadow-md shadow-purple-500/20"
              >
                {isProcessingUpgrade ? 'Processing...' : 'Proceed to Checkout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
