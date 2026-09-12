'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, useParams, usePathname } from 'next/navigation';
import Header from '../../../components/Header';
import Navigation from '../../../components/Navigation';

import BooksModule from '../../../components/BooksModule';
import MembersModule from '../../../components/MembersModule';
import StaffModule from '../../../components/StaffModule';
import BranchesModule from '../../../components/BranchesModule';
import CirculationModule from '../../../components/CirculationModule';
import NotificationEngine from '../../../components/NotificationEngine';
import DigitalLibrary from '../../../components/DigitalLibrary';
import AIEngineModule from '../../../components/AIEngineModule';
import ERPModule from '../../../components/ERPModule';
import AnalyticsModule from '../../../components/AnalyticsModule';
import SubscriptionModule from '../../../components/SubscriptionModule';
import SecurityAudit from '../../../components/SecurityAudit';
import UpgradePlanCard from '../../../components/UpgradePlanCard';
import DashboardModule from '../../../components/DashboardModule';
import ResearchWorkspace from '../../../components/ResearchWorkspace';
import CommunityModule from '../../../components/CommunityModule';
import SettingsModule from '../../../components/SettingsModule';
import GuestManagement from '../../../components/GuestManagement';
import ShelvesModule from '../../../components/ShelvesModule';
import MemberPortal from '../../../components/MemberPortal';

import { useBranch } from '../../../context/BranchContext';
import { api, getStoredUser, clearAuth } from '../../../lib/api';
import { checkTabAccess } from '../../../lib/rbac-config';
import { ShieldAlert } from 'lucide-react';

const SLUG_TO_TAB = {
  dashboard: 'dashboard',
  books: 'books',
  'book-copies': 'books',
  circulation: 'circulation',
  reservations: 'circulation',
  overdue: 'circulation',
  fines: 'circulation',
  members: 'members',
  'membership-plans': 'members',
  guest_management: 'guest_management',
  guest_dashboard: 'guest_dashboard',
  guest_all: 'guest_all',
  guest_requests: 'guest_requests',
  guest_visits: 'guest_visits',
  guest_enquiries: 'guest_enquiries',
  guest_events: 'guest_events',
  guest_activity: 'guest_activity',
  guest_reports: 'guest_reports',
  guests: 'guest_all',
  'guest-dashboard': 'guest_dashboard',
  'all-guests': 'guest_all',
  'guest-visits': 'guest_visits',
  'guest-requests': 'guest_requests',
  'guest-enquiries': 'guest_enquiries',
  'guest-events': 'guest_events',
  'guest-activity': 'guest_activity',
  'guest-reports': 'guest_reports',
  staff: 'staff',
  roles: 'staff',
  permissions: 'staff',
  branches: 'branches',
  procurement: 'erp',
  vendors: 'erp',
  'purchase-orders': 'erp',
  budgets: 'erp',
  'ai-analytics': 'ai_engine',
  reports: 'analytics',
  notifications: 'notifications',
  security: 'security',
  settings: 'settings',
  shelves: 'shelves',
  digital_library: 'digital_library',
  research: 'research',
  community: 'community',
  subscriptions: 'subscriptions'
};

const TAB_CONFIGS = {
  dashboard: { label: 'Dashboard', permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
  books: { label: 'Book Catalog & Barcodes', permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
  members: { label: 'Member Management', permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_management: { label: 'Guest & Visitor Desk', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_dashboard: { label: 'Guest Dashboard', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_all: { label: 'All Guests', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_requests: { label: 'Guest Requests', permission: 'GUEST_REQUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_visits: { label: 'Guest Visits', permission: 'GUEST_VISIT_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_enquiries: { label: 'Guest Enquiries', permission: 'GUEST_ENQUIRY_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_events: { label: 'Events & Registrations', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_activity: { label: 'Guest Activity', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_reports: { label: 'Guest Reports', permission: 'GUEST_REPORT_VIEW', feature: 'MEMBER_MANAGEMENT' },
  staff: { label: 'Staff Management', permission: 'STAFF_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
  circulation: { label: 'Issue & Return Kiosk', permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
  notifications: { label: 'Notification Engine', permission: 'REPORT_VIEW', feature: 'EMAIL_NOTIFICATIONS' },
  branches: { label: 'Multi-Branch Network', permission: 'BRANCH_VIEW', feature: 'MULTI_BRANCH' },
  erp: { label: 'ERP & Procurement', permission: 'VENDOR_VIEW', feature: 'ERP' },
  digital_library: { label: 'DRM Digital Library', permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
  research: { label: 'Research & Citations', permission: 'RESEARCH_WORKSPACE_VIEW', feature: 'BASIC_REPORTS' },
  community: { label: 'Community & Support', permission: 'COMMUNITY_VIEW', feature: 'BASIC_REPORTS' },
  ai_engine: { label: 'AI Analytics Engine', permission: 'AI_INSIGHTS_VIEW', feature: 'AI_ENGINE' },
  analytics: { label: 'Reporting & Analytics', permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' },
  subscriptions: { label: 'Subscription & Billing', permission: 'SUBSCRIPTION_VIEW', feature: 'SINGLE_BRANCH' },
  security: { label: 'Security & Audit Logs', permission: 'AUDIT_LOG_VIEW', feature: 'SINGLE_BRANCH' },
  settings: { label: 'System Settings', permission: 'TENANT_SETTINGS_VIEW', feature: 'SINGLE_BRANCH' }
};

export default function TenantDynamicRoutePage() {
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const { activeBranchId, setBranchesList } = useBranch();

  const slugArray = Array.isArray(params?.slug) ? params.slug : (params?.slug ? [params.slug] : ['dashboard']);
  const primarySlug = slugArray[0] || 'dashboard';
  const initialTab = SLUG_TO_TAB[primarySlug] || 'dashboard';

  const [user, setUser] = useState(null);
  const [activeTenant, setActiveTenant] = useState(null);
  const [activeRole, setActiveRole] = useState('tenant_admin');
  const [activeTab, setActiveTab] = useState(initialTab);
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

  const refetchBooks = async () => {
    const res = await api.get('/books').catch(() => []);
    setBooks(Array.isArray(res) ? res : (res?.data || []));
  };
  const refetchMembers = async () => {
    const res = await api.get('/members').catch(() => []);
    setMembers(Array.isArray(res) ? res : (res?.data || []));
  };
  const refetchCirculation = async () => setCirculation(await api.get('/circulation').catch(() => []));
  const refetchNotifications = async () => setNotifications(await api.get('/notifications').catch(() => []));
  const refetchPurchaseOrders = async () => setPurchaseOrders(await api.get('/erp/purchase-orders').catch(() => []));
  const refetchAuditLogs = async () => setAuditLogs(await api.get('/audit-logs').catch(() => []));
  const refetchStaff = async () => setStaff(await api.get('/staff').catch(() => []));
  const refetchBranches = async () => setBranches(await api.get('/branches').catch(() => []));

  useEffect(() => {
    const tabFromUrl = SLUG_TO_TAB[primarySlug] || 'dashboard';
    setActiveTab(tabFromUrl);
  }, [primarySlug]);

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
        setBooks(Array.isArray(booksData) ? booksData : (booksData?.data || []));
        setMembers(Array.isArray(membersData) ? membersData : (membersData?.data || []));
        setCirculation(Array.isArray(circulationData) ? circulationData : (circulationData?.data || []));
        setNotifications(Array.isArray(notificationsData) ? notificationsData : (notificationsData?.data || []));
        setVendors(Array.isArray(vendorsData) ? vendorsData : (vendorsData?.data || []));
        setPurchaseOrders(Array.isArray(poData) ? poData : (poData?.data || []));
        setAuditLogs(Array.isArray(auditData) ? auditData : (auditData?.data || []));
        setStaff(Array.isArray(staffData) ? staffData : (staffData?.data || []));
        const bList = Array.isArray(branchesData) ? branchesData : (branchesData?.data || []);
        setBranches(bList);
        if (typeof setBranchesList === 'function') setBranchesList(bList);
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
  }, [router, activeBranchId]);

  if (!activeTenant || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] text-slate-500 dark:text-slate-400 text-sm font-semibold">
        Loading your library workspace...
      </div>
    );
  }

  const tabConfig = TAB_CONFIGS[activeTab] || TAB_CONFIGS.books;
  const getRequiredPermission = () => {
    if (activeRole === 'member') {
      if (activeTab === 'books') return 'BOOK_VIEW';
      if (activeTab === 'circulation') return 'MY_BORROWED_BOOKS';
      if (activeTab === 'members') return 'MY_PROFILE';
      if (activeTab === 'notifications') return 'MY_PROFILE';
      return 'MY_PROFILE';
    }
    return tabConfig.permission;
  };

  const access = checkTabAccess(
    activeRole,
    activeTenant.tier,
    getRequiredPermission(),
    tabConfig.feature
  );

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    const slugMap = {
      dashboard: 'dashboard',
      books: 'books',
      circulation: 'circulation',
      members: 'members',
      staff: 'staff',
      branches: 'branches',
      erp: 'procurement',
      ai_engine: 'ai-analytics',
      analytics: 'reports',
      notifications: 'notifications',
      security: 'security',
      settings: 'settings',
      shelves: 'shelves',
      digital_library: 'digital_library'
    };
    const targetSlug = slugMap[newTab] || newTab;
    window.history.pushState({}, '', `/tenant/${targetSlug}`);
  };

  return (
    <div className="h-screen max-h-screen flex bg-[var(--bg-main)] text-[var(--text-main)] overflow-hidden">
      <Navigation
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        activeTenantTier={activeTenant.tier}
        activeTenant={activeTenant}
        activeRole={activeRole}
        mobileNavOpen={mobileNavOpen}
        onCloseMobileNav={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          activeTenantTier={activeTenant.tier}
          activeRole={activeRole}
          setActiveRole={setActiveRole}
          activeTab={activeTab}
          setActiveTab={handleTabChange}
          activeTenant={activeTenant}
          setActiveTenant={setActiveTenant}
          onToggleMobileNav={() => setMobileNavOpen(true)}
          onNavigate={handleTabChange}
        />

        <main className="flex-1 h-full overflow-y-auto px-4 md:px-8 py-6 space-y-6 custom-scrollbar focus:outline-none">
          {!access.allowed ? (
            <div className="p-12 text-center bg-white dark:bg-[#0f172a] rounded-3xl border border-red-500/20 shadow-xl max-w-xl mx-auto mt-8">
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-red-500/20">
                <ShieldAlert className="w-8 h-8 text-red-500" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                {access.reason === 'FEATURE_LOCKED' ? 'Subscription Tier Upgrade Required' : 'Access Restricted'}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                {access.reason === 'FEATURE_LOCKED'
                  ? `The ${tabConfig.label} module is not available on your current ${activeTenant.tier.toUpperCase()} tier.`
                  : 'You do not have the required role permissions to view this module.'}
              </p>
              {access.reason === 'FEATURE_LOCKED' && (
                <div className="mt-4">
                  <UpgradePlanCard currentPlan={activeTenant.tier} />
                </div>
              )}
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                activeRole === 'member' ? (
                  <MemberPortal
                    memberId={user?.id}
                    books={books}
                    circulation={circulation}
                    onRefresh={() => { refetchBooks(); refetchCirculation(); }}
                  />
                ) : (
                  <DashboardModule
                    books={books}
                    members={members}
                    circulation={circulation}
                    vendors={vendors}
                    purchaseOrders={purchaseOrders}
                    activeTenantTier={activeTenant.tier}
                    setActiveTab={handleTabChange}
                    onRefresh={() => {
                      refetchBooks();
                      refetchMembers();
                      refetchCirculation();
                      refetchPurchaseOrders();
                    }}
                  />
                )
              )}
              {activeTab === 'books' && (
                <BooksModule
                  books={books}
                  branches={branches}
                  onRefresh={refetchBooks}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                />
              )}
              {activeTab === 'members' && (
                <MembersModule
                  members={members}
                  onRefresh={refetchMembers}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                  activeTenantId={activeTenant?.id}
                />
              )}
              {(activeTab === 'guest_management' || activeTab === 'guest_dashboard' || activeTab === 'guest_all' || activeTab === 'guest_requests' || activeTab === 'guest_visits' || activeTab === 'guest_enquiries' || activeTab === 'guest_events' || activeTab === 'guest_activity' || activeTab === 'guest_reports') && (
                <GuestManagement
                  user={user}
                  activeTenant={activeTenant}
                  branches={branches}
                  initialTab={activeTab.replace('guest_', '')}
                />
              )}
              {activeTab === 'staff' && (
                <StaffModule
                  staff={staff}
                  branches={branches}
                  onRefresh={refetchStaff}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                  activeTenantId={activeTenant?.id}
                />
              )}
              {activeTab === 'circulation' && (
                <CirculationModule
                  circulation={circulation}
                  books={books}
                  members={members}
                  initialSubTab={primarySlug === 'overdue' || primarySlug === 'fines' ? 'overdue' : (primarySlug === 'reservations' ? 'reservations' : (primarySlug === 'issue' ? 'issue' : 'active'))}
                  refetchCirculation={refetchCirculation}
                  refetchBooks={refetchBooks}
                  activeTenant={activeTenant}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                />
              )}
              {activeTab === 'notifications' && (
                <NotificationEngine
                  notifications={notifications}
                  onRefresh={refetchNotifications}
                  activeRole={activeRole}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === 'branches' && (
                <BranchesModule
                  branches={branches}
                  books={books}
                  onRefresh={refetchBranches}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                />
              )}
              {activeTab === 'shelves' && (
                <ShelvesModule
                  branches={branches}
                  activeTenantTier={activeTenant.tier}
                />
              )}
              {activeTab === 'erp' && (
                <ERPModule
                  vendors={vendors}
                  purchaseOrders={purchaseOrders}
                  books={books}
                  activeTenantTier={activeTenant.tier}
                  onRefresh={() => {
                    refetchPurchaseOrders();
                    refetchBooks();
                  }}
                />
              )}
              {activeTab === 'digital_library' && (
                <DigitalLibrary
                  books={books}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                  user={user}
                />
              )}
              {activeTab === 'research' && (
                <ResearchWorkspace
                  books={books}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                />
              )}
              {activeTab === 'community' && (
                <CommunityModule
                  activeRole={activeRole}
                  activeTenantTier={activeTenant.tier}
                />
              )}
              {activeTab === 'ai_engine' && (
                <AIEngineModule
                  books={books}
                  circulation={circulation}
                  members={members}
                  activeTenantTier={activeTenant.tier}
                />
              )}
              {activeTab === 'analytics' && (
                <AnalyticsModule
                  books={books}
                  members={members}
                  circulation={circulation}
                  branches={branches}
                  activeTenantTier={activeTenant.tier}
                />
              )}
              {activeTab === 'subscriptions' && (
                <SubscriptionModule
                  activeTenant={activeTenant}
                  onUpgradePlan={(newTier) => setActiveTenant({ ...activeTenant, tier: newTier })}
                />
              )}
              {activeTab === 'security' && (
                <SecurityAudit
                  auditLogs={auditLogs}
                  onRefresh={refetchAuditLogs}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsModule
                  activeTenant={activeTenant}
                  activeRole={activeRole}
                  onRefresh={async () => {}}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
