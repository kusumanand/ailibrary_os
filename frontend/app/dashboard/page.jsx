'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../../components/Header';
import Navigation from '../../components/Navigation';

import BooksModule from '../../components/BooksModule';
import MembersModule from '../../components/MembersModule';
import StaffModule from '../../components/StaffModule';
import BranchesModule from '../../components/BranchesModule';
import CirculationModule from '../../components/CirculationModule';
import NotificationEngine from '../../components/NotificationEngine';
import DigitalLibrary from '../../components/DigitalLibrary';
import AIEngineModule from '../../components/AIEngineModule';
import ERPModule from '../../components/ERPModule';
import AnalyticsModule from '../../components/AnalyticsModule';
import SubscriptionModule from '../../components/SubscriptionModule';
import SecurityAudit from '../../components/SecurityAudit';
import UpgradePlanCard from '../../components/UpgradePlanCard';
import DashboardModule from '../../components/DashboardModule';
import SettingsModule from '../../components/SettingsModule';

import { api, getStoredUser, clearAuth } from '../../lib/api';
import { checkTabAccess } from '../../lib/rbac-config';
import { ShieldAlert } from 'lucide-react';

const TAB_CONFIGS = {
  dashboard: { label: 'Dashboard', permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
  books: { label: 'Book Catalog & Barcodes', permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
  members: { label: 'Member Management', permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
  staff: { label: 'Staff Management', permission: 'STAFF_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
  circulation: { label: 'Issue & Return Kiosk', permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
  notifications: { label: 'Notification Engine', permission: 'REPORT_VIEW', feature: 'EMAIL_NOTIFICATIONS' },
  branches: { label: 'Multi-Branch Network', permission: 'BRANCH_VIEW', feature: 'MULTI_BRANCH' },
  erp: { label: 'ERP & Procurement', permission: 'VENDOR_VIEW', feature: 'ERP' },
  digital_library: { label: 'DRM Digital Library', permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
  ai_engine: { label: 'AI Analytics Engine', permission: 'AI_INSIGHTS_VIEW', feature: 'AI_ENGINE' },
  analytics: { label: 'Reporting & Analytics', permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' },
  subscriptions: { label: 'Subscription & Billing', permission: 'SUBSCRIPTION_VIEW', feature: 'SINGLE_BRANCH' },
  security: { label: 'Security & Audit Logs', permission: 'AUDIT_LOG_VIEW', feature: 'SINGLE_BRANCH' },
  settings: { label: 'System Settings', permission: 'TENANT_SETTINGS_VIEW', feature: 'SINGLE_BRANCH' }
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [activeTenant, setActiveTenant] = useState(null);
  const [activeRole, setActiveRole] = useState('tenant_admin');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [circulation, setCirculation] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [staff, setStaff] = useState([]);
  const [branches, setBranches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const refetchBooks = async () => setBooks(await api.get('/books').catch(() => []));
  const refetchMembers = async () => setMembers(await api.get('/members').catch(() => []));
  const refetchCirculation = async () => setCirculation(await api.get('/circulation').catch(() => []));
  const refetchNotifications = async () => setNotifications(await api.get('/notifications').catch(() => []));
  const refetchPurchaseOrders = async () => setPurchaseOrders(await api.get('/erp/purchase-orders').catch(() => []));
  const refetchAuditLogs = async () => setAuditLogs(await api.get('/audit-logs').catch(() => []));
  const refetchStaff = async () => setStaff(await api.get('/staff').catch(() => []));
  const refetchBranches = async () => setBranches(await api.get('/branches').catch(() => []));

  useEffect(() => {
    const storedUser = getStoredUser();
    if (!storedUser) {
      router.push('/login');
      return;
    }
    setUser(storedUser);
    if (storedUser.role === 'guest') {
      router.push('/public-library');
      return;
    }
    setActiveRole(storedUser.role || 'tenant_admin');
    setActiveTenant({
      id: storedUser.tenant_id,
      name: storedUser.tenant_name || 'Your Library',
      subdomain: storedUser.subdomain || '',
      tier: storedUser.subscription_tier || 'basic'
    });

    (async () => {
      try {
        const fetchSafe = (path) => api.get(path).catch(() => []);

        const [booksData, membersData, circulationData, notificationsData, vendorsData, poData, auditData, staffData, branchesData] = await Promise.all([
          fetchSafe('/books'),
          fetchSafe('/members'),
          fetchSafe('/circulation'),
          fetchSafe('/notifications'),
          fetchSafe('/erp/vendors'),
          fetchSafe('/erp/purchase-orders'),
          fetchSafe('/audit-logs'),
          fetchSafe('/staff'),
          fetchSafe('/branches')
        ]);
        setBooks(booksData);
        setMembers(membersData);
        setCirculation(circulationData);
        setNotifications(notificationsData);
        setVendors(vendorsData);
        setPurchaseOrders(poData);
        setAuditLogs(auditData);
        setStaff(staffData);
        setBranches(branchesData);
      } catch (err) {
        if (err.status === 401) {
          clearAuth();
          router.push('/login');
          return;
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, [router]);

  if (!activeTenant || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] text-slate-500 dark:text-slate-400 text-sm font-semibold">
        Loading your library workspace...
      </div>
    );
  }

  const tabConfig = TAB_CONFIGS[activeTab] || TAB_CONFIGS.books;
  const access = checkTabAccess(activeRole, activeTenant.tier, tabConfig.permission, tabConfig.feature);

  const handlePlanUpgraded = (newTier) => {
    setActiveTenant(prev => ({ ...prev, tier: newTier }));
    refetchBooks();
    refetchPurchaseOrders();
    refetchAuditLogs();
  };

  const renderActiveModule = () => {
    if (activeTab === 'dashboard') {
      return <DashboardModule user={user} activeTenant={activeTenant} onNavigate={setActiveTab} />;
    }
    // 1. If Feature is Locked by Subscription Tier -> Show Upgrade UI
    if (!access.allowed && access.reason === 'FEATURE_NOT_AVAILABLE') {
      return (
        <UpgradePlanCard
          featureName={tabConfig.label}
          requiredPlan={access.requiredPlan}
          activeTenant={activeTenant}
          onPlanUpgraded={handlePlanUpgraded}
        />
      );
    }

    // 2. If Action is Forbidden by Role -> Show Forbidden Card
    if (!access.allowed && access.reason === 'FORBIDDEN') {
      return (
        <div className="w-full min-h-[400px] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-rose-500/10 border border-rose-500/20 rounded-3xl p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-4 font-bold text-xl">
              <ShieldAlert size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">FORBIDDEN</h3>
            <p className="text-rose-600 dark:text-rose-300 text-sm">{access.message}</p>
          </div>
        </div>
      );
    }

    // 3. Render Authorized Module Component
    switch (activeTab) {
      case 'books':
        return <BooksModule books={books} refetchBooks={refetchBooks} activeTenant={activeTenant} activeRole={activeRole} searchTerm={searchTerm} />;
      case 'members':
        return <MembersModule members={members} refetchMembers={refetchMembers} activeTenant={activeTenant} activeRole={activeRole} />;
      case 'staff':
        return <StaffModule staff={staff} refetchStaff={refetchStaff} activeTenant={activeTenant} currentUserId={user?.id} activeRole={activeRole} />;
      case 'circulation':
        return (
          <CirculationModule
            circulation={circulation}
            refetchCirculation={refetchCirculation}
            refetchBooks={refetchBooks}
            books={books}
            members={members}
            activeTenant={activeTenant}
            activeRole={activeRole}
          />
        );
      case 'notifications':
        return (
          <NotificationEngine
            notifications={notifications}
            refetchNotifications={refetchNotifications}
            members={members}
            activeTenant={activeTenant}
            activeRole={activeRole}
          />
        );
      case 'branches':
        return <BranchesModule branches={branches} refetchBranches={refetchBranches} activeTenant={activeTenant} activeRole={activeRole} />;
      case 'digital_library':
        return <DigitalLibrary activeTenant={activeTenant} books={books} user={user} activeRole={activeRole} />;
      case 'ai_engine':
        return <AIEngineModule activeTenant={activeTenant} activeRole={activeRole} />;
      case 'erp':
        return (
          <ERPModule
            activeTenant={activeTenant}
            vendors={vendors}
            purchaseOrders={purchaseOrders}
            refetchPurchaseOrders={refetchPurchaseOrders}
            activeRole={activeRole}
          />
        );
      case 'analytics':
        return <AnalyticsModule activeTenant={activeTenant} circulation={circulation} books={books} activeRole={activeRole} />;
      case 'subscriptions':
        return <SubscriptionModule activeTenant={activeTenant} setActiveTenant={setActiveTenant} tenants={[activeTenant]} activeRole={activeRole} />;
      case 'security':
        return <SecurityAudit activeTenant={activeTenant} auditLogs={auditLogs} activeRole={activeRole} />;
      case 'settings':
        return <SettingsModule activeTenant={activeTenant} activeRole={activeRole} />;
      default:
        return <BooksModule books={books} refetchBooks={refetchBooks} activeTenant={activeTenant} activeRole={activeRole} searchTerm={searchTerm} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-main)]">
      <Header
        activeTenant={activeTenant}
        activeRole={activeRole}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        notifications={notifications}
        onToggleMobileNav={() => setMobileNavOpen(!mobileNavOpen)}
      />

      <div className="flex flex-1 min-w-0">
        <Navigation 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          activeTenantTier={activeTenant.tier}
          activeRole={activeRole}
          mobileNavOpen={mobileNavOpen}
          onCloseMobileNav={() => setMobileNavOpen(false)}
        />

        <main className="flex-1 p-4 md:p-7 max-w-[1400px] w-full min-w-0">
          {renderActiveModule()}
        </main>
      </div>
    </div>
  );
}
