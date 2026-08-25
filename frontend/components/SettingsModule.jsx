'use client';
import React, { useState, useEffect } from 'react';
import { Settings, Save, Calendar, Plus, Trash2, Bell, CreditCard, Pencil, X } from 'lucide-react';
import { api } from '../lib/api';

const TABS = [
  { id: 'general', label: 'General Rules', icon: Settings },
  { id: 'holidays', label: 'Holiday Calendar', icon: Calendar },
  { id: 'notifications', label: 'Notification Gateways', icon: Bell },
  { id: 'plans', label: 'Membership Plans', icon: CreditCard }
];

export default function SettingsModule({ activeTenant }) {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [holidayError, setHolidayError] = useState('');

  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({ name: '', maxBooksAllowed: 3, maxBorrowDays: 14, finePerDay: 2, monthlyFee: 0 });
  const [planError, setPlanError] = useState('');
  const [isPlanSaving, setIsPlanSaving] = useState(false);

  const loadSettings = async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await api.get('/settings');
      setSettings(data);
      setForm(data);
    } catch (err) {
      setLoadError(err.message || 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPlans = async () => {
    setPlansLoading(true);
    try {
      const data = await api.get('/settings/membership-plans');
      setPlans(data);
    } catch (err) {
      // surfaced inline
    } finally {
      setPlansLoading(false);
    }
  };

  useEffect(() => { loadSettings(); loadPlans(); }, []);

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess(false);
    setIsSaving(true);
    try {
      const updated = await api.patch('/settings', {
        libraryName: form.libraryName,
        address: form.address,
        openingTime: form.openingTime?.slice(0, 5),
        closingTime: form.closingTime?.slice(0, 5),
        fineGracePeriodDays: Number(form.fineGracePeriodDays),
        maxRenewals: Number(form.maxRenewals)
      });
      setSettings(updated);
      setForm(updated);
      setSaveSuccess(true);
    } catch (err) {
      setSaveError(err.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleNotification = async (field, value) => {
    setSaveError('');
    try {
      const updated = await api.patch('/settings', { [field]: value });
      setSettings(updated);
      setForm(updated);
    } catch (err) {
      setSaveError(err.message || 'Failed to update notification setting');
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    setHolidayError('');
    try {
      const result = await api.post('/settings/holidays', { date: newHolidayDate, name: newHolidayName });
      setSettings(prev => ({ ...prev, holidays: result.holidays }));
      setForm(prev => ({ ...prev, holidays: result.holidays }));
      setNewHolidayDate('');
      setNewHolidayName('');
    } catch (err) {
      setHolidayError(err.message || 'Failed to add holiday');
    }
  };

  const handleRemoveHoliday = async (date) => {
    try {
      const result = await api.del(`/settings/holidays/${date}`);
      setSettings(prev => ({ ...prev, holidays: result.holidays }));
      setForm(prev => ({ ...prev, holidays: result.holidays }));
    } catch (err) {
      setHolidayError(err.message || 'Failed to remove holiday');
    }
  };

  const openPlanModal = (plan) => {
    setEditingPlan(plan);
    setPlanForm(plan ? { ...plan } : { name: '', maxBooksAllowed: 3, maxBorrowDays: 14, finePerDay: 2, monthlyFee: 0 });
    setPlanError('');
    setShowPlanModal(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setPlanError('');
    setIsPlanSaving(true);
    try {
      const payload = {
        name: planForm.name,
        maxBooksAllowed: Number(planForm.maxBooksAllowed),
        maxBorrowDays: Number(planForm.maxBorrowDays),
        finePerDay: Number(planForm.finePerDay),
        monthlyFee: Number(planForm.monthlyFee)
      };
      if (editingPlan) {
        await api.put(`/settings/membership-plans/${editingPlan.id}`, payload);
      } else {
        await api.post('/settings/membership-plans', payload);
      }
      await loadPlans();
      setShowPlanModal(false);
    } catch (err) {
      setPlanError(err.message || 'Failed to save plan');
    } finally {
      setIsPlanSaving(false);
    }
  };

  const handleDeletePlan = async (plan) => {
    if (!window.confirm(`Delete membership plan "${plan.name}"?`)) return;
    try {
      await api.del(`/settings/membership-plans/${plan.id}`);
      await loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to delete plan');
    }
  };

  if (isLoading) {
    return <div className="text-slate-400 text-xs p-6 font-mono">Loading system configuration...</div>;
  }
  if (loadError || !form) {
    return <div className="text-rose-500 text-xs p-6 font-semibold">{loadError || 'No settings available.'}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">System Settings & Rules</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Operating hours, grace periods, holiday calendars & membership plan rules for {activeTenant?.name || 'Your Library'}
        </p>
      </div>

      {/* Tabs Row */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={`btn text-xs rounded-xl ${activeTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={14} /> {tab.label}
            </button>
          );
        })}
      </div>

      {/* General Settings Tab */}
      {activeTab === 'general' && (
        <form className="glass-card p-6 max-w-2xl space-y-4 bg-white dark:bg-[#0b1120]" onSubmit={handleSaveGeneral}>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Library Name</label>
            <input className="input-field" value={form.libraryName || ''} onChange={(e) => setForm({ ...form, libraryName: e.target.value })} required />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Physical Address</label>
            <textarea className="input-field py-2" rows={2} value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Opening Time</label>
              <input type="time" className="input-field" value={form.openingTime?.slice(0, 5) || ''} onChange={(e) => setForm({ ...form, openingTime: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Closing Time</label>
              <input type="time" className="input-field" value={form.closingTime?.slice(0, 5) || ''} onChange={(e) => setForm({ ...form, closingTime: e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Fine Grace Period (Days)</label>
              <input type="number" min="0" max="30" className="input-field" value={form.fineGracePeriodDays ?? 0} onChange={(e) => setForm({ ...form, fineGracePeriodDays: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Max Loan Renewals</label>
              <input type="number" min="0" max="10" className="input-field" value={form.maxRenewals ?? 2} onChange={(e) => setForm({ ...form, maxRenewals: e.target.value })} />
            </div>
          </div>

          {saveError && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">{saveError}</div>}
          {saveSuccess && <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400">Settings updated successfully.</div>}

          <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isSaving}>
            <Save size={14} /> {isSaving ? 'Saving...' : 'Save Configuration'}
          </button>
        </form>
      )}

      {/* Holidays Tab */}
      {activeTab === 'holidays' && (
        <div className="glass-card p-6 max-w-2xl bg-white dark:bg-[#0b1120] space-y-4">
          <form className="flex gap-2" onSubmit={handleAddHoliday}>
            <input type="date" className="input-field font-mono text-xs w-44" value={newHolidayDate} onChange={(e) => setNewHolidayDate(e.target.value)} required />
            <input type="text" placeholder="Holiday description (e.g. Independence Day)" className="input-field text-xs flex-1" value={newHolidayName} onChange={(e) => setNewHolidayName(e.target.value)} required />
            <button type="submit" className="btn btn-primary text-xs rounded-xl shrink-0"><Plus size={14} /> Add Holiday</button>
          </form>

          {holidayError && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">{holidayError}</div>}

          <div className="space-y-2 pt-2">
            {(form.holidays || []).length === 0 ? (
              <div className="text-xs text-slate-400 text-center py-6">No holidays scheduled in the system calendar.</div>
            ) : (
              (form.holidays || []).slice().sort((a, b) => a.date.localeCompare(b.date)).map((h) => (
                <div key={h.date} className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-xs">
                  <div>
                    <strong className="text-slate-900 dark:text-white text-xs">{h.name}</strong>
                    <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] ml-3">
                      {new Date(h.date + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <button className="btn btn-secondary text-xs p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10" onClick={() => handleRemoveHoliday(h.date)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="glass-card p-6 max-w-2xl bg-white dark:bg-[#0b1120] space-y-3">
          {[
            { field: 'emailNotificationsEnabled', label: 'Email Notifications Gateway', desc: 'Due-date reminders, overdue notices, return receipts' },
            { field: 'smsNotificationsEnabled', label: 'SMS Notifications Gateway', desc: 'Instant SMS text dispatch for due dates' },
            { field: 'whatsappNotificationsEnabled', label: 'WhatsApp Business API Gateway', desc: 'Automated WhatsApp message dispatch' }
          ].map((row) => (
            <div key={row.field} className="flex justify-between items-center p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
              <div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">{row.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{row.desc}</div>
              </div>
              <button
                className={`btn text-xs rounded-xl px-3.5 ${form[row.field] ? 'btn-emerald' : 'btn-secondary'}`}
                onClick={() => {
                  const v = !form[row.field];
                  setForm({ ...form, [row.field]: v });
                  handleToggleNotification(row.field, v);
                }}
              >
                {form[row.field] ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          ))}
          {saveError && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">{saveError}</div>}
        </div>
      )}

      {/* Membership Plans Tab */}
      {activeTab === 'plans' && (
        <div className="glass-card p-6 bg-white dark:bg-[#0b1120]">
          <div className="flex justify-between items-center mb-4">
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">Membership Plans ({plans.length})</span>
            <button className="btn btn-primary text-xs rounded-xl" onClick={() => openPlanModal(null)}>
              <Plus size={14} /> Add Membership Plan
            </button>
          </div>

          {plansLoading ? (
            <div className="text-xs text-slate-400 text-center py-6 font-mono">Loading plan configurations...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Plan Name</th>
                    <th>Max Books</th>
                    <th>Borrow Duration</th>
                    <th>Fine Rate / Day</th>
                    <th>Monthly Fee</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {plans.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                        No membership plans created yet.
                      </td>
                    </tr>
                  ) : (
                    plans.map((p) => (
                      <tr key={p.id}>
                        <td className="font-bold text-slate-900 dark:text-white">{p.name}</td>
                        <td className="text-xs">{p.maxBooksAllowed} Books</td>
                        <td className="text-xs">{p.maxBorrowDays} Days</td>
                        <td className="text-xs font-mono">${p.finePerDay.toFixed(2)}</td>
                        <td className="text-xs font-mono">${p.monthlyFee.toFixed(2)}</td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => openPlanModal(p)}>
                              <Pencil size={13} />
                            </button>
                            <button className="btn btn-secondary text-xs p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10" onClick={() => handleDeletePlan(p)}>
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Membership Plan Modal */}
      {showPlanModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form className="glass-card w-[420px] max-w-full p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleSavePlan}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">{editingPlan ? 'Edit' : 'Add'} Membership Plan</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => setShowPlanModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Plan Name</label>
              <input className="input-field" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Max Books</label>
                <input type="number" min="1" className="input-field" value={planForm.maxBooksAllowed} onChange={(e) => setPlanForm({ ...planForm, maxBooksAllowed: e.target.value })} required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Borrow Days</label>
                <input type="number" min="1" className="input-field" value={planForm.maxBorrowDays} onChange={(e) => setPlanForm({ ...planForm, maxBorrowDays: e.target.value })} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Fine/Day ($)</label>
                <input type="number" step="0.01" min="0" className="input-field font-mono" value={planForm.finePerDay} onChange={(e) => setPlanForm({ ...planForm, finePerDay: e.target.value })} required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Monthly Fee ($)</label>
                <input type="number" step="0.01" min="0" className="input-field font-mono" value={planForm.monthlyFee} onChange={(e) => setPlanForm({ ...planForm, monthlyFee: e.target.value })} required />
              </div>
            </div>

            {planError && <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">{planError}</div>}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowPlanModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isPlanSaving}>
                {isPlanSaving ? 'Saving...' : 'Save Membership Plan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
