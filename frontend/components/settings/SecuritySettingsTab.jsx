'use client';
import React, { useState, useEffect } from 'react';
import { Lock, Save, ShieldAlert, KeyRound, CheckCircle2 } from 'lucide-react';
import { settingsApi } from '../../services/settingsApi';

/**
 * SecuritySettingsTab
 * Single Responsibility: Controls for account lockout thresholds, session timeouts, and audit retention policies.
 */
export default function SecuritySettingsTab() {
  const [securityForm, setSecurityForm] = useState({
    maxFailedLogins: 5,
    accountLockMinutes: 30,
    sessionTimeoutMinutes: 120,
    auditRetentionDays: 365
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    let isMounted = true;
    settingsApi.getSecuritySettings()
      .then((data) => {
        if (isMounted && data) {
          setSecurityForm({
            maxFailedLogins: data.maxFailedLogins ?? 5,
            accountLockMinutes: data.accountLockMinutes ?? 30,
            sessionTimeoutMinutes: data.sessionTimeoutMinutes ?? 120,
            auditRetentionDays: data.auditRetentionDays ?? 365
          });
        }
      })
      .catch((err) => {
        console.error('Failed loading security settings:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => { isMounted = false; };
  }, []);

  const handleSaveSecurity = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    setSaveSuccess(false);

    try {
      const updated = await settingsApi.updateSecuritySettings(securityForm);
      setSecurityForm(prev => ({ ...prev, ...updated }));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update security settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="text-slate-400 text-xs p-8 text-center font-semibold">Loading Security Policies...</div>;
  }

  return (
    <form onSubmit={handleSaveSecurity} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Lock className="text-rose-600 dark:text-rose-400" size={18} />
              Security Governance & Session Policies
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure brute-force defense limits, automatic account lockout timers, idle session termination, and audit log compliance retention.
            </p>
          </div>
          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
            RBAC ENFORCED
          </span>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-600 flex items-center gap-2">
          <CheckCircle2 size={16} /> Security parameters successfully updated and applied across authentication guards.
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-bold text-rose-600 flex items-center gap-2">
          <ShieldAlert size={16} /> {errorMsg}
        </div>
      )}

      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Authentication & Lockout Protection</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Max Failed Login Attempts
            </label>
            <input
              type="number"
              min="1"
              max="20"
              value={securityForm.maxFailedLogins}
              onChange={(e) => setSecurityForm({ ...securityForm, maxFailedLogins: parseInt(e.target.value, 10) || 5 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Consecutive bad passwords before temporary account suspension</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Account Lockout Duration (Minutes)
            </label>
            <input
              type="number"
              min="5"
              max="1440"
              value={securityForm.accountLockMinutes}
              onChange={(e) => setSecurityForm({ ...securityForm, accountLockMinutes: parseInt(e.target.value, 10) || 30 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Duration a locked user must wait before re-attempting authentication</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Idle Session Inactivity Timeout (Minutes)
            </label>
            <select
              value={securityForm.sessionTimeoutMinutes}
              onChange={(e) => setSecurityForm({ ...securityForm, sessionTimeoutMinutes: parseInt(e.target.value, 10) })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="15">15 minutes (High Security)</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes (1 Hour)</option>
              <option value="120">120 minutes (2 Hours - Recommended)</option>
              <option value="480">480 minutes (8 Hours Full Workday)</option>
            </select>
            <span className="text-[10px] text-slate-400">Automatically invalidates JWT tokens on inactive browser tabs</span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Audit Log Historical Retention (Days)
            </label>
            <select
              value={securityForm.auditRetentionDays}
              onChange={(e) => setSecurityForm({ ...securityForm, auditRetentionDays: parseInt(e.target.value, 10) })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="90">90 days (Quarterly)</option>
              <option value="180">180 days (Semi-Annual)</option>
              <option value="365">365 days (1 Year - Standard Compliance)</option>
              <option value="730">730 days (2 Years Enterprise)</option>
            </select>
            <span className="text-[10px] text-slate-400">Duration security audit trails are preserved for forensics</span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Security Policies'}
        </button>
      </div>
    </form>
  );
}
