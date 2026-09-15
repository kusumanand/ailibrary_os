'use client';
import React, { useState, useEffect } from 'react';
import {
  Cpu,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Mail,
  MessageSquare,
  CreditCard,
  Sparkles,
  ShieldCheck,
  Lock,
  Plus,
  Trash2,
  Edit2,
  Power,
  Webhook,
  ExternalLink,
  Info,
  Server
} from 'lucide-react';
import { settingsApi } from '../../services/settingsApi';
import IntegrationModal from './IntegrationModal';

/**
 * IntegrationsSettingsTab
 * Single Responsibility: Manages preconfigured system demo gateways and user-configured personal integrations.
 */
export default function IntegrationsSettingsTab() {
  const [customIntegrations, setCustomIntegrations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [testingId, setTestingId] = useState(null);
  const [testResults, setTestResults] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIntegration, setEditingIntegration] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchCustomIntegrations = async () => {
    try {
      const data = await settingsApi.getCustomIntegrations();
      if (Array.isArray(data)) {
        setCustomIntegrations(data);
      }
    } catch (err) {
      console.error('Failed fetching custom integrations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomIntegrations();
  }, []);

  const getIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'email': return Mail;
      case 'sms':
      case 'whatsapp': return MessageSquare;
      case 'payment': return CreditCard;
      case 'ai': return Sparkles;
      case 'drm': return ShieldCheck;
      case 'webhook': return Webhook;
      default: return Cpu;
    }
  };

  const handleTestConnection = async (integration) => {
    const id = integration.id;
    setTestingId(id);
    setErrorMsg('');

    try {
      // Real backend connection test
      const res = await settingsApi.testCustomIntegration(id);
      if (res?.testResult) {
        setTestResults(prev => ({
          ...prev,
          [id]: {
            success: res.testResult.success,
            latency: `${res.testResult.latencyMs}ms`,
            message: res.testResult.message
          }
        }));
      }
      await fetchCustomIntegrations();
    } catch (err) {
      setTestResults(prev => ({
        ...prev,
        [id]: { success: false, latency: 'ERR', message: err.message || 'Connection test failed' }
      }));
    } finally {
      setTestingId(null);
    }
  };

  const handleToggle = async (item) => {
    try {
      await settingsApi.toggleCustomIntegration(item.id, !item.isEnabled);
      await fetchCustomIntegrations();
    } catch (err) {
      alert(err.message || 'Failed to toggle integration');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this personal integration?')) return;
    try {
      await settingsApi.deleteCustomIntegration(id);
      setSuccessMsg('Integration removed successfully');
      setTimeout(() => setSuccessMsg(''), 3000);
      await fetchCustomIntegrations();
    } catch (err) {
      alert(err.message || 'Failed deleting integration');
    }
  };

  const handleSaveIntegration = async (formData) => {
    if (editingIntegration) {
      await settingsApi.updateCustomIntegration(editingIntegration.id, formData);
      setSuccessMsg('Integration updated successfully');
    } else {
      await settingsApi.createCustomIntegration(formData);
      setSuccessMsg('Integration configured and saved successfully');
    }
    setTimeout(() => setSuccessMsg(''), 3500);
    await fetchCustomIntegrations();
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Notifications */}
      {successMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <AlertCircle size={16} /> {errorMsg}
        </div>
      )}

      {/* ================= SECTION 1: MY CUSTOM INTEGRATIONS ================= */}
      <div className="bg-white dark:bg-[#111a30] rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <Server size={18} />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                Configured Service Integrations
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Your organization&apos;s private API keys, SMTP credentials, WhatsApp tokens, and webhooks with AES-256-GCM encryption at rest.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingIntegration(null);
              setModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-2xl text-xs font-extrabold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-500/20 transition flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <Plus size={15} /> Add Integration
          </button>
        </div>

        {/* List of Custom Integrations */}
        {isLoading ? (
          <div className="py-10 text-center text-xs text-slate-400">
            <RefreshCw size={20} className="animate-spin mx-auto mb-2 opacity-60" />
            Loading integrations...
          </div>
        ) : customIntegrations.length === 0 ? (
          <div className="py-12 px-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
              <Cpu size={24} />
            </div>
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">No Integrations Configured Yet</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Add your custom WhatsApp Business token, Twilio SMS API, institutional SMTP server, or payment gateway credentials.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingIntegration(null);
                setModalOpen(true);
              }}
              className="mt-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-800 dark:text-white transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} /> Configure First Integration
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customIntegrations.map((item) => {
              const Icon = getIcon(item.type);
              const testRes = testResults[item.id];
              const isEnabled = item.isEnabled;
              const status = item.status || 'untested';

              return (
                <div
                  key={item.id}
                  className={`p-5 rounded-2xl border transition-all space-y-3.5 ${
                    isEnabled
                      ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0b1329]'
                      : 'border-slate-200/50 dark:border-slate-800/40 bg-slate-100/40 dark:bg-slate-900/20 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                        <Icon size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-slate-900 dark:text-white">{item.name}</h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-slate-400 capitalize">{item.type}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-mono">
                            {item.provider}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                          !isEnabled
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                            : status === 'connected'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                            : status === 'error'
                            ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {!isEnabled ? 'Disabled' : status}
                      </span>
                    </div>
                  </div>

                  {/* Endpoint / Config Info */}
                  {item.endpointUrl && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono bg-white/50 dark:bg-black/20 p-2 rounded-xl border border-slate-200/60 dark:border-slate-800/60">
                      <span className="text-slate-400 mr-1">URL:</span> {item.endpointUrl}
                    </div>
                  )}

                  {/* Masked Credentials Summary */}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    {Object.entries(item.maskedPreview || {}).map(([key, val]) => (
                      <span key={key} className="flex items-center gap-1 font-mono text-[10px] bg-slate-200/60 dark:bg-white/5 px-2 py-0.5 rounded-md">
                        <Lock size={10} className="text-slate-400" />
                        <span className="capitalize">{key}:</span> {val}
                      </span>
                    ))}
                  </div>

                  {/* Test Result Message if available */}
                  {testRes && (
                    <div className={`text-[10px] p-2 rounded-xl border font-medium ${
                      testRes.success
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300'
                    }`}>
                      <div className="flex items-center justify-between">
                        <span>{testRes.message}</span>
                        <span className="font-mono font-bold">⚡ {testRes.latency}</span>
                      </div>
                    </div>
                  )}

                  {/* Actions Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(item)}
                        className={`p-1.5 rounded-lg border transition ${
                          isEnabled
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-400 hover:text-slate-600'
                        }`}
                        title={isEnabled ? 'Disable Integration' : 'Enable Integration'}
                      >
                        <Power size={13} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingIntegration(item);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Edit Configuration"
                      >
                        <Edit2 size={13} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                        title="Remove Integration"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTestConnection(item)}
                      disabled={testingId === item.id}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <RefreshCw size={12} className={testingId === item.id ? 'animate-spin text-purple-600' : ''} />
                      {testingId === item.id ? 'Testing Connection...' : 'Test Connection'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dynamic Integration Modal */}
      <IntegrationModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingIntegration(null);
        }}
        editingIntegration={editingIntegration}
        onSave={handleSaveIntegration}
      />
    </div>
  );
}
