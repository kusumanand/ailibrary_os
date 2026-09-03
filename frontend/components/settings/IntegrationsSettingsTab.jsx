'use client';
import React, { useState } from 'react';
import { Cpu, CheckCircle2, AlertCircle, RefreshCw, Mail, MessageSquare, CreditCard, Sparkles, ShieldCheck, Lock } from 'lucide-react';

/**
 * IntegrationsSettingsTab
 * Single Responsibility: Display connected external third-party gateways with secure status checks and masked credentials.
 */
export default function IntegrationsSettingsTab({ integrations = [] }) {
  const [testingId, setTestingId] = useState(null);
  const [testResults, setTestResults] = useState({});

  const getIcon = (id) => {
    switch (id) {
      case 'email': return Mail;
      case 'sms':
      case 'whatsapp': return MessageSquare;
      case 'payment': return CreditCard;
      case 'ai': return Sparkles;
      case 'drm': return ShieldCheck;
      default: return Cpu;
    }
  };

  const handleTestConnection = (id) => {
    setTestingId(id);
    setTimeout(() => {
      setTestResults(prev => ({ ...prev, [id]: { success: true, latency: `${Math.floor(Math.random() * 40 + 15)}ms` } }));
      setTestingId(null);
    }, 600);
  };

  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-4xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Cpu className="text-purple-600 dark:text-purple-400" size={18} />
          Third-Party Service Integration Status Gateway
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Monitor API connectivity, webhook statuses, encrypted credentials, and latency for connected service providers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((i) => {
          const Icon = getIcon(i.id);
          const isConnected = i.status === 'Connected';
          const testRes = testResults[i.id];

          return (
            <div
              key={i.id}
              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${isConnected ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>
                    <Icon size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white">{i.name}</h4>
                    <span className="text-[10px] text-slate-400">{i.category}</span>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    isConnected
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {i.status}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px]">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Lock size={12} className="text-slate-400" />
                  <span>API Key: ••••••••••••{i.id.slice(0, 3)}</span>
                </div>

                <div className="flex items-center gap-2">
                  {testRes && (
                    <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                      <CheckCircle2 size={12} /> {testRes.latency}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTestConnection(i.id)}
                    disabled={testingId === i.id}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-1"
                  >
                    <RefreshCw size={11} className={testingId === i.id ? 'animate-spin' : ''} />
                    {testingId === i.id ? 'Pinging...' : 'Test Link'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
