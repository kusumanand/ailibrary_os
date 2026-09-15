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
import ResearchWorkspace from '../../components/ResearchWorkspace';
import CommunityModule from '../../components/CommunityModule';
import SettingsModule from '../../components/SettingsModule';
import GuestManagement from '../../components/GuestManagement';
import ShelvesModule from '../../components/ShelvesModule';
import MemberPortal from '../../components/MemberPortal';

import { useBranch } from '../../context/BranchContext';
import { api, getStoredUser, clearAuth } from '../../lib/api';
import { checkTabAccess } from '../../lib/rbac-config';
import { ShieldAlert } from 'lucide-react';

const TAB_CONFIGS = {
  dashboard: { label: 'Dashboard', permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
  books: { label: 'Book Catalog & Barcodes', permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
  shelves: { label: 'Shelves & Inventory', permission: 'BRANCH_VIEW', feature: 'SINGLE_BRANCH' },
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
  guests: { label: 'Guest & Visitor Desk', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  'guest-management': { label: 'Guest & Visitor Desk', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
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

export default function DashboardPage() {
  const router = useRouter();
  const { activeBranchId, setBranchesList } = useBranch();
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
    const storedUser = getStoredUser();
    if (!storedUser) {
      router.push('/login');
      return;
    }
    setUser(storedUser);
    if (storedUser.role === 'super_admin') {
      clearAuth();
      router.push('/login?message=Super+Admin+accounts+must+use+the+dedicated+portal+on+port+3001');
      return;
    }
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
        const isMember = (storedUser.role || '').toLowerCase() === 'member';

        if (isMember) {
          const [booksData, notificationsData, branchesData] = await Promise.all([
            fetchSafe('/books'),
            fetchSafe('/notifications'),
            fetchSafe('/branches')
          ]);
          setBooks(Array.isArray(booksData) ? booksData : (booksData?.data || []));
          setNotifications(Array.isArray(notificationsData) ? notificationsData : (notificationsData?.data || []));
          const bList = Array.isArray(branchesData) ? branchesData : (branchesData?.data || []);
          setBranches(bList);
          if (typeof setBranchesList === 'function') setBranchesList(bList);
        } else {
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
        }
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
    if ((activeRole || '').toLowerCase() === 'member') {
      if (['dashboard', 'members', 'profile', 'digital_pass', 'support', 'fines', 'wishlist', 'reservations', 'reading_history'].includes(activeTab)) return 'MY_PROFILE';
      if (activeTab === 'circulation') return 'MY_BORROWED_BOOKS';
      if (activeTab === 'books') return 'BOOK_VIEW';
      if (activeTab === 'digital_library') return 'DIGITAL_LIBRARY_VIEW';
      if (activeTab === 'research') return 'RESEARCH_WORKSPACE_VIEW';
      if (activeTab === 'community') return 'COMMUNITY_VIEW';
      if (activeTab === 'ai_engine') return 'AI_RECOMMENDATIONS';
      if (activeTab === 'notifications') return 'MY_PROFILE';
    }
    return tabConfig.permission;
  };
  const access = checkTabAccess(activeRole, activeTenant.tier, getRequiredPermission(), tabConfig.feature);

  const handlePlanUpgraded = (newTier) => {
    setActiveTenant(prev => ({ ...prev, tier: newTier }));
    refetchBooks();
    refetchPurchaseOrders();
    refetchAuditLogs();
  };

  const renderActiveModule = () => {
    // If member role is active and viewing any member-portal section, render MemberPortal with the correct initial tab
    if (activeRole === 'member') {
      const memberTabMap = {
        dashboard: 'overview',
        circulation: 'loans',
        members: 'digital_pass',
        reservations: 'reservations',
        wishlist: 'wishlist',
        fines: 'fines',
        support: 'support',
        profile: 'profile',
        digital_pass: 'digital_pass',
        reading_history: 'reading_history'
      };

      if (memberTabMap[activeTab]) {
        return (
          <MemberPortal
            activeTenant={activeTenant}
            user={user}
            initialTab={memberTabMap[activeTab]}
            onNavigate={setActiveTab}
          />
        );
      }
    }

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
      case 'dashboard':
        return <DashboardModule user={user} activeTenant={activeTenant} onNavigate={setActiveTab} />;
      case 'books':
        return <BooksModule books={books} refetchBooks={refetchBooks} activeTenant={activeTenant} activeRole={activeRole} searchTerm={searchTerm} />;
      case 'members':
        return <MembersModule members={members} refetchMembers={refetchMembers} activeTenant={activeTenant} activeRole={activeRole} />;
      case 'guest_management':
      case 'guest_dashboard':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="dashboard" />;
      case 'guest_all':
      case 'guests':
      case 'guest-management':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="all" />;
      case 'guest_requests':
      case 'guest-requests':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="requests" />;
      case 'guest_visits':
      case 'guest-visits':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="visits" />;
      case 'guest_enquiries':
      case 'guest-enquiries':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="enquiries" />;
      case 'guest_events':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="events" />;
      case 'guest_activity':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="activity" />;
      case 'guest_reports':
        return <GuestManagement user={user} activeTenant={activeTenant} initialTab="reports" />;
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
            onNavigate={setActiveTab}
          />
        );
      case 'branches':
        return <BranchesModule branches={branches} refetchBranches={refetchBranches} activeTenant={activeTenant} activeRole={activeRole} />;
      case 'shelves':
        return <ShelvesModule activeTenant={activeTenant} activeRole={activeRole} />;
      case 'digital_library':
        return <DigitalLibrary activeTenant={activeTenant} books={books} user={user} activeRole={activeRole} />;
      case 'research':
        return <ResearchWorkspace activeTenant={activeTenant} activeRole={activeRole} />;
      case 'community':
        return <CommunityModule books={books} user={user} />;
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
            onNavigate={setActiveTab}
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
    <div className="h-screen max-h-screen overflow-hidden flex bg-[var(--bg-main)]">
      <Navigation 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        activeTenantTier={activeTenant.tier}
        activeTenant={activeTenant}
        activeRole={activeRole}
        mobileNavOpen={mobileNavOpen}
        onCloseMobileNav={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          activeTenant={activeTenant}
          activeRole={activeRole}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          notifications={notifications}
          refetchNotifications={refetchNotifications}
          onToggleMobileNav={() => setMobileNavOpen(!mobileNavOpen)}
          onNavigate={setActiveTab}
        />

        <main className="flex-1 h-full overflow-y-auto p-4 md:p-7 max-w-[1400px] w-full min-w-0 custom-scrollbar">
          {renderActiveModule()}
        </main>
      </div>
    </div>
  );
}
