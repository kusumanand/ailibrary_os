'use client';
import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  Calendar,
  Plus,
  Trash2,
  Bell,
  CreditCard,
  Pencil,
  X,
  Building2,
  BookOpen,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  Search,
  Globe,
  Clock,
  Download,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  DollarSign,
  Barcode,
  Layers,
  Cpu
} from 'lucide-react';
import { api } from '../lib/api';
import { settingsApi } from '../services/settingsApi';
import MembershipPlanModal from './settings/MembershipPlanModal';

const SETTING_TABS = [
  { id: 'dashboard', label: 'Settings Overview', icon: Sliders },
  { id: 'general', label: 'Library Profile', icon: Building2 },
  { id: 'circulation', label: 'Circulation & Fines', icon: BookOpen },
  { id: 'catalog', label: 'Barcode & Catalog', icon: Barcode },
  { id: 'notifications', label: 'Notification Gateways', icon: Bell },
  { id: 'drm', label: 'Digital & DRM Policy', icon: ShieldCheck },
  { id: 'procurement', label: 'ERP & Procurement', icon: ShoppingBag },
  { id: 'ai', label: 'AI & Automation', icon: Sparkles },
  { id: 'integrations', label: 'Integrations & Services', icon: Cpu },
  { id: 'holidays', label: 'Holiday Calendar', icon: Calendar },
  { id: 'plans', label: 'Membership Plans', icon: CreditCard }
];

export default function SettingsModule({ activeTenant }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  const [dashSummary, setDashSummary] = useState(null);
  const [form, setForm] = useState({
    libraryName: '', code: 'LIB-001', description: '', email: '', phone: '', website: '',
    address: '', city: '', state: '', country: 'India', timezone: 'Asia/Kolkata', currency: 'INR',
    dateFormat: 'DD/MM/YYYY', timeFormat: '12H', openingTime: '09:00', closingTime: '18:00',
    fineGracePeriodDays: 2, maxRenewals: 2, barcodePrefix: 'LIB', autoGenerateBarcode: true,
    emailNotificationsEnabled: true, smsNotificationsEnabled: false, whatsappNotificationsEnabled: false,
    aiEnabled: true, drmEnabled: true
  });

  const [integrations, setIntegrations] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [plans, setPlans] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Modals
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({ name: '', maxBooksAllowed: 3, maxBorrowDays: 14, finePerDay: 2, monthlyFee: 0 });

  const loadSettingsData = async () => {
    setIsLoading(true);
    try {
      const [dashRes, setRes, intRes, planRes] = await Promise.all([
        api.get('/settings/dashboard').catch(() => null),
        api.get('/settings').catch(() => null),
        api.get('/settings/integrations').catch(() => []),
        api.get('/settings/membership-plans').catch(() => [])
      ]);

      if (dashRes) setDashSummary(dashRes);
      if (setRes) {
        setForm(prev => ({ ...prev, ...setRes }));
        if (setRes.holidays) setHolidays(setRes.holidays);
      }
      if (Array.isArray(intRes)) setIntegrations(intRes);
      if (Array.isArray(planRes)) setPlans(planRes);
    } catch (err) {
      console.error('Error loading settings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSettingsData();
  }, []);

  const handleSaveGeneral = async (e) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const updated = await api.patch('/settings', form);
      setForm(prev => ({ ...prev, ...updated }));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      await loadSettingsData();
    } catch (err) {
      alert(err.message || 'Failed updating settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddHoliday = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/settings/holidays', { date: newHolidayDate, name: newHolidayName });
      if (res.holidays) setHolidays(res.holidays);
      setNewHolidayDate('');
      setNewHolidayName('');
    } catch (err) {
      alert(err.message || 'Failed adding holiday');
    }
  };

  const handleRemoveHoliday = async (date) => {
    try {
      const res = await api.del(`/settings/holidays/${date}`);
      if (res.holidays) setHolidays(res.holidays);
    } catch (err) {
      alert(err.message || 'Failed removing holiday');
    }
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    try {
      if (editingPlan) {
        await api.put(`/settings/membership-plans/${editingPlan.id}`, planForm);
      } else {
        await api.post('/settings/membership-plans', planForm);
      }
      setShowPlanModal(false);
      await loadSettingsData();
    } catch (err) {
      alert(err.message || 'Failed saving plan');
    }
  };

  const handleEditPlan = (p) => {
    setEditingPlan(p);
    setPlanForm({
      name: p.name || '',
      maxBooksAllowed: p.maxBooksAllowed ?? 3,
      maxBorrowDays: p.maxBorrowDays ?? 14,
      finePerDay: p.finePerDay ?? 2,
      monthlyFee: p.monthlyFee ?? 0
    });
    setShowPlanModal(true);
  };

  const handleDeletePlan = async (id, planName) => {
    if (!window.confirm(`Are you sure you want to delete the plan "${planName}"?`)) return;
    try {
      await api.delete(`/settings/membership-plans/${id}`);
      setPlans(prev => prev.filter(p => p.id !== id));
      await loadSettingsData();
    } catch (err) {
      console.error('Failed to delete plan:', err);
      alert(err.message || 'Failed to delete membership plan');
    }
  };

  const handleBackupExport = async () => {
    try {
      const res = await api.post('/settings/backup/export');
      const blob = new Blob([JSON.stringify(res.backup || res, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `system_backup_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      alert('Encrypted system security backup snapshot exported!');
    } catch (err) {
      alert(err.message || 'Failed backup export');
    }
  };

  if (isLoading) {
    return <div className="text-slate-400 text-xs p-12 text-center font-semibold">Loading System Settings & Rules...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <Sliders className="text-purple-600 dark:text-purple-400" size={24} />
              System Settings & Configuration
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 uppercase">
              Tenant Admin Scope
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Global profile, circulation rules, barcode policies, notification gateways, DRM security, and service integrations for {activeTenant?.name || 'Your Library'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleBackupExport}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all flex items-center gap-2"
          >
            <Download size={14} /> Export Backup
          </button>
          <button
            onClick={handleSaveGeneral}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2"
          >
            <Save size={15} /> {isSaving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-600 flex items-center gap-2">
          <CheckCircle2 size={16} /> Configuration updated successfully and applied to active tenant environment.
        </div>
      )}

      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold shadow-xs">
        {SETTING_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 ${activeTab === t.id ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Settings Overview Dashboard */}
      {activeTab === 'dashboard' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm space-y-2">
            <Building2 className="text-purple-600" size={22} />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Library Profile</h3>
            <p className="text-xs text-slate-500">{dashSummary?.libraryName} ({dashSummary?.currency || 'INR'})</p>
            <button onClick={() => setActiveTab('general')} className="text-xs font-bold text-purple-600 mt-2 block">Configure Profile →</button>
          </div>

          <div className="bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm space-y-2">
            <BookOpen className="text-indigo-600" size={22} />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Circulation & Fines</h3>
            <p className="text-xs text-slate-500">Loan: {dashSummary?.loanPeriodDays || 14} days | Grace: {dashSummary?.gracePeriodDays} days</p>
            <button onClick={() => setActiveTab('circulation')} className="text-xs font-bold text-indigo-600 mt-2 block">Configure Rules →</button>
          </div>

          <div className="bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm space-y-2">
            <Bell className="text-amber-600" size={22} />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">Notification Gateways</h3>
            <p className="text-xs text-slate-500">Email: {dashSummary?.emailNotifications ? 'Enabled' : 'Disabled'} | SMS: {dashSummary?.smsNotifications ? 'Enabled' : 'Disabled'}</p>
            <button onClick={() => setActiveTab('notifications')} className="text-xs font-bold text-amber-600 mt-2 block">Configure Gateways →</button>
          </div>

          <div className="bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm space-y-2">
            <ShieldCheck className="text-emerald-600" size={22} />
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">DRM Security Policy</h3>
            <p className="text-xs text-slate-500">DRM Access: {dashSummary?.drmEnabled ? 'Protected' : 'Off'}</p>
            <button onClick={() => setActiveTab('drm')} className="text-xs font-bold text-emerald-600 mt-2 block">Configure DRM →</button>
          </div>
        </div>
      )}

      {/* TAB 2: General & Library Profile */}
      {activeTab === 'general' && (
        <form onSubmit={handleSaveGeneral} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4 max-w-3xl">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Library Identity & Operating Hours</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold mb-1">Library Name *</label>
              <input type="text" required value={form.libraryName} onChange={(e) => setForm({ ...form, libraryName: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Library Code</label>
              <input type="text" value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="LIB-MAIN" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Contact Email</label>
              <input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="contact@library.com" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Contact Phone</label>
              <input type="text" value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Timezone</label>
              <select value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
                <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                <option value="UTC">UTC Universal Time</option>
                <option value="America/New_York">America/New_York (EST)</option>
                <option value="Europe/London">Europe/London (GMT)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Default Currency</label>
              <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
                <option value="INR">Indian Rupee (INR ₹)</option>
                <option value="USD">US Dollar (USD $)</option>
                <option value="EUR">Euro (EUR €)</option>
                <option value="GBP">British Pound (GBP £)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Opening Time</label>
              <input type="time" value={form.openingTime?.slice(0, 5) || '09:00'} onChange={(e) => setForm({ ...form, openingTime: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Closing Time</label>
              <input type="time" value={form.closingTime?.slice(0, 5) || '18:00'} onChange={(e) => setForm({ ...form, closingTime: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
          </div>

          <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 text-white">Save Profile Settings</button>
        </form>
      )}

      {/* TAB 3: Circulation & Fines */}
      {activeTab === 'circulation' && (
        <form onSubmit={handleSaveGeneral} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4 max-w-xl">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Borrowing & Fine Rules</h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1">Fine Grace Period (Days)</label>
              <input type="number" min="0" max="30" value={form.fineGracePeriodDays} onChange={(e) => setForm({ ...form, fineGracePeriodDays: parseInt(e.target.value, 10) })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Maximum Allowed Renewals per Loan</label>
              <input type="number" min="0" max="10" value={form.maxRenewals} onChange={(e) => setForm({ ...form, maxRenewals: parseInt(e.target.value, 10) })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
          </div>

          <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 text-white">Save Circulation Rules</button>
        </form>
      )}

      {/* TAB 4: Catalog & Barcodes */}
      {activeTab === 'catalog' && (
        <form onSubmit={handleSaveGeneral} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4 max-w-xl">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Barcode & Catalog Auto-Generation Rules</h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold mb-1">Barcode Prefix</label>
              <input type="text" value={form.barcodePrefix} onChange={(e) => setForm({ ...form, barcodePrefix: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Auto-Generate Unique Barcodes</p>
                <p className="text-[10px] text-slate-400">Automatically assign barcode numbers upon copy receiving</p>
              </div>
              <input type="checkbox" checked={Boolean(form.autoGenerateBarcode)} onChange={(e) => setForm({ ...form, autoGenerateBarcode: e.target.checked })} className="w-4 h-4 text-purple-600 rounded" />
            </div>
          </div>

          <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 text-white">Save Barcode Policy</button>
        </form>
      )}

      {/* TAB 5: Notifications Gateways */}
      {activeTab === 'notifications' && (
        <form onSubmit={handleSaveGeneral} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4 max-w-xl">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Active Notification Delivery Gateways</h3>

          <div className="space-y-3 text-xs">
            {[
              { field: 'emailNotificationsEnabled', label: 'SMTP Email Gateway', desc: 'Overdue reminders, loan receipts & invoice dispatch' },
              { field: 'smsNotificationsEnabled', label: 'Twilio SMS Gateway', desc: 'Instant text dispatch for due dates' },
              { field: 'whatsappNotificationsEnabled', label: 'WhatsApp Business API Gateway', desc: 'Automated WhatsApp reminder alerts' }
            ].map(row => (
              <div key={row.field} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{row.label}</p>
                  <p className="text-[10px] text-slate-400">{row.desc}</p>
                </div>
                <input type="checkbox" checked={Boolean(form[row.field])} onChange={(e) => setForm({ ...form, [row.field]: e.target.checked })} className="w-4 h-4 rounded text-purple-600" />
              </div>
            ))}
          </div>

          <button type="submit" className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 text-white">Save Notification Settings</button>
        </form>
      )}

      {/* TAB 7: Integrations */}
      {activeTab === 'integrations' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Third-Party Service Integration Status Gateway</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {integrations.map(i => (
              <div key={i.id} className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{i.name}</p>
                  <p className="text-[10px] text-slate-400">{i.category}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${i.status === 'Connected' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                  {i.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: Holiday Calendar */}
      {activeTab === 'holidays' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Holiday Calendar (Fine Exemption Dates)</h3>
          </div>
          <form onSubmit={handleAddHoliday} className="flex gap-2">
            <input type="date" required value={newHolidayDate} onChange={e => setNewHolidayDate(e.target.value)} className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-white" />
            <input type="text" placeholder="Holiday description (e.g. Independence Day)" required value={newHolidayName} onChange={e => setNewHolidayName(e.target.value)} className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-[#1e293b] text-slate-900 dark:text-white" />
            <button type="submit" className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"><Plus size={14} /> Add</button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {holidays.map(h => (
              <div key={h.date} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-purple-600 dark:text-purple-400">{h.date}</span>
                  <span className="ml-3 font-semibold text-slate-700 dark:text-slate-300">{h.name}</span>
                </div>
                <button onClick={() => handleRemoveHoliday(h.date)} className="text-rose-500 hover:text-rose-700 p-1"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 8: Membership Plans */}
      {activeTab === 'plans' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Membership Plans & Fine Rules</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Manage borrower tier limits, fine amounts, and subscription rates</p>
            </div>
            <button
              onClick={() => {
                setEditingPlan(null);
                setPlanForm({ name: '', maxBooksAllowed: 3, maxBorrowDays: 14, finePerDay: 2, monthlyFee: 0 });
                setShowPlanModal(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition"
            >
              <Plus size={14} /> Add Plan
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Plan Name</th>
                  <th className="px-4 py-3">Max Books</th>
                  <th className="px-4 py-3">Borrow Days</th>
                  <th className="px-4 py-3">Fine / Day ($)</th>
                  <th className="px-4 py-3">Monthly Fee ($)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {plans.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-4 py-8 text-center text-slate-400 italic">
                      No membership plans created yet. Click &quot;Add Plan&quot; to create one.
                    </td>
                  </tr>
                ) : (
                  plans.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition">
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{p.name}</td>
                      <td className="px-4 py-3 font-bold">{p.maxBooksAllowed}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{p.maxBorrowDays} Days</td>
                      <td className="px-4 py-3 font-mono font-bold">${p.finePerDay?.toFixed(2)}</td>
                      <td className="px-4 py-3 font-mono font-bold">${p.monthlyFee?.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleEditPlan(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition cursor-pointer"
                            title="Edit Plan"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDeletePlan(p.id, p.name)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                            title="Delete Plan"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PLAN ADD / EDIT MODAL */}
      <MembershipPlanModal
        isOpen={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        editingPlan={editingPlan}
        planForm={planForm}
        setPlanForm={setPlanForm}
        onSave={handleSavePlan}
      />
    </div>
  );
}
