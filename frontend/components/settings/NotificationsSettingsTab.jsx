'use client';
import React, { useState, useEffect } from 'react';
import {
  Bell,
  Save,
  Mail,
  CheckCircle2,
  AlertCircle,
  Play,
  ShieldCheck,
  Zap,
  RefreshCw
} from 'lucide-react';
import { api } from '../../lib/api';

/**
 * NotificationsSettingsTab
 * Email & In-App Real-Time Communication Gateways & Event Trigger Controls
 */
export default function NotificationsSettingsTab({ form, onChange, onSubmit, isSaving }) {
  const [providerStatuses, setProviderStatuses] = useState(null);
  const [testingChannel, setTestingChannel] = useState(null);
  const [testResult, setTestResult] = useState(null);
  const [testEmail, setTestEmail] = useState('');

  useEffect(() => {
    // Fetch live provider status from backend
    api.get('/notifications/providers')
      .then(res => {
        const providersData = res?.providers || res || {};
        setProviderStatuses(providersData);
      })
      .catch(() => null);
  }, []);

  const handleTestChannel = async (channel) => {
    setTestingChannel(channel);
    setTestResult(null);
    try {
      const res = await api.post('/notifications/providers/test', {
        channel,
        recipient: channel === 'email' ? (testEmail || form.email || 'admin@demo-library.com') : undefined,
        templateName: 'GENERAL_NOTIFICATION',
        variables: {
          library_name: form.libraryName || 'AI Library OS',
          user_name: 'Library Administrator',
          subject: `Test Dispatch from ${channel.toUpperCase()} Gateway`,
          body: `This is a test notification verifying the ${channel.toUpperCase()} communication gateway connection.`
        }
      });

      setTestResult({
        channel,
        success: res.success !== false,
        message: res.message || `${channel.toUpperCase()} test message dispatched successfully!`
      });
      setTimeout(() => setTestResult(null), 5000);
    } catch (err) {
      setTestResult({
        channel,
        success: false,
        message: err.message || `Failed to dispatch test ${channel} message`
      });
    } finally {
      setTestingChannel(null);
    }
  };

  const gateways = [
    {
      field: 'emailNotificationsEnabled',
      channelId: 'email',
      label: 'SMTP Email Delivery Gateway',
      desc: 'Dispatches branded HTML checkout receipts, due-date notices, hold pickups, and password reset links.',
      icon: Mail,
      badge: 'Primary Channel',
      badgeColor: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      statusText: providerStatuses?.email?.mode || 'Live SMTP Transport (Active)',
      color: 'text-indigo-600 dark:text-indigo-400',
      bgColor: 'bg-indigo-500/10'
    },
    {
      field: 'inAppNotificationsEnabled',
      channelId: 'in_app',
      label: 'In-App Real-Time Notification Bell',
      desc: 'Real-time operational alerts, loan overdue triage, member requests, and audit logs delivered directly to the dashboard inbox.',
      icon: Bell,
      badge: 'Built-in Engine',
      badgeColor: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
      statusText: 'Connected (PostgreSQL Queue)',
      color: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-500/10',
      alwaysOn: true
    }
  ];

  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-4xl min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Bell className="text-amber-600 dark:text-amber-400" size={18} />
            Notification Channels & Delivery Gateways
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure email delivery adapters, in-app notification routing, and automated communication triggers across library operations.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50 shrink-0"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Notification Settings'}
        </button>
      </div>

      {/* Test feedback alert */}
      {testResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 animate-in fade-in ${
            testResult.success
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          }`}
        >
          {testResult.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{testResult.message}</span>
        </div>
      )}

      {/* Section 1: Gateways & Channel Adapters */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Active Delivery Gateways & Provider Adapters
          </h4>
          <span className="text-[11px] text-slate-400 font-medium">Email & In-App Channels</span>
        </div>

        <div className="space-y-3">
          {gateways.map((g) => {
            const Icon = g.icon;
            const isEnabled = g.alwaysOn ? true : Boolean(form[g.field]);
            const isTesting = testingChannel === g.channelId;

            return (
              <div
                key={g.field}
                className={`p-4 rounded-2xl border transition ${
                  isEnabled
                    ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] shadow-xs'
                    : 'border-slate-100 dark:border-slate-850 bg-slate-50/60 dark:bg-[#0b1329]/40 opacity-70'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {/* Gateway Details */}
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <div className={`p-2.5 rounded-xl mt-0.5 shrink-0 ${isEnabled ? `${g.bgColor} ${g.color}` : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>
                      <Icon size={20} />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-xs text-slate-900 dark:text-white">{g.label}</p>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${g.badgeColor}`}>
                          {g.badge}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          {g.statusText}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{g.desc}</p>
                    </div>
                  </div>

                  {/* Channel Controls */}
                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      disabled={isTesting || !isEnabled}
                      onClick={() => handleTestChannel(g.channelId)}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-700 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                      title={`Send a test ${g.label} message`}
                    >
                      {isTesting ? <RefreshCw size={12} className="animate-spin" /> : <Play size={12} className="text-amber-500" />}
                      Test Dispatch
                    </button>

                    {g.alwaysOn ? (
                      <span className="text-[10px] font-bold px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                        Always On
                      </span>
                    ) : (
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={(e) => onChange({ [g.field]: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
                      </label>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2: Automated Notification Event Triggers */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Zap className="text-amber-500" size={16} />
            Automated Notification Event Triggers
          </h4>
          <span className="text-[11px] text-slate-400">Standard Project Templates</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            {
              title: 'Circulation & Due-Date Warnings',
              desc: 'Dispatches instant borrow receipts, 48h smart due-date reminders, and overdue loan fine alerts.',
              channels: ['Email', 'In-App'],
              icon: '📚'
            },
            {
              title: 'Hold Availability & Pickup Ready',
              desc: 'Notifies members immediately when a requested reserved book is held at the desk for collection.',
              channels: ['Email', 'In-App'],
              icon: '🔖'
            },
            {
              title: 'Fine Payments & Billing Statements',
              desc: 'Generates automated tax invoices and receipt vouchers upon fee clearance and plan upgrades.',
              channels: ['Email', 'In-App'],
              icon: '💳'
            },
            {
              title: 'Security, OTP & Password Resets',
              desc: 'High-priority transactional delivery for account recovery links and staff authentications.',
              channels: ['Email', 'In-App'],
              icon: '🔐'
            }
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] space-y-2"
            >
              <div className="flex items-center justify-between">
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>{item.icon}</span> {item.title}
                </p>
                <div className="flex items-center gap-1">
                  {item.channels.map(ch => (
                    <span key={ch} className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-white dark:bg-[#111a30] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Live System Status Summary */}
      <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-amber-600 text-white shrink-0 shadow-xs">
          <ShieldCheck size={18} />
        </div>
        <div className="text-xs">
          <p className="font-extrabold text-slate-900 dark:text-white">Email & In-App Communication Engine Active</p>
          <p className="text-slate-600 dark:text-slate-400 mt-0.5 text-[11px]">
            Transactional emails and in-app dashboard alerts are routed deterministically via the backend communication pipeline with automatic template rendering, audit logging, and member preferences.
          </p>
        </div>
      </div>

      {/* Save Button */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Notification Settings'}
        </button>
      </div>
    </form>
  );
}
