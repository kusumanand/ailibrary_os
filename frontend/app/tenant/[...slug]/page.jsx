'use client';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  subscriptions: 'subscriptions',
  reservations: 'reservations',
  wishlist: 'wishlist',
  reading_history: 'reading_history',
  'reading-history': 'reading_history',
  fines: 'fines',
  digital_pass: 'digital_pass',
  'digital-pass': 'digital_pass',
  profile: 'profile'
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
  settings: { label: 'System Settings', permission: 'TENANT_SETTINGS_VIEW', feature: 'SINGLE_BRANCH' },
  reservations: { label: 'Holds & Queue', permission: 'MY_PROFILE', feature: 'CIRCULATION' },
  wishlist: { label: 'Wishlist & Saved', permission: 'MY_PROFILE', feature: 'CIRCULATION' },
  reading_history: { label: 'Reading History', permission: 'MY_BORROWING_HISTORY', feature: 'CIRCULATION' },
  fines: { label: 'Fines & Wallet', permission: 'MY_FINE_VIEW', feature: 'CIRCULATION' },
  digital_pass: { label: 'Digital Library Pass', permission: 'MY_DIGITAL_ID', feature: 'MEMBER_MANAGEMENT' },
  profile: { label: 'Profile & Security', permission: 'MY_PROFILE', feature: 'MEMBER_MANAGEMENT' }
};

export default function TenantDynamicRoutePage() {
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const { activeBranchId, setBranchesList } = useBranch();

  const slugArray = Array.isArray(params?.slug) ? params.slug : (params?.slug ? [params.slug] : ['dashboard']);
  const primarySlug = slugArray[0] || 'dashboard';
  const initialTab = SLUG_TO_TAB[primarySlug] || 'dashboard';

  const [mounted, setMounted] = useState(false);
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
  const [isLoading, setIsLoading] = useState(false);

  const refetchBooks = useCallback(async () => {
    try {
      const res = await api.get('/books');
      setBooks(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchBooks error:', err.message);
    }
  }, []);

  const refetchMembers = useCallback(async () => {
    try {
      const res = await api.get('/members');
      setMembers(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchMembers error:', err.message);
    }
  }, []);

  const refetchCirculation = useCallback(async () => {
    try {
      const res = await api.get('/circulation');
      setCirculation(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchCirculation error:', err.message);
    }
  }, []);

  const refetchNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchNotifications error:', err.message);
    }
  }, []);

  const refetchPurchaseOrders = useCallback(async () => {
    try {
      const res = await api.get('/erp/purchase-orders');
      setPurchaseOrders(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchPurchaseOrders error:', err.message);
    }
  }, []);

  const refetchAuditLogs = useCallback(async () => {
    try {
      const res = await api.get('/audit-logs');
      setAuditLogs(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchAuditLogs error:', err.message);
    }
  }, []);

  const refetchStaff = useCallback(async () => {
    try {
      const res = await api.get('/staff');
      setStaff(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchStaff error:', err.message);
    }
  }, []);

  const refetchBranches = useCallback(async () => {
    try {
      const res = await api.get('/branches');
      const bList = Array.isArray(res) ? res : (res?.data || []);
      setBranches(bList);
      if (typeof setBranchesList === 'function') setBranchesList(bList);
    } catch (err) {
      console.warn('refetchBranches error:', err.message);
    }
  }, [setBranchesList]);

  useEffect(() => {
    const tabFromUrl = SLUG_TO_TAB[primarySlug] || 'dashboard';
    setActiveTab(tabFromUrl);
  }, [primarySlug]);

  useEffect(() => {
    setMounted(true);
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
        const fetchSafe = (path) => api.get(path).catch(() => null);

        const [
          booksData,
          membersData,
          circulationData,
          notificationsData,
          branchesData,
          staffData,
          poData,
          auditData
        ] = await Promise.all([
          fetchSafe('/books'),
          fetchSafe('/members'),
          fetchSafe('/circulation'),
          fetchSafe('/notifications'),
          fetchSafe('/branches'),
          fetchSafe('/staff'),
          fetchSafe('/erp/purchase-orders'),
          fetchSafe('/audit-logs')
        ]);

        if (booksData !== null) setBooks(Array.isArray(booksData) ? booksData : (booksData?.data || []));
        if (membersData !== null) setMembers(Array.isArray(membersData) ? membersData : (membersData?.data || []));
        if (circulationData !== null) setCirculation(Array.isArray(circulationData) ? circulationData : (circulationData?.data || []));
        if (notificationsData !== null) setNotifications(Array.isArray(notificationsData) ? notificationsData : (notificationsData?.data || []));
        if (branchesData !== null) {
          const bList = Array.isArray(branchesData) ? branchesData : (branchesData?.data || []);
          setBranches(bList);
          if (typeof setBranchesList === 'function') setBranchesList(bList);
        }
        if (staffData !== null) setStaff(Array.isArray(staffData) ? staffData : (staffData?.data || []));
        if (poData !== null) setPurchaseOrders(Array.isArray(poData) ? poData : (poData?.data || []));
        if (auditData !== null) setAuditLogs(Array.isArray(auditData) ? auditData : (auditData?.data || []));
      } catch (err) {
        if (err?.status === 401) {
          clearAuth();
          router.push('/login');
          return;
        }
      }
    })();
  }, [router, activeBranchId, setBranchesList]);

  if (!mounted || !user) {
    return (
      <div className="h-screen flex items-center justify-center bg-[var(--bg-main)]">
        <div className="w-8 h-8 rounded-full border-2 border-purple-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  const effectiveTenant = activeTenant || {
    id: user?.tenant_id,
    name: user?.tenant_name || 'Your Library',
    subdomain: user?.subdomain || '',
    tier: user?.subscription_tier || 'basic'
  };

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
      digital_library: 'digital_library',
      reservations: 'reservations',
      wishlist: 'wishlist',
      reading_history: 'reading-history',
      fines: 'fines',
      digital_pass: 'digital-pass',
      profile: 'profile'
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
          notifications={notifications}
          refetchNotifications={refetchNotifications}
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
                    activeTenant={activeTenant}
                    user={user}
                    initialTab="overview"
                    profilePassOnly={false}
                    onNavigate={handleTabChange}
                  />
                ) : (
                  <DashboardModule
                    user={user}
                    activeTenant={activeTenant}
                    activeRole={activeRole}
                    books={books}
                    members={members}
                    circulation={circulation}
                    vendors={vendors}
                    purchaseOrders={purchaseOrders}
                    activeTenantTier={activeTenant.tier}
                    setActiveTab={handleTabChange}
                    onNavigate={handleTabChange}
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
                  refetchBooks={refetchBooks}
                  onRefresh={refetchBooks}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                  searchTerm={searchTerm}
                />
              )}
              {activeTab === 'members' && (
                activeRole === 'member' ? (
                  <MemberPortal
                    activeTenant={activeTenant}
                    user={user}
                    initialTab="digital_pass"
                    profilePassOnly={false}
                    onNavigate={handleTabChange}
                  />
                ) : (
                  <MembersModule
                    members={members}
                    onRefresh={refetchMembers}
                    activeTenantTier={activeTenant.tier}
                    activeRole={activeRole}
                    activeTenantId={activeTenant?.id}
                    searchTerm={searchTerm}
                  />
                )
              )}
              {['reservations', 'wishlist', 'reading_history', 'fines', 'digital_pass', 'profile'].includes(activeTab) && (
                <MemberPortal
                  activeTenant={activeTenant}
                  user={user}
                  initialTab={activeTab}
                  profilePassOnly={false}
                  onNavigate={handleTabChange}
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
                activeRole === 'member' ? (
                  <MemberPortal
                    activeTenant={activeTenant}
                    user={user}
                    initialTab="loans"
                    profilePassOnly={false}
                    onNavigate={handleTabChange}
                  />
                ) : (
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
                )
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
                  activeTenant={activeTenant}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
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
