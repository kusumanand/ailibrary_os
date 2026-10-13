'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Header from '../../../components/Header';
import Navigation from '../../../components/Navigation';

import BooksModule from '../../../components/BooksModule';
import MembersModule from '../../../components/MembersModule';
import CirculationModule from '../../../components/CirculationModule';
import NotificationEngine from '../../../components/NotificationEngine';
import DashboardModule from '../../../components/DashboardModule';
import GuestManagement from '../../../components/GuestManagement';
import ShelvesModule from '../../../components/ShelvesModule';

import { useBranch } from '../../../context/BranchContext';
import { api, getStoredUser, clearAuth } from '../../../lib/api';
import { checkTabAccess } from '../../../lib/rbac-config';
import { ShieldAlert } from 'lucide-react';

const SLUG_TO_TAB = {
  dashboard: 'dashboard',
  books: 'books',
  'book-copies': 'books',
  circulation: 'circulation',
  issue: 'circulation',
  return: 'circulation',
  renew: 'circulation',
  reservations: 'circulation',
  overdue: 'circulation',
  fines: 'circulation',
  members: 'members',
  inventory: 'shelves',
  shelves: 'shelves',
  notifications: 'notifications',
  guest_management: 'guest_management',
  guest_all: 'guest_all',
  guest_requests: 'guest_requests',
  guest_visits: 'guest_visits',
  guest_enquiries: 'guest_enquiries',
  guests: 'guest_all',
  'all-guests': 'guest_all',
  'guest-visits': 'guest_visits',
  'guest-requests': 'guest_requests',
  'guest-enquiries': 'guest_enquiries'
};

const TAB_CONFIGS = {
  dashboard: { label: 'Operational Dashboard', permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
  books: { label: 'Book Catalog & Barcodes', permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
  members: { label: 'Member Management', permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_management: { label: 'Guest & Visitor Desk', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_all: { label: 'All Guests', permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_requests: { label: 'Assigned Requests', permission: 'GUEST_REQUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_visits: { label: "Today's Visits", permission: 'GUEST_VISIT_VIEW', feature: 'MEMBER_MANAGEMENT' },
  guest_enquiries: { label: 'Assigned Enquiries', permission: 'GUEST_ENQUIRY_VIEW', feature: 'MEMBER_MANAGEMENT' },
  circulation: { label: 'Circulation Desk', permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
  shelves: { label: 'Inventory & Shelves', permission: 'BRANCH_VIEW', feature: 'SINGLE_BRANCH' },
  notifications: { label: 'Notification Center', permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' }
};

export default function AssistantLibrarianDynamicRoutePage() {
  const router = useRouter();
  const params = useParams();
  const { activeBranchId, setBranchesList } = useBranch();

  const slugArray = Array.isArray(params?.slug) ? params.slug : (params?.slug ? [params.slug] : ['dashboard']);
  const primarySlug = slugArray[0] || 'dashboard';
  const initialTab = SLUG_TO_TAB[primarySlug] || 'dashboard';

  const [user, setUser] = useState(null);
  const [activeTenant, setActiveTenant] = useState(null);
  const [activeRole, setActiveRole] = useState('assistant_librarian');
  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [books, setBooks] = useState([]);
  const [members, setMembers] = useState([]);
  const [circulation, setCirculation] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [branches, setBranches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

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

  const refetchBranches = useCallback(async () => {
    try {
      const res = await api.get('/branches');
      setBranches(Array.isArray(res) ? res : (res?.data || []));
    } catch (err) {
      console.warn('refetchBranches error:', err.message);
    }
  }, []);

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
    setActiveRole(storedUser.role || 'assistant_librarian');
    setActiveTenant({
      id: storedUser.tenant_id,
      name: storedUser.tenant_name || 'Your Library',
      subdomain: storedUser.subdomain || '',
      tier: storedUser.subscription_tier || 'basic'
    });

    (async () => {
      try {
        const fetchSafe = (path) => api.get(path).catch(() => null);

        const [booksData, membersData, circulationData, notificationsData, branchesData] = await Promise.all([
          fetchSafe('/books'),
          fetchSafe('/members'),
          fetchSafe('/circulation'),
          fetchSafe('/notifications'),
          fetchSafe('/branches')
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
  }, [router, activeBranchId, setBranchesList]);

  if (!activeTenant || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] text-slate-500 dark:text-slate-400 text-sm font-semibold">
        Loading Assistant Librarian console...
      </div>
    );
  }

  const tabConfig = TAB_CONFIGS[activeTab] || TAB_CONFIGS.books;
  const access = checkTabAccess(
    activeRole,
    activeTenant.tier,
    tabConfig.permission,
    tabConfig.feature
  );

  const handleTabChange = (newTab) => {
    setActiveTab(newTab);
    const slugMap = {
      dashboard: 'dashboard',
      books: 'books',
      circulation: 'circulation',
      members: 'members',
      shelves: 'inventory',
      notifications: 'notifications',
      guest_management: 'guest-management'
    };
    const targetSlug = slugMap[newTab] || newTab;
    window.history.pushState({}, '', `/assistant-librarian/${targetSlug}`);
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
                Access Restricted
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                You do not have the required permissions to access this administrative module.
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardModule
                  user={user}
                  activeTenant={activeTenant}
                  activeRole={activeRole}
                  onNavigate={handleTabChange}
                  setActiveTab={handleTabChange}
                />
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
                <MembersModule
                  members={members}
                  onRefresh={refetchMembers}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                  activeTenantId={activeTenant?.id}
                  searchTerm={searchTerm}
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
              {activeTab === 'shelves' && (
                <ShelvesModule
                  branches={branches}
                  activeTenant={activeTenant}
                  activeTenantTier={activeTenant.tier}
                  activeRole={activeRole}
                />
              )}
              {(activeTab === 'guest_management' || activeTab === 'guest_all' || activeTab === 'guest_requests' || activeTab === 'guest_visits' || activeTab === 'guest_enquiries') && (
                <GuestManagement
                  user={user}
                  activeTenant={activeTenant}
                  branches={branches}
                  initialTab={activeTab.replace('guest_', '')}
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
            </>
          )}
        </main>
      </div>
    </div>
  );
}
