'use client';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Sliders,
  Building2,
  BookOpen,
  Barcode,
  Users,
  Bell,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Calendar,
  CreditCard,
  Cpu,
  Save,

  Download,
  CheckCircle2,
  AlertCircle,
  Search,
  Undo2
} from 'lucide-react';
import { settingsApi } from '../services/settingsApi';
import { useBranch } from '../context/BranchContext';
import SettingsOverviewTab from './settings/SettingsOverviewTab';
import GeneralSettingsTab from './settings/GeneralSettingsTab';
import CirculationSettingsTab from './settings/CirculationSettingsTab';
import CatalogSettingsTab from './settings/CatalogSettingsTab';
import MemberSettingsTab from './settings/MemberSettingsTab';
import NotificationsSettingsTab from './settings/NotificationsSettingsTab';
import SecuritySettingsTab from './settings/SecuritySettingsTab';
import DrmSettingsTab from './settings/DrmSettingsTab';
import ErpSettingsTab from './settings/ErpSettingsTab';
import AiSettingsTab from './settings/AiSettingsTab';
import HolidaysSettingsTab from './settings/HolidaysSettingsTab';
import MembershipPlansTab from './settings/MembershipPlansTab';
import IntegrationsSettingsTab from './settings/IntegrationsSettingsTab';
import MembershipPlanModal from './settings/MembershipPlanModal';

const SETTING_TABS = [
  { id: 'overview', label: 'Overview', icon: Sliders, group: 'System' },
  { id: 'general', label: 'Library Profile', icon: Building2, group: 'Core' },
  { id: 'circulation', label: 'Circulation & Fines', icon: BookOpen, group: 'Operations' },
  { id: 'catalog', label: 'Barcode & Catalog', icon: Barcode, group: 'Operations' },
  { id: 'member', label: 'Member Rules', icon: Users, group: 'Operations' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'Communications' },
  { id: 'security', label: 'Security & Access', icon: Lock, group: 'Security' },
  { id: 'drm', label: 'Digital & DRM', icon: ShieldCheck, group: 'Security' },
  { id: 'erp', label: 'ERP & Budget', icon: ShoppingBag, group: 'Finance' },
  { id: 'ai', label: 'AI Intelligence', icon: Sparkles, group: 'Intelligence' },
  { id: 'holidays', label: 'Holiday Calendar', icon: Calendar, group: 'Calendar' },
  { id: 'plans', label: 'Membership Plans', icon: CreditCard, group: 'Finance' },
  { id: 'integrations', label: 'Integrations', icon: Cpu, group: 'Services' }
];


const INITIAL_FORM = {
  libraryName: '',
  code: 'LIB-001',
  description: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  city: '',
  state: '',
  country: 'India',
  timezone: 'Asia/Kolkata',
  currency: 'INR',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '12H',
  openingTime: '09:00',
  closingTime: '18:00',

  // Circulation
  fineGracePeriodDays: 2,
  maxRenewals: 2,
  defaultLoanPeriodDays: 14,
  maxBooksPerMember: 5,
  maxReservationsPerMember: 3,

  // Catalog
  barcodePrefix: 'LIB',
  autoGenerateBarcode: true,

  // Members
  memberSelfRegistrationEnabled: true,
  memberAutoApprovalEnabled: false,
  memberIdPrefix: 'MEM',

  // Notifications
  emailNotificationsEnabled: true,
  smsNotificationsEnabled: false,
  whatsappNotificationsEnabled: false,

  // DRM
  drmEnabled: true,
  maxConcurrentSessions: 2,
  heartbeatTimeoutMinutes: 15,
  maxDigitalBorrowDays: 14,
  watermarkEnabled: true,
  restrictClipboard: true,
  offlineLeaseEnabled: false,

  // ERP
  fiscalYearStart: 'April',
  poApprovalThreshold: 50000,
  defaultTaxRate: 18,
  strictBudgetLock: true,
  autoEncumberFunds: true,
  defaultPaymentTerms: 'NET_30',

  // AI
  aiEnabled: true,
  aiAutoCatalog: true,
  aiOverdueRiskScoring: true,
  aiRecommendations: true,
  aiSemanticSearch: true,
  aiInsightCadence: 'daily',

  // Appearance
  primaryColor: '#8b5cf6',
  logoUrl: '',
  uiDensity: 'comfortable'
};

export default function SettingsModule({ activeTenant }) {
  const { activeBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);
  const [initialLoadedForm, setInitialLoadedForm] = useState(INITIAL_FORM);

  const [dashSummary, setDashSummary] = useState(null);
  const [integrations, setIntegrations] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [plans, setPlans] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Membership Plan Modal State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({
    name: '',
    maxBooksAllowed: 3,
    maxBorrowDays: 14,
    finePerDay: 2,
    monthlyFee: 0
  });

  const loadAllSettings = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [dashRes, setRes, intRes, planRes] = await Promise.all([
        settingsApi.getDashboard().catch(() => null),
        settingsApi.getSettings().catch(() => null),
        settingsApi.getIntegrations().catch(() => []),
        settingsApi.getMembershipPlans().catch(() => [])
      ]);

      if (dashRes) setDashSummary(dashRes);
      if (setRes) {
        const merged = { ...INITIAL_FORM, ...setRes };
        setForm(merged);
        setInitialLoadedForm(merged);
        if (Array.isArray(setRes.holidays)) setHolidays(setRes.holidays);
      }
      if (Array.isArray(intRes)) setIntegrations(intRes);
      if (Array.isArray(planRes)) setPlans(planRes);
    } catch (err) {
      console.error('Failed to load settings:', err);
      setErrorMsg('Failed loading system settings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllSettings();
  }, [activeBranchId]);

  const handleFormChange = (updates) => {
    setForm((prev) => ({ ...prev, ...updates }));
  };

  const isDirty = useMemo(() => {
    return JSON.stringify(form) !== JSON.stringify(initialLoadedForm);
  }, [form, initialLoadedForm]);

  const handleResetForm = () => {
    setForm(initialLoadedForm);
  };

  const handleSaveAll = async (e) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setErrorMsg(null);

    try {
      const updated = await settingsApi.updateSettings(form);
      const merged = { ...form, ...updated };
      setForm(merged);
      setInitialLoadedForm(merged);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
      const dash = await settingsApi.getDashboard().catch(() => null);
      if (dash) setDashSummary(dash);
    } catch (err) {
      console.error('Save settings error:', err);
      setErrorMsg(err.message || 'Failed updating settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddHoliday = async (date, name) => {
    const res = await settingsApi.addHoliday({ date, name });
    if (res?.holidays) setHolidays(res.holidays);
  };

  const handleRemoveHoliday = async (date) => {
    const res = await settingsApi.removeHoliday(date);
    if (res?.holidays) setHolidays(res.holidays);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    try {
      if (editingPlan) {
        await settingsApi.updateMembershipPlan(editingPlan.id, planForm);
      } else {
        await settingsApi.createMembershipPlan(planForm);
      }
      setShowPlanModal(false);
      setEditingPlan(null);
      setPlanForm({ name: '', maxBooksAllowed: 3, maxBorrowDays: 14, finePerDay: 2, monthlyFee: 0 });
      const updatedPlans = await settingsApi.getMembershipPlans();
      if (Array.isArray(updatedPlans)) setPlans(updatedPlans);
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
      await settingsApi.deleteMembershipPlan(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert(err.message || 'Failed deleting membership plan');
    }
  };

  const handleBackupExport = async () => {
    try {
      const res = await settingsApi.exportBackup();
      const blob = new Blob([JSON.stringify(res.backup || res, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `system_backup_${activeTenant?.subdomain || 'tenant'}_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.message || 'Failed generating system backup dump');
    }
  };

  const filteredTabs = useMemo(() => {
    if (!searchQuery) return SETTING_TABS;
    const q = searchQuery.toLowerCase();
    return SETTING_TABS.filter(
      (t) => t.label.toLowerCase().includes(q) || t.group.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3">
        <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Loading System Configuration Engine...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <Sliders className="text-purple-600 dark:text-purple-400" size={24} />
              System Settings & Governance
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 uppercase tracking-wider">
              Tenant Admin Scope
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Global operational parameters, DRM security, ERP finance, AI intelligence, and membership rules for{' '}
            <strong className="text-slate-900 dark:text-white">{activeTenant?.name || form.libraryName || 'Library Workspace'}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleBackupExport}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-2 cursor-pointer"
          >
            <Download size={14} /> Export Backup
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save size={15} /> {isSaving ? 'Saving Changes...' : 'Save Configuration'}
          </button>
        </div>
      </div>

      {/* Dirty-state Unsaved Changes Banner */}
      {isDirty && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>You have unsaved configuration changes. Click &quot;Save Configuration&quot; to apply them.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetForm}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 hover:bg-amber-200 transition flex items-center gap-1 cursor-pointer"
            >
              <Undo2 size={12} /> Discard
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving}
              className="px-3 py-1 rounded-lg text-[11px] font-bold bg-amber-600 text-white hover:bg-amber-700 transition cursor-pointer"
            >
              Save Now
            </button>
          </div>
        </div>
      )}

      {/* Feedback Messages */}
      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2 animate-fade-in">
          <CheckCircle2 size={16} /> Configuration saved successfully and propagated to the active library environment.
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2 animate-fade-in">
          <AlertCircle size={16} /> {errorMsg}
        </div>
      )}

      {/* Navigation Pills Bar & Search Filter */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5 bg-white dark:bg-[#111a30] p-2 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 custom-scrollbar">
          {filteredTabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="relative shrink-0 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Filter settings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500"
          />
        </div>
      </div>

      {/* Active Tab Panel */}
      <div className="pt-1">
        {activeTab === 'overview' && (
          <SettingsOverviewTab summary={dashSummary} onNavigate={(tabId) => setActiveTab(tabId)} />
        )}

        {activeTab === 'general' && (
          <GeneralSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'circulation' && (
          <CirculationSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'member' && (
          <MemberSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'notifications' && (
          <NotificationsSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'security' && <SecuritySettingsTab />}

        {activeTab === 'drm' && (
          <DrmSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'erp' && (
          <ErpSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'ai' && (
          <AiSettingsTab
            form={form}
            onChange={handleFormChange}
            onSubmit={handleSaveAll}
            isSaving={isSaving}
          />
        )}

        {activeTab === 'holidays' && (
          <HolidaysSettingsTab
            holidays={holidays}
            onAddHoliday={handleAddHoliday}
            onRemoveHoliday={handleRemoveHoliday}
          />
        )}

        {activeTab === 'plans' && (
          <MembershipPlansTab
            plans={plans}
            currency={form.currency}
            onAddPlan={() => {
              setEditingPlan(null);
              setPlanForm({ name: '', maxBooksAllowed: 3, maxBorrowDays: 14, finePerDay: 2, monthlyFee: 0 });
              setShowPlanModal(true);
            }}
            onEditPlan={handleEditPlan}
            onDeletePlan={handleDeletePlan}
          />
        )}

        {activeTab === 'integrations' && <IntegrationsSettingsTab />}
      </div>


      {/* Modal: Membership Plan Create / Edit */}
      <MembershipPlanModal
        isOpen={showPlanModal}
        onClose={() => {
          setShowPlanModal(false);
          setEditingPlan(null);
          setPlanForm({ name: '', maxBooksAllowed: 3, maxBorrowDays: 14, finePerDay: 2, monthlyFee: 0 });
        }}
        editingPlan={editingPlan}
        planForm={planForm}
        setPlanForm={setPlanForm}
        onSave={handleSavePlan}
      />
    </div>
  );
}
