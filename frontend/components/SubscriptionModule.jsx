'use client';
import React, { useState } from 'react';
import { Check, X, ArrowRight, Sparkles, Building2, ShieldCheck } from 'lucide-react';
import { api, saveAuth, getStoredUser } from '../lib/api';

export default function SubscriptionModule({ activeTenant, setActiveTenant }) {
  const [isSwitching, setIsSwitching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const tiers = [
    {
      id: 'basic',
      name: 'Basic Plan',
      price: '₹3,999 / mo',
      desc: 'Single branch libraries & school reading rooms',
      features: [
        { label: 'Single Branch Isolation', included: true },
        { label: 'Up to 5,000 Book Inventory', included: true },
        { label: 'Core Issue & Return System', included: true },
        { label: 'Email Notifications Gateway', included: true },
        { label: 'SMS & WhatsApp Gateway', included: false },
        { label: 'ERP & Procurement Workflow', included: false },
        { label: 'DRM E-Book Digital Reader', included: false },
        { label: 'AI Demand Forecasting Engine', included: false }
      ]
    },
    {
      id: 'standard',
      name: 'Standard Plan',
      price: '₹15,999 / mo',
      desc: 'Multi-branch public libraries & municipal networks',
      features: [
        { label: 'Up to 5 Multi-Branch Support', included: true },
        { label: 'Up to 25,000 Book Inventory', included: true },
        { label: 'Core Issue & Return System', included: true },
        { label: 'Email, SMS & WhatsApp Gateway', included: true },
        { label: 'ERP & Procurement Workflow', included: true },
        { label: 'Branch Comparison Analytics', included: true },
        { label: 'DRM E-Book Digital Reader', included: false },
        { label: 'AI Demand Forecasting Engine', included: false }
      ]
    },
    {
      id: 'premium',
      name: 'Premium Enterprise',
      price: '₹39,999 / mo',
      desc: 'University systems & large multi-branch networks',
      features: [
        { label: 'Unlimited Multi-Branch Support', included: true },
        { label: 'Unlimited Book Inventory', included: true },
        { label: 'Core Issue & Return System', included: true },
        { label: 'All Gateways (Email, SMS, WA, Push)', included: true },
        { label: 'ERP & Procurement Workflow', included: true },
        { label: 'DRM E-Book Digital Reader', included: true },
        { label: 'AI Demand Forecasting Engine', included: true },
        { label: '2FA & Encrypted Backups', included: true }
      ]
    }
  ];

  const handleSwitchPlan = async (tierId) => {
    setErrorMessage('');
    setIsSwitching(true);
    try {
      const updated = await api.patch('/tenant/subscription', { tier: tierId });

      const storedUser = getStoredUser();
      const authRaw = localStorage.getItem('ailibrary_auth');
      const auth = authRaw ? JSON.parse(authRaw) : null;
      if (storedUser && auth) {
        const newUser = { ...storedUser, subscription_tier: updated.tier };
        saveAuth(newUser, auth.tokens);
      }

      setActiveTenant({ ...activeTenant, tier: updated.tier });
    } catch (err) {
      setErrorMessage(err.message || 'Failed to switch plan');
    } finally {
      setIsSwitching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Subscription & Plan Tiering</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Dynamic feature gating, branch limits & subscription tier controls
          </p>
        </div>
        <span className="badge badge-premium">
          <Sparkles size={13} /> Active Tier: {(activeTenant?.tier || 'basic').toUpperCase()}
        </span>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {errorMessage}
        </div>
      )}

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {tiers.map((t) => {
          const isCurrent = activeTenant?.tier === t.id;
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
                <div className="text-2xl font-black text-indigo-600 dark:text-cyan-400 my-2">{t.price}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">{t.desc}</p>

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

              {isCurrent ? (
                <button className="btn btn-secondary w-full justify-center text-xs py-2.5 rounded-xl opacity-60 cursor-not-allowed">
                  Current Active Plan
                </button>
              ) : (
                <button
                  className="btn btn-primary w-full justify-center text-xs py-2.5 rounded-xl"
                  onClick={() => handleSwitchPlan(t.id)}
                  disabled={isSwitching}
                >
                  {isSwitching ? 'Switching...' : `Switch to ${t.name}`} <ArrowRight size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
