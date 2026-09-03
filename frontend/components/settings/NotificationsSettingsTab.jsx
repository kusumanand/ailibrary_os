'use client';
import React from 'react';
import { Bell, Save, Mail, MessageSquare, Send } from 'lucide-react';

/**
 * NotificationsSettingsTab
 * Single Responsibility: Form controls for SMTP email, Twilio SMS, and WhatsApp delivery gateways.
 */
export default function NotificationsSettingsTab({ form, onChange, onSubmit, isSaving }) {
  const gateways = [
    {
      field: 'emailNotificationsEnabled',
      label: 'SMTP Email Delivery Gateway',
      desc: 'Dispatches automated due-date reminders, checkout receipts, invoice statements & staff alerts',
      icon: Mail,
      badge: 'Primary Channel'
    },
    {
      field: 'smsNotificationsEnabled',
      label: 'Twilio SMS Text Dispatch',
      desc: 'Sends high-priority SMS alerts for overdue warnings, hold availability, and urgent notices',
      icon: MessageSquare,
      badge: 'Telecom API'
    },
    {
      field: 'whatsappNotificationsEnabled',
      label: 'WhatsApp Business API Gateway',
      desc: 'Sends direct rich interactive chat notifications with renewal buttons and payment links',
      icon: Send,
      badge: 'Conversational'
    }
  ];

  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Bell className="text-amber-600 dark:text-amber-400" size={18} />
          Notification Channels & Delivery Gateways
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Enable or disable automated patron communication channels across circulation events, reservations, and financial billing.
        </p>
      </div>

      <div className="space-y-4">
        {gateways.map((g) => {
          const Icon = g.icon;
          const isEnabled = Boolean(form[g.field]);
          return (
            <div
              key={g.field}
              className={`p-4 rounded-xl border transition flex items-center justify-between ${
                isEnabled
                  ? 'border-amber-500/30 bg-amber-500/[0.03] dark:bg-amber-500/[0.05]'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`p-2 rounded-xl mt-0.5 ${isEnabled ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-400'}`}>
                  <Icon size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-xs text-slate-900 dark:text-white">{g.label}</p>
                    <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      {g.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{g.desc}</p>
                </div>
              </div>

              <input
                type="checkbox"
                checked={isEnabled}
                onChange={(e) => onChange({ [g.field]: e.target.checked })}
                className="w-4 h-4 text-amber-600 rounded cursor-pointer ml-4 shrink-0"
              />
            </div>
          );
        })}
      </div>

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
