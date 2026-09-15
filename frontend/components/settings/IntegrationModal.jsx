'use client';
import React, { useState, useEffect } from 'react';
import {
  X,
  Cpu,
  Mail,
  MessageSquare,
  CreditCard,
  Sparkles,
  Webhook,
  Lock,
  Globe,
  Key,
  Layers,
  Save,
  ShieldCheck
} from 'lucide-react';

const INTEGRATION_TYPES = [
  { id: 'whatsapp', name: 'WhatsApp Business API', icon: MessageSquare, category: 'Communications' },
  { id: 'sms', name: 'SMS Gateway', icon: MessageSquare, category: 'Communications' },
  { id: 'email', name: 'Email Gateway (SMTP / API)', icon: Mail, category: 'Communications' },
  { id: 'payment', name: 'Payment Gateway', icon: CreditCard, category: 'Finance' },
  { id: 'ai', name: 'AI Intelligence Engine', icon: Sparkles, category: 'Automation' },
  { id: 'webhook', name: 'Custom Webhook / REST API', icon: Webhook, category: 'Developer' }
];

const PROVIDERS_BY_TYPE = {
  whatsapp: [
    { id: 'meta_cloud', name: 'Meta WhatsApp Cloud API' },
    { id: 'twilio_whatsapp', name: 'Twilio WhatsApp' },
    { id: 'custom_whatsapp', name: 'Custom WhatsApp Provider' }
  ],
  sms: [
    { id: 'twilio', name: 'Twilio SMS' },
    { id: 'aws_sns', name: 'Amazon SNS' },
    { id: 'msg91', name: 'MSG91 Gateway' },
    { id: 'custom_sms', name: 'Custom SMS Gateway' }
  ],
  email: [
    { id: 'smtp', name: 'Custom SMTP Server' },
    { id: 'sendgrid', name: 'Twilio SendGrid API' },
    { id: 'aws_ses', name: 'Amazon SES' },
    { id: 'resend', name: 'Resend Email API' }
  ],
  payment: [
    { id: 'razorpay', name: 'Razorpay Payment Gateway' },
    { id: 'stripe', name: 'Stripe Payments' },
    { id: 'cashfree', name: 'Cashfree Payments' }
  ],
  ai: [
    { id: 'openai', name: 'OpenAI (GPT-4o / ChatGPT)' },
    { id: 'gemini', name: 'Google Gemini Pro' },
    { id: 'anthropic', name: 'Anthropic Claude' },
    { id: 'ollama', name: 'Ollama / Self-Hosted Local AI' },
    { id: 'custom_ai', name: 'Custom OpenAI-Compatible API' }
  ],
  webhook: [
    { id: 'generic_webhook', name: 'Generic JSON Webhook' },
    { id: 'rest_api', name: 'REST API Endpoint' }
  ]
};

export default function IntegrationModal({
  isOpen,
  onClose,
  editingIntegration,
  onSave
}) {
  const [type, setType] = useState('whatsapp');
  const [provider, setProvider] = useState('meta_cloud');
  const [name, setName] = useState('');
  const [endpointUrl, setEndpointUrl] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [config, setConfig] = useState({});
  const [credentials, setCredentials] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (editingIntegration) {
      setType(editingIntegration.type || 'whatsapp');
      setProvider(editingIntegration.provider || 'meta_cloud');
      setName(editingIntegration.name || '');
      setEndpointUrl(editingIntegration.endpointUrl || '');
      setIsEnabled(editingIntegration.isEnabled ?? true);
      setConfig(editingIntegration.config || {});
      setCredentials({});
      setErrorMsg('');
    } else {
      setType('whatsapp');
      setProvider('meta_cloud');
      setName('Official Library WhatsApp');
      setEndpointUrl('');
      setIsEnabled(true);
      setConfig({ environment: 'sandbox' });
      setCredentials({});
      setErrorMsg('');
    }
  }, [editingIntegration, isOpen]);

  const handleTypeChange = (newType) => {
    setType(newType);
    const availableProviders = PROVIDERS_BY_TYPE[newType] || [];
    const firstProvider = availableProviders[0]?.id || 'custom';
    setProvider(firstProvider);

    if (!editingIntegration) {
      const defaultNames = {
        whatsapp: 'Official Library WhatsApp',
        sms: 'Library SMS Gateway',
        email: 'Institutional SMTP Server',
        payment: 'Library Fine Collection Gateway',
        ai: 'AI Intelligence Assistant',
        webhook: 'Campus ERP Sync Webhook'
      };
      setName(defaultNames[newType] || 'Custom Integration');
      setConfig({});
      setCredentials({});
    }
  };

  const handleConfigChange = (key, value) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleCredChange = (key, value) => {
    setCredentials((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      await onSave({
        name,
        type,
        provider,
        endpointUrl: endpointUrl.trim() || undefined,
        config,
        credentials: Object.keys(credentials).length > 0 ? credentials : undefined,
        isEnabled
      });
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed saving integration configuration');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const masked = editingIntegration?.maskedPreview || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c1328] p-6 sm:p-8 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Cpu size={22} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                {editingIntegration ? 'Edit Integration Configuration' : 'Configure New Integration'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Connect your real third-party service provider securely
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
          >
            <X size={18} />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 mb-5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
            {errorMsg}
          </div>
        )}

        <form autoComplete="off" onSubmit={handleSubmit} className="space-y-5">
          {/* Integration Type Selector (only on create) */}
          {!editingIntegration && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                1. Select Integration Type *
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {INTEGRATION_TYPES.map((t) => {
                  const Icon = t.icon;
                  const isSelected = type === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTypeChange(t.id)}
                      className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/60 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 ring-2 ring-purple-500/20'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <Icon size={16} />
                        <span className="text-[11px] font-bold">{t.name}</span>
                      </div>
                      <span className="text-[9px] text-slate-400 uppercase tracking-wider">{t.category}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Integration Name & Provider Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Integration Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Official WhatsApp Channel"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Service Provider *
              </label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500"
              >
                {(PROVIDERS_BY_TYPE[type] || []).map((p) => (
                  <option key={p.id} value={p.id} className="dark:bg-[#0c1328]">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* DYNAMIC PROVIDER FIELDS */}
          <div className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#070d1e]/80 space-y-4">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-purple-600 dark:text-cyan-400" />
              {type.toUpperCase()} Specific Credentials & Parameters
            </h4>

            {/* WHATSAPP SPECIFIC */}
            {type === 'whatsapp' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Phone Number ID (Meta Graph API)
                  </label>
                  <input
                    type="text"
                    value={config.phoneNumberId || ''}
                    onChange={(e) => handleConfigChange('phoneNumberId', e.target.value)}
                    placeholder="e.g. 109823487192834"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    WhatsApp Access Token / API Key * {masked.apiKey && <span className="text-[10px] text-emerald-500 font-mono">({masked.apiKey})</span>}
                  </label>
                  <input
                    type="password"
                    value={credentials.apiKey || ''}
                    onChange={(e) => handleCredChange('apiKey', e.target.value)}
                    placeholder={editingIntegration ? 'Leave blank to keep existing encrypted token' : 'EAABw... (System User Token)'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Custom API Endpoint (Optional)
                  </label>
                  <input
                    type="url"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    placeholder="https://graph.facebook.com/v18.0"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            {/* SMS SPECIFIC */}
            {type === 'sms' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Account SID / Username
                    </label>
                    <input
                      type="text"
                      value={config.accountSid || ''}
                      onChange={(e) => handleConfigChange('accountSid', e.target.value)}
                      placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxx"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Sender ID / From Number
                    </label>
                    <input
                      type="text"
                      value={config.senderId || ''}
                      onChange={(e) => handleConfigChange('senderId', e.target.value)}
                      placeholder="e.g. LIBNOTIF or +1234567890"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Auth Token / API Key * {masked.apiKey && <span className="text-[10px] text-emerald-500 font-mono">({masked.apiKey})</span>}
                  </label>
                  <input
                    type="password"
                    value={credentials.apiKey || ''}
                    onChange={(e) => handleCredChange('apiKey', e.target.value)}
                    placeholder={editingIntegration ? 'Leave blank to keep existing secret' : 'Auth Token or Secret API Key'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
            )}

            {/* EMAIL SPECIFIC */}
            {type === 'email' && (
              <div className="space-y-3">
                {provider === 'smtp' ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          SMTP Host *
                        </label>
                        <input
                          type="text"
                          required
                          value={config.smtpHost || ''}
                          onChange={(e) => handleConfigChange('smtpHost', e.target.value)}
                          placeholder="smtp.gmail.com or mail.library.edu"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          Port *
                        </label>
                        <input
                          type="number"
                          value={config.smtpPort || 587}
                          onChange={(e) => handleConfigChange('smtpPort', parseInt(e.target.value, 10))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          Username / Email *
                        </label>
                        <input
                          type="text"
                          value={config.smtpUser || ''}
                          onChange={(e) => handleConfigChange('smtpUser', e.target.value)}
                          placeholder="notifications@library.edu"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                          Password / App Password * {masked.password && <span className="text-[10px] text-emerald-500 font-mono">({masked.password})</span>}
                        </label>
                        <input
                          type="password"
                          value={credentials.password || ''}
                          onChange={(e) => handleCredChange('password', e.target.value)}
                          placeholder={editingIntegration ? 'Leave blank to keep existing password' : '••••••••••••'}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      API Key * {masked.apiKey && <span className="text-[10px] text-emerald-500 font-mono">({masked.apiKey})</span>}
                    </label>
                    <input
                      type="password"
                      value={credentials.apiKey || ''}
                      onChange={(e) => handleCredChange('apiKey', e.target.value)}
                      placeholder={editingIntegration ? 'Leave blank to keep existing API key' : 're_123456789... or SG.123...'}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      From Email Address
                    </label>
                    <input
                      type="email"
                      value={config.fromEmail || ''}
                      onChange={(e) => handleConfigChange('fromEmail', e.target.value)}
                      placeholder="no-reply@library.edu"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      From Sender Name
                    </label>
                    <input
                      type="text"
                      value={config.fromName || ''}
                      onChange={(e) => handleConfigChange('fromName', e.target.value)}
                      placeholder="LIBRARICORE Central Circulation"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* PAYMENT SPECIFIC */}
            {type === 'payment' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Environment Mode
                    </label>
                    <select
                      value={config.environment || 'sandbox'}
                      onChange={(e) => handleConfigChange('environment', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="sandbox">Sandbox / Test Mode</option>
                      <option value="production">Production / Live Mode</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Public Key / Key ID * {masked.keyId && <span className="text-[10px] text-emerald-500 font-mono">({masked.keyId})</span>}
                    </label>
                    <input
                      type="text"
                      value={credentials.keyId || config.keyId || ''}
                      onChange={(e) => {
                        handleCredChange('keyId', e.target.value);
                        handleConfigChange('keyId', e.target.value);
                      }}
                      placeholder="rzp_test_... or pk_test_..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Secret Key / Key Secret * {masked.secretKey && <span className="text-[10px] text-emerald-500 font-mono">({masked.secretKey})</span>}
                  </label>
                  <input
                    type="password"
                    value={credentials.secretKey || ''}
                    onChange={(e) => handleCredChange('secretKey', e.target.value)}
                    placeholder={editingIntegration ? 'Leave blank to retain current encrypted secret' : 'sk_test_... or rzp_secret_...'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
            )}

            {/* AI SPECIFIC */}
            {type === 'ai' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Model Identifier
                    </label>
                    <input
                      type="text"
                      value={config.model || ''}
                      onChange={(e) => handleConfigChange('model', e.target.value)}
                      placeholder="e.g. gpt-4o, gemini-1.5-pro, llama3"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      API Base URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={endpointUrl}
                      onChange={(e) => setEndpointUrl(e.target.value)}
                      placeholder="https://api.openai.com/v1"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    API Key * {masked.apiKey && <span className="text-[10px] text-emerald-500 font-mono">({masked.apiKey})</span>}
                  </label>
                  <input
                    type="password"
                    value={credentials.apiKey || ''}
                    onChange={(e) => handleCredChange('apiKey', e.target.value)}
                    placeholder={editingIntegration ? 'Leave blank to retain current key' : 'sk-proj-... or AIzaSy...'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
            )}

            {/* WEBHOOK / CUSTOM API */}
            {type === 'webhook' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      Webhook Endpoint URL *
                    </label>
                    <input
                      type="url"
                      required
                      value={endpointUrl}
                      onChange={(e) => setEndpointUrl(e.target.value)}
                      placeholder="https://api.campus.edu/webhooks/library"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      HTTP Method
                    </label>
                    <select
                      value={config.httpMethod || 'POST'}
                      onChange={(e) => handleConfigChange('httpMethod', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="GET">GET</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Bearer Token / Webhook Secret {masked.token && <span className="text-[10px] text-emerald-500 font-mono">({masked.token})</span>}
                  </label>
                  <input
                    type="password"
                    value={credentials.token || ''}
                    onChange={(e) => handleCredChange('token', e.target.value)}
                    placeholder={editingIntegration ? 'Leave blank to retain token' : 'Optional secret bearer token'}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/20 text-xs text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Enable / Disable Checkbox */}
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isEnabled"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 border-slate-300 dark:border-slate-700"
            />
            <label htmlFor="isEnabled" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              Enable this integration immediately for library operations
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-500/20 transition flex items-center gap-1.5"
            >
              <Save size={14} />
              {isSubmitting ? 'Saving Configuration...' : editingIntegration ? 'Save Changes' : 'Create Integration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
