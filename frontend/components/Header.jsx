'use client';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Building2,
  Bell,
  Sparkles,
  Search,
  Sun,
  Moon,
  LogOut,
  Menu,
  Command,
  X,
  BookOpen,
  GitBranch,
  User,
  ShieldCheck,
  ChevronDown,
  ShoppingBag,
  Layers,
  RefreshCw,
  Users,
  UserCog,
  FileText,
  Quote,
  BarChart3,
  CreditCard,
  ShieldAlert,
  Settings,
  Send,
  LayoutDashboard,
  ArrowRight,
  CornerDownLeft,
  BookMarked
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { api, logout, getStoredUser } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import IconButton from './IconButton';
import BrandLogo from './ui/BrandLogo';
import PersonalProfileModal from './PersonalProfileModal';

const formatNotificationMessage = (msg) => {
  if (!msg) return '';
  return msg
    .replace(/\{\{\s*book_title\s*\}\}/gi, 'borrowed book')
    .replace(/\{\{\s*due_date\s*\}\}/gi, 'due date')
    .replace(/\{\{\s*[\w.]+\s*\}\}/g, '');
};

const ALL_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard Overview',
    category: 'Core',
    description: 'Executive dashboard, circulation stats, quick overview',
    keywords: ['dashboard', 'home', 'overview', 'summary', 'main', 'stats', 'analytics overview'],
    icon: LayoutDashboard,
    color: 'text-indigo-400',
    badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
  },
  {
    id: 'books',
    label: 'Book Catalog & Barcodes',
    category: 'Library',
    description: 'Search catalog, add books, manage copies, RFID & barcodes',
    keywords: ['books', 'book', 'catalog', 'isbn', 'author', 'title', 'inventory', 'barcode', 'copy', 'copies', 'rfid'],
    icon: BookOpen,
    color: 'text-emerald-400',
    badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  },
  {
    id: 'circulation',
    label: 'Circulation & Loans Desk',
    category: 'Desk',
    description: 'Issue books, returns, renewals, overdue fines, reservations',
    keywords: ['circulation', 'loans', 'issue', 'return', 'renew', 'fines', 'overdue', 'borrow', 'desk', 'reservations'],
    icon: RefreshCw,
    color: 'text-amber-400',
    badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  },
  {
    id: 'members',
    label: 'Member Directory & Plans',
    category: 'Users',
    description: 'Member records, registration, digital cards, subscription plans',
    keywords: ['member', 'members', 'directory', 'users', 'students', 'plans', 'card', 'id', 'subscriptions'],
    icon: Users,
    color: 'text-sky-400',
    badgeColor: 'bg-sky-500/10 text-sky-400 border-sky-500/20'
  },
  {
    id: 'erp',
    label: 'ERP & Procurement',
    category: 'Operations',
    description: 'Vendors, purchase orders, procurement budgets, supply requests',
    keywords: ['procurement', 'erp', 'vendor', 'vendors', 'purchase order', 'purchase orders', 'po', 'budget', 'budgets', 'supplier', 'suppliers', 'invoices'],
    icon: ShoppingBag,
    color: 'text-rose-400',
    badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
  },
  {
    id: 'guest_management',
    label: 'Guest & Visitor Desk',
    category: 'Visitors',
    description: 'Visitor passes, day passes, guest logs, enquiries, events',
    keywords: ['guest', 'guests', 'visitor', 'visitors', 'pass', 'enquiry', 'visit', 'walk-in', 'events'],
    icon: User,
    color: 'text-teal-400',
    badgeColor: 'bg-teal-500/10 text-teal-400 border-teal-500/20'
  },
  {
    id: 'shelves',
    label: 'Shelves & Inventory',
    category: 'Library',
    description: 'Smart shelf maps, aisle racks, physical locations & audits',
    keywords: ['shelf', 'shelves', 'rack', 'aisle', 'inventory', 'location', 'storage', 'audit'],
    icon: Layers,
    color: 'text-purple-400',
    badgeColor: 'bg-purple-500/10 text-purple-400 border-purple-500/20'
  },
  {
    id: 'staff',
    label: 'Staff & Roles',
    category: 'Operations',
    description: 'Staff directory, librarian permissions, role assignment',
    keywords: ['staff', 'roles', 'permissions', 'admin', 'librarians', 'access', 'team', 'users'],
    icon: UserCog,
    color: 'text-cyan-400',
    badgeColor: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
  },
  {
    id: 'branches',
    label: 'Multi-Branch Network',
    category: 'Operations',
    description: 'Branch locations, switch workspace branch, branch inventory',
    keywords: ['branch', 'branches', 'network', 'campus', 'location', 'multi-branch'],
    icon: GitBranch,
    color: 'text-blue-400',
    badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
  },
  {
    id: 'digital_library',
    label: 'DRM Digital Library',
    category: 'Digital',
    description: 'E-books, DRM protected digital reader, PDF publications',
    keywords: ['digital', 'drm', 'ebook', 'ebooks', 'pdf', 'reader', 'online', 'epub', 'digital library'],
    icon: FileText,
    color: 'text-fuchsia-400',
    badgeColor: 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20'
  },
  {
    id: 'ai_engine',
    label: 'AI Analytics Engine',
    category: 'Intelligence',
    description: 'Predictive demand forecasting, AI assistant & recommendations',
    keywords: ['ai', 'artificial intelligence', 'analytics', 'predictions', 'recommendations', 'insights', 'forecasting'],
    icon: Sparkles,
    color: 'text-violet-400',
    badgeColor: 'bg-violet-500/10 text-violet-400 border-violet-500/20'
  },
  {
    id: 'research',
    label: 'Research & Citations',
    category: 'Intelligence',
    description: 'Academic citations, bibliography formatting, paper drafts',
    keywords: ['research', 'citations', 'workspace', 'papers', 'apa', 'mla', 'academic'],
    icon: Quote,
    color: 'text-indigo-400',
    badgeColor: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
  },
  {
    id: 'analytics',
    label: 'Reports & Analytics',
    category: 'Intelligence',
    description: 'Circulation metrics, user engagement, revenue & export data',
    keywords: ['reports', 'analytics', 'charts', 'statistics', 'export', 'metrics', 'trends', 'revenue'],
    icon: BarChart3,
    color: 'text-orange-400',
    badgeColor: 'bg-orange-500/10 text-orange-400 border-orange-500/20'
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions & Billing',
    category: 'System',
    description: 'Subscription plans, upgrade license, billing invoices',
    keywords: ['subscription', 'subscriptions', 'plans', 'billing', 'upgrade', 'pricing', 'tier', 'license'],
    icon: CreditCard,
    color: 'text-emerald-400',
    badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  },
  {
    id: 'security',
    label: 'Security & Audit Logs',
    category: 'System',
    description: 'System audit logs, IP tracking, compliance trails',
    keywords: ['security', 'audit', 'logs', 'compliance', 'ip', 'history', 'access log'],
    icon: ShieldAlert,
    color: 'text-rose-400',
    badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20'
  },
  {
    id: 'settings',
    label: 'System Settings & Rules',
    category: 'System',
    description: 'Library rules, loan policy, fine amounts, tenant configuration',
    keywords: ['settings', 'rules', 'fines rule', 'policy', 'configuration', 'setup', 'system'],
    icon: Settings,
    color: 'text-slate-400',
    badgeColor: 'bg-slate-500/10 text-slate-400 border-slate-500/20'
  },
  {
    id: 'notifications',
    label: 'Notification Center',
    category: 'System',
    description: 'Automated email alerts, due reminders, SMS dispatch logs',
    keywords: ['notification', 'notifications', 'alerts', 'reminders', 'emails', 'sms', 'messages'],
    icon: Send,
    color: 'text-yellow-400',
    badgeColor: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
  }
];

export default function Header({
  activeTenant,
  activeRole,
  searchTerm,
  setSearchTerm,
  notifications = [],
  refetchNotifications,
  onToggleMobileNav,
  onNavigate
}) {
  const router = useRouter();
  const { branches, activeBranchId, setActiveBranchId, isBranchLocked } = useBranch();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showPersonalProfileModal, setShowPersonalProfileModal] = useState(false);
  const [localItems, setLocalItems] = useState(notifications);
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // Live query state inside command palette
  const [paletteQuery, setPaletteQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [liveBooks, setLiveBooks] = useState([]);
  const [liveMembers, setLiveMembers] = useState([]);
  const [isSearchingLive, setIsSearchingLive] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const paletteInputRef = useRef(null);

  useEffect(() => {
    setCurrentUser(getStoredUser());
  }, []);

  useEffect(() => {
    if (Array.isArray(notifications)) {
      setLocalItems(notifications);
    }
  }, [notifications]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await api.get('/notifications');
        if (isMounted && Array.isArray(data)) {
          setLocalItems(data);
        }
      } catch (e) {}
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadItems = Array.isArray(localItems)
    ? localItems.filter((n) => !n.isRead && !n.is_read)
    : [];

  const handleMarkAllAsRead = async () => {
    if (isMarkingRead) return;
    setIsMarkingRead(true);
    setLocalItems((prev) =>
      Array.isArray(prev) ? prev.map((n) => ({ ...n, isRead: true, is_read: true })) : []
    );
    try {
      await api.patch('/notifications/read-all');
      if (refetchNotifications) {
        await refetchNotifications();
      }
    } catch (e) {
      console.error('Error marking all notifications as read:', e);
    } finally {
      setIsMarkingRead(false);
    }
  };

  const handleMarkSingleAsRead = async (id) => {
    setLocalItems((prev) =>
      Array.isArray(prev)
        ? prev.map((n) => (n.id === id ? { ...n, isRead: true, is_read: true } : n))
        : []
    );
    try {
      await api.patch(`/notifications/${id}/read`);
      if (refetchNotifications) {
        await refetchNotifications();
      }
    } catch (e) {
      console.error('Error marking notification as read:', e);
    }
  };

  // Keyboard shortcut for Command Palette
  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));

    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdPaletteOpen((prev) => {
          const next = !prev;
          if (next) {
            setPaletteQuery(searchTerm || '');
            setSelectedIndex(0);
          }
          return next;
        });
      }
      if (e.key === 'Escape') {
        setCmdPaletteOpen(false);
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchTerm]);

  // Sync palette query when opening
  const openPalette = () => {
    setPaletteQuery(searchTerm || '');
    setSelectedIndex(0);
    setCmdPaletteOpen(true);
  };

  // Debounced live data search for books and members
  useEffect(() => {
    if (!cmdPaletteOpen) return;
    const query = paletteQuery.trim().toLowerCase();
    if (query.length < 2) {
      setLiveBooks([]);
      setLiveMembers([]);
      setIsSearchingLive(false);
      return;
    }

    setIsSearchingLive(true);
    const timer = setTimeout(async () => {
      try {
        const [booksRes, membersRes] = await Promise.allSettled([
          api.get('/books'),
          api.get('/members')
        ]);

        if (booksRes.status === 'fulfilled') {
          const bList = Array.isArray(booksRes.value) ? booksRes.value : (booksRes.value?.data || []);
          const filteredB = bList.filter((b) => {
            const t = (b.title || '').toLowerCase();
            const a = (b.author || '').toLowerCase();
            const isbn = (b.isbn || '').toLowerCase();
            const cat = (b.category || '').toLowerCase();
            return t.includes(query) || a.includes(query) || isbn.includes(query) || cat.includes(query);
          }).slice(0, 4);
          setLiveBooks(filteredB);
        }

        if (membersRes.status === 'fulfilled') {
          const mList = Array.isArray(membersRes.value) ? membersRes.value : (membersRes.value?.data || []);
          const filteredM = mList.filter((m) => {
            const name = (m.name || `${m.first_name || ''} ${m.last_name || ''}`).toLowerCase();
            const email = (m.email || '').toLowerCase();
            const code = (m.member_code || m.card_number || '').toLowerCase();
            return name.includes(query) || email.includes(query) || code.includes(query);
          }).slice(0, 4);
          setLiveMembers(filteredM);
        }
      } catch (err) {
        console.warn('Live search error:', err);
      } finally {
        setIsSearchingLive(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [paletteQuery, cmdPaletteOpen]);

  // Filtered Navigation items
  const filteredNavItems = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return ALL_NAV_ITEMS;

    return ALL_NAV_ITEMS.filter((item) => {
      if (item.label.toLowerCase().includes(q)) return true;
      if (item.category.toLowerCase().includes(q)) return true;
      if (item.description.toLowerCase().includes(q)) return true;
      if (item.keywords.some((k) => k.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [paletteQuery]);

  // Combined flat list for keyboard arrow navigation
  const allResults = useMemo(() => {
    const list = [];
    filteredNavItems.forEach((nav) => {
      list.push({ type: 'nav', id: nav.id, item: nav });
    });
    liveBooks.forEach((book) => {
      list.push({ type: 'book', id: `book-${book.id}`, item: book });
    });
    liveMembers.forEach((member) => {
      list.push({ type: 'member', id: `member-${member.id}`, item: member });
    });
    return list;
  }, [filteredNavItems, liveBooks, liveMembers]);

  // Handle item selection
  const handleSelectResult = (result) => {
    if (!result) return;
    setCmdPaletteOpen(false);

    if (result.type === 'nav') {
      if (setSearchTerm) setSearchTerm('');
      if (onNavigate) {
        onNavigate(result.id);
      }
    } else if (result.type === 'book') {
      if (setSearchTerm) setSearchTerm(result.item.title || '');
      if (onNavigate) {
        onNavigate('books');
      }
    } else if (result.type === 'member') {
      if (setSearchTerm) setSearchTerm(result.item.name || result.item.email || '');
      if (onNavigate) {
        onNavigate('members');
      }
    }
  };

  // Keyboard navigation within the palette
  const handlePaletteKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (allResults.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + (allResults.length || 1)) % (allResults.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (allResults[selectedIndex]) {
        handleSelectResult(allResults[selectedIndex]);
      } else if (filteredNavItems.length > 0) {
        handleSelectResult({ type: 'nav', id: filteredNavItems[0].id, item: filteredNavItems[0] });
      }
    }
  };

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('ai-library-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('ai-library-theme', 'light');
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const getRoleInitials = (role) => {
    switch (role) {
      case 'tenant_admin': return 'TA';
      case 'librarian': return 'HL';
      case 'assistant_librarian': return 'AL';
      case 'super_admin': return 'SA';
      case 'member': return 'MB';
      default: return 'AD';
    }
  };

  return (
    <>
      <header className="h-[68px] sm:h-[72px] border-b border-slate-200/90 dark:border-[#26304a] bg-[var(--bg-header)] backdrop-blur-xl flex items-center justify-between px-3 sm:px-6 sticky top-0 z-40 transition-colors duration-200 gap-2 sm:gap-4">
        {/* Left: Mobile Menu, Mobile Branding & Search Input */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-[560px]">
          <IconButton
            icon={Menu}
            onClick={onToggleMobileNav}
            label="Open mobile menu"
            className="lg:hidden shrink-0"
          />

          {/* Show Brand Logo on Mobile Only */}
          <div className="flex items-center gap-2 shrink-0 lg:hidden">
            <BrandLogo size="sm" className="shrink-0 rounded-xl" priority />
          </div>

          {/* Header Search Bar */}
          <div 
            onClick={openPalette}
            className="relative flex-1 min-w-0 max-w-[150px] xs:max-w-[200px] sm:max-w-[280px] md:max-w-[360px] cursor-pointer group"
          >
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-hover:text-purple-500 transition-colors pointer-events-none" />
            <input
              type="text"
              readOnly
              className="input-field pl-9 pr-8 sm:pr-14 py-1.5 sm:py-2 text-xs rounded-xl cursor-pointer bg-slate-100 dark:bg-[#0d1326] border-slate-200 dark:border-[#26304a] text-slate-900 dark:text-white placeholder:text-slate-400 group-hover:border-purple-500/60 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 w-full select-none"
              placeholder="Search catalog, ERP, members..."
              value={searchTerm || ''}
            />
            <div
              className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 bg-slate-200 dark:bg-[#111a30] border border-slate-300 dark:border-[#26304a] px-1.5 py-0.5 rounded-md group-hover:bg-purple-500/20 group-hover:text-purple-400 group-hover:border-purple-500/30 transition-colors"
            >
              <Command size={10} /> K
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Global Branch Selector Pill */}
          {activeRole !== 'member' && (
            <div className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl border border-purple-500/30 bg-purple-500/10 dark:bg-purple-500/20 text-slate-900 dark:text-white shadow-xs shrink-0 max-w-[120px] xs:max-w-[150px] sm:max-w-[210px]">
              <GitBranch size={13} className="text-purple-600 dark:text-purple-400 shrink-0" />
              {isBranchLocked || ['librarian', 'assistant_librarian'].includes(activeRole) ? (
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate w-full flex items-center gap-1" title="Assigned Branch">
                  <span className="truncate">{branches.find(b => b.id === activeBranchId)?.name || 'Assigned Branch'}</span>
                </div>
              ) : (
                <select
                  value={activeBranchId || 'all'}
                  onChange={(e) => setActiveBranchId(e.target.value === 'all' ? '' : e.target.value)}
                  className="bg-transparent text-xs font-extrabold text-slate-900 dark:text-white border-none focus:outline-none cursor-pointer pr-1 truncate w-full"
                  aria-label="Global Branch Workspace Selector"
                >
                  <option value="all" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold">🏢 All Branches</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold">
                      🏢 {b.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-xs"
          >
            <Sun size={15} className="hidden dark:block text-cyan-400" />
            <Moon size={15} className="block dark:hidden text-purple-600" />
          </button>

          {/* Notifications Button with Popover */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowProfileMenu(false);
              }}
              aria-label="Notifications"
              className="w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 transition-all cursor-pointer flex items-center justify-center relative shrink-0 shadow-xs"
            >
              <Bell size={15} className="text-purple-600 dark:text-purple-400" />
              {unreadItems.length > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-purple-600 text-white ring-2 ring-white dark:ring-[#070b12] shadow-xs">
                  {unreadItems.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="glass-card absolute top-[125%] right-0 w-[290px] sm:w-[340px] p-4 z-50 shadow-2xl border border-purple-500/25 dark:border-white/10 rounded-2xl animate-in fade-in duration-150">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Bell size={15} className="text-purple-600 dark:text-purple-400" />
                    <span className="font-bold text-xs text-slate-900 dark:text-white">Notifications Center</span>
                  </div>
                  <span className="badge badge-basic text-[10px] font-mono">{unreadItems.length} Unread</span>
                </div>
                <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
                  {unreadItems.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      🎉 You&apos;re all caught up! No unread notifications.
                    </div>
                  ) : (
                    unreadItems.map((n) => (
                      <div
                        key={n.id || Math.random()}
                        onClick={() => n.id && handleMarkSingleAsRead(n.id)}
                        className="p-2.5 rounded-xl bg-purple-50/40 dark:bg-white/[0.04] border border-purple-500/20 dark:border-white/10 text-xs transition hover:border-purple-500/40 cursor-pointer group"
                        title="Click to mark as read"
                      >
                        <div className="flex justify-between items-center text-purple-600 dark:text-cyan-400 font-semibold mb-1">
                          <span className="flex items-center gap-1.5 truncate max-w-[180px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0" />
                            {n.title || n.user || 'System Alert'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal shrink-0">
                            {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                          </span>
                        </div>
                        <div className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                          {formatNotificationMessage(n.message || n.type)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="pt-3 mt-3 border-t border-slate-200 dark:border-white/10 flex justify-between items-center text-xs">
                  <button
                    onClick={handleMarkAllAsRead}
                    disabled={isMarkingRead || unreadItems.length === 0}
                    className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isMarkingRead ? 'Marking...' : 'Mark All as Read'}
                  </button>
                  <button
                    onClick={() => { setShowNotifications(false); onNavigate?.('notifications'); }}
                    className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    View All →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown Button */}
          <div className="relative" ref={profileRef}>
            <button
              id="header-profile-dropdown-btn"
              onClick={() => {
                setShowProfileMenu(!showProfileMenu);
                setShowNotifications(false);
              }}
              aria-label="User Profile Menu"
              aria-expanded={showProfileMenu}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-purple-500/20 bg-purple-500/10 dark:bg-purple-500/15 text-slate-900 dark:text-white hover:bg-purple-500/20 hover:border-purple-500/30 transition-all cursor-pointer shadow-xs shrink-0"
              title="User Account & Profile"
            >
              <span className="w-6 h-6 rounded-lg bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white font-black text-[10px] flex items-center justify-center shadow-xs shrink-0">
                {getRoleInitials(activeRole || currentUser?.role)}
              </span>
              <ChevronDown
                size={13}
                className={`text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
                  showProfileMenu ? 'rotate-180' : ''
                }`}
              />
            </button>

            {showProfileMenu && (
              <div
                id="header-profile-dropdown-menu"
                className="glass-card absolute top-[125%] right-0 w-[180px] sm:w-[190px] p-1.5 z-50 shadow-2xl border border-purple-500/25 dark:border-white/10 rounded-2xl animate-in fade-in duration-150 bg-white/95 dark:bg-[#0d1326]/95 backdrop-blur-xl"
              >
                <div className="space-y-1 text-xs">
                  <button
                    id="header-profile-settings-btn"
                    onClick={() => {
                      setShowProfileMenu(false);
                      setShowPersonalProfileModal(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-purple-500/10 dark:hover:bg-white/5 font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2.5 cursor-pointer transition-colors group"
                  >
                    <User size={14} className="text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform" />
                    <span>Profile Settings</span>
                  </button>
                  <button
                    id="header-profile-logout-btn"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-2.5 cursor-pointer transition-colors group"
                  >
                    <LogOut size={14} className="text-rose-600 dark:text-rose-400 group-hover:scale-110 transition-transform" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Personal Profile Settings Modal */}
      <PersonalProfileModal
        isOpen={showPersonalProfileModal}
        onClose={() => setShowPersonalProfileModal(false)}
        activeRole={activeRole}
        activeTenant={activeTenant}
        onUserUpdated={(u) => setCurrentUser(u)}
      />

      {/* Global Command Palette & Smart Search Modal */}
      {cmdPaletteOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-start justify-center pt-8 sm:pt-16 p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCmdPaletteOpen(false);
          }}
        >
          <div className="glass-card max-w-2xl w-full max-h-[85vh] flex flex-col rounded-2xl border border-purple-500/30 bg-white/95 dark:bg-[#0a0f24]/95 backdrop-blur-2xl shadow-2xl space-y-3 overflow-hidden">
            {/* Header / Top Bar */}
            <div className="flex items-center justify-between px-4 pt-4 pb-2 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 font-black text-xs tracking-wider uppercase">
                <Command size={16} />
                <span>Global Search & Command Palette</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-block text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10">
                  ESC to close
                </span>
                <button
                  onClick={() => setCmdPaletteOpen(false)}
                  className="text-slate-400 hover:text-slate-900 dark:hover:text-white p-1 rounded-lg cursor-pointer transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Search Input Box */}
            <div className="px-4 shrink-0">
              <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-500 pointer-events-none" />
                <input
                  ref={paletteInputRef}
                  type="text"
                  autoFocus
                  className="input-field pl-10 pr-9 py-3 rounded-xl text-sm w-full bg-slate-100/90 dark:bg-[#111833] border-purple-500/30 focus:border-purple-500 focus:ring-4 focus:ring-purple-500/20 text-slate-900 dark:text-white placeholder:text-slate-400"
                  placeholder="Search pages (e.g. Procurement, Books, ERP), members, inventory..."
                  value={paletteQuery}
                  onChange={(e) => {
                    setPaletteQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  onKeyDown={handlePaletteKeyDown}
                />
                {paletteQuery && (
                  <button
                    onClick={() => {
                      setPaletteQuery('');
                      setSelectedIndex(0);
                      paletteInputRef.current?.focus();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white p-1"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Search Results / Navigation List */}
            <div className="px-4 pb-3 space-y-3 overflow-y-auto custom-scrollbar flex-1 min-h-[160px] max-h-[50vh]">
              {/* If no results matched anywhere */}
              {allResults.length === 0 && !isSearchingLive && (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                  <p className="font-semibold text-sm mb-1">No matching results found for &ldquo;{paletteQuery}&rdquo;</p>
                  <p className="text-slate-400">Try searching for &quot;Procurement&quot;, &quot;Books&quot;, &quot;Circulation&quot;, &quot;Members&quot;, or &quot;Settings&quot;.</p>
                </div>
              )}

              {/* Navigation Modules Section */}
              {filteredNavItems.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 pt-1">
                    <span>{paletteQuery ? 'Matching Pages & Modules' : 'Quick Navigation'}</span>
                    <span className="font-mono">{filteredNavItems.length} available</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {filteredNavItems.map((nav, idx) => {
                      const Icon = nav.icon;
                      const globalIdx = idx;
                      const isSelected = selectedIndex === globalIdx;

                      return (
                        <button
                          key={nav.id}
                          onClick={() => handleSelectResult({ type: 'nav', id: nav.id, item: nav })}
                          onMouseEnter={() => setSelectedIndex(globalIdx)}
                          className={`w-full text-left px-3.5 py-2.5 rounded-xl font-semibold flex items-center justify-between cursor-pointer transition-all duration-150 border ${
                            isSelected
                              ? 'bg-purple-500/15 border-purple-500/50 text-purple-900 dark:text-white shadow-sm ring-1 ring-purple-500/30'
                              : 'hover:bg-slate-100 dark:hover:bg-white/[0.04] border-transparent text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${nav.badgeColor || 'bg-purple-500/10 text-purple-400 border-purple-500/20'}`}>
                              <Icon size={16} />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs truncate">{nav.label}</span>
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded uppercase bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-mono">
                                  {nav.category}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-normal truncate">
                                {nav.description}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 text-slate-400">
                            <span className="text-[10px] font-mono hidden sm:inline">Jump to tab</span>
                            <CornerDownLeft size={13} className={isSelected ? 'text-purple-500 dark:text-cyan-400' : ''} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Matching Books Section */}
              {liveBooks.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-500 px-2">
                    <span className="flex items-center gap-1.5"><BookOpen size={12} /> Matching Books in Catalog</span>
                    <span className="font-mono">{liveBooks.length} results</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {liveBooks.map((book, bIdx) => {
                      const globalIdx = filteredNavItems.length + bIdx;
                      const isSelected = selectedIndex === globalIdx;

                      return (
                        <button
                          key={book.id}
                          onClick={() => handleSelectResult({ type: 'book', id: book.id, item: book })}
                          onMouseEnter={() => setSelectedIndex(globalIdx)}
                          className={`w-full text-left px-3.5 py-2 rounded-xl flex items-center justify-between cursor-pointer transition-all border ${
                            isSelected
                              ? 'bg-emerald-500/15 border-emerald-500/50 text-slate-900 dark:text-white shadow-sm ring-1 ring-emerald-500/30'
                              : 'hover:bg-slate-100 dark:hover:bg-white/[0.04] border-transparent text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-500/30">
                              <BookMarked size={14} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs truncate text-slate-900 dark:text-white">{book.title}</div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                By {book.author || 'Unknown'} {book.isbn ? `• ISBN: ${book.isbn}` : ''}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                            View in Catalog →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Matching Members Section */}
              {liveMembers.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-sky-500 px-2">
                    <span className="flex items-center gap-1.5"><Users size={12} /> Matching Members</span>
                    <span className="font-mono">{liveMembers.length} results</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {liveMembers.map((member, mIdx) => {
                      const globalIdx = filteredNavItems.length + liveBooks.length + mIdx;
                      const isSelected = selectedIndex === globalIdx;

                      return (
                        <button
                          key={member.id}
                          onClick={() => handleSelectResult({ type: 'member', id: member.id, item: member })}
                          onMouseEnter={() => setSelectedIndex(globalIdx)}
                          className={`w-full text-left px-3.5 py-2 rounded-xl flex items-center justify-between cursor-pointer transition-all border ${
                            isSelected
                              ? 'bg-sky-500/15 border-sky-500/50 text-slate-900 dark:text-white shadow-sm ring-1 ring-sky-500/30'
                              : 'hover:bg-slate-100 dark:hover:bg-white/[0.04] border-transparent text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/30">
                              <User size={14} />
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-xs truncate text-slate-900 dark:text-white">
                                {member.name || `${member.first_name || ''} ${member.last_name || ''}`}
                              </div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {member.email} {member.member_code ? `• ID: ${member.member_code}` : ''}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20 shrink-0">
                            View Member →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer hints */}
            <div className="px-4 py-2.5 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/20 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 font-mono text-[9px] font-bold">↑</kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 font-mono text-[9px] font-bold">↓</kbd>
                  to navigate
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 font-mono text-[9px] font-bold">↵</kbd>
                  to select
                </span>
              </div>
              <span className="font-semibold text-purple-600 dark:text-purple-400">
                Libraricore Smart Search
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}