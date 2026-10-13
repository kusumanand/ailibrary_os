'use client';
import React, { useRef, useEffect } from 'react';
import { 
  BookOpen, 
  Users, 
  RefreshCw, 
  Send, 
  FileText, 
  Sparkles, 
  ShoppingBag, 
  BarChart3, 
  CreditCard, 
  ShieldAlert, 
  LayoutDashboard,
  Lock,
  GitBranch,
  UserCog,
  Settings,
  ChevronRight,
  User,
  Clock,
  QrCode,
  Search,
  Quote,
  MessageSquare,
  Layers,
  LogIn,
  X,
  Heart,
  BookMarked,
  IndianRupee,
  HelpCircle
} from 'lucide-react';
import { checkTabAccess, hasRolePermission } from '../lib/rbac-config';
import { useBranch } from '../context/BranchContext';
import BrandLogo from './ui/BrandLogo';

export default function Navigation({ 
  activeTab, 
  setActiveTab, 
  activeTenantTier, 
  activeTenant,
  activeRole,
  mobileNavOpen,
  onCloseMobileNav
}) {
  const { activeBranch } = useBranch();
  const desktopNavScrollRef = useRef(null);
  const mobileNavScrollRef = useRef(null);

  // Automatically scroll sidebar to active navigation item whenever route or tab changes
  useEffect(() => {
    const scrollToActive = () => {
      const scrollContainers = [desktopNavScrollRef.current, mobileNavScrollRef.current].filter(Boolean);
      
      scrollContainers.forEach((container) => {
        const activeBtn = container.querySelector('[data-active-nav="true"]');
        if (activeBtn) {
          activeBtn.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
            inline: 'nearest'
          });
        }
      });
    };

    // Trigger immediate & delayed frames to handle modal and drawer mount transitions
    const timer = setTimeout(scrollToActive, 60);
    return () => clearTimeout(timer);
  }, [activeTab, mobileNavOpen]);

  const normRole = (activeRole || 'tenant_admin').toLowerCase();

  let sections = [];

  if (normRole === 'member') {
    sections = [
      {
        title: 'Overview',
        items: [
          { id: 'dashboard', label: 'Overview Hub', icon: Sparkles, permission: 'MY_PROFILE', feature: 'CIRCULATION' },
        ]
      },
      {
        title: 'Explore & Catalog',
        items: [
          { id: 'books', label: 'Discover Books & Catalog', icon: Search, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'digital_library', label: 'DRM Digital Reader', icon: FileText, permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
        ]
      },
      {
        title: 'My Books & Activity',
        items: [
          { id: 'circulation', label: 'My Loans & Renewals', icon: RefreshCw, permission: 'MY_BORROWED_BOOKS', feature: 'CIRCULATION' },
          { id: 'reservations', label: 'Holds & Queue', icon: Clock, permission: 'MY_PROFILE', feature: 'CIRCULATION' },
          { id: 'wishlist', label: 'Wishlist & Saved', icon: Heart, permission: 'MY_PROFILE', feature: 'CIRCULATION' },
          { id: 'reading_history', label: 'Reading History', icon: BookMarked, permission: 'MY_BORROWING_HISTORY', feature: 'CIRCULATION' },
        ]
      },
      {
        title: 'Finance & Identity',
        items: [
          { id: 'fines', label: 'Fines & Wallet', icon: IndianRupee, permission: 'MY_FINE_VIEW', feature: 'CIRCULATION' },
          { id: 'digital_pass', label: 'Digital Library Pass', icon: QrCode, permission: 'MY_DIGITAL_ID', feature: 'MEMBER_MANAGEMENT' },
        ]
      },
      {
        title: 'Account & Notifications',
        items: [
          { id: 'profile', label: 'Profile & Security', icon: User, permission: 'MY_PROFILE', feature: 'MEMBER_MANAGEMENT' },
          { id: 'notifications', label: 'Notifications', icon: Send, permission: 'MY_PROFILE', feature: 'BASIC_REPORTS' },
        ]
      }
    ];
  } else if (normRole === 'assistant_librarian') {
    sections = [
      {
        title: 'Main',
        items: [
          { id: 'dashboard', label: 'Operational Console', icon: LayoutDashboard, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' }
        ]
      },
      {
        title: 'Library',
        items: [
          { id: 'books', label: 'Book Catalog & Copies', icon: BookOpen, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'shelves', label: 'Inventory & Shelves', icon: Layers, permission: 'BRANCH_VIEW', feature: 'SINGLE_BRANCH' }
        ]
      },
      {
        title: 'Circulation',
        items: [
          { id: 'circulation', label: 'Issue, Return & Fines', icon: RefreshCw, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' }
        ]
      },
      {
        title: 'Members & Visitors',
        items: [
          { id: 'members', label: 'Member Directory', icon: Users, permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
          { id: 'guest_management', label: 'Guest Management', icon: Users, permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' }
        ]
      },
      {
        title: 'Notifications',
        items: [
          { id: 'notifications', label: 'Notifications', icon: Send, permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' }
        ]
      }
    ];
  } else if (normRole === 'librarian') {
    sections = [
      {
        title: 'Main',
        items: [
          { id: 'dashboard', label: 'Operational Dashboard', icon: LayoutDashboard, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
        ]
      },
      {
        title: 'Library',
        items: [
          { id: 'books', label: 'Book Catalog & Copies', icon: BookOpen, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'shelves', label: 'Inventory & Shelves', icon: Layers, permission: 'BRANCH_VIEW', feature: 'SINGLE_BRANCH' }
        ]
      },
      {
        title: 'Circulation',
        items: [
          { id: 'circulation', label: 'Issue, Return & Fines', icon: RefreshCw, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' }
        ]
      },
      {
        title: 'Members & Visitors',
        items: [
          { id: 'members', label: 'Member Directory', icon: Users, permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
          { id: 'guest_management', label: 'Guest Management', icon: Users, permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' }
        ]
      },
      {
        title: 'Reports & Notifications',
        items: [
          { id: 'digital_library', label: 'DRM Digital Library', icon: FileText, permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
          { id: 'analytics', label: 'Operational Reports', icon: BarChart3, permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' },
          { id: 'notifications', label: 'Notifications', icon: Send, permission: 'MY_PROFILE', feature: 'BASIC_REPORTS' }
        ]
      }
    ];
  } else if (normRole === 'super_admin') {
    sections = [
      {
        title: 'Platform Governance',
        items: [
          { id: 'dashboard', label: 'Platform Governance Overview', icon: LayoutDashboard, permission: 'PLATFORM_ANALYTICS', feature: 'SINGLE_BRANCH' },
          { id: 'subscriptions', label: 'Tenants & Subscriptions', icon: CreditCard, permission: 'TENANT_MANAGEMENT', feature: 'SINGLE_BRANCH' },
          { id: 'staff', label: 'Global Users & Roles', icon: UserCog, permission: 'TENANT_MANAGEMENT', feature: 'SINGLE_BRANCH' },
        ]
      },
      {
        title: 'Global Operations',
        items: [
          { id: 'books', label: 'Global Catalog & Books', icon: BookOpen, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'circulation', label: 'Platform Circulation Kiosk', icon: RefreshCw, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
          { id: 'members', label: 'Global Member Directory', icon: Users, permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
          { id: 'guest_management', label: 'Guest Management', icon: Users, permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
          { id: 'branches', label: 'Multi-Branch Network', icon: GitBranch, permission: 'BRANCH_VIEW', feature: 'MULTI_BRANCH' }
        ]
      },
      {
        title: 'Platform Intelligence',
        items: [
          { id: 'digital_library', label: 'DRM Digital Library', icon: FileText, permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
          { id: 'ai_engine', label: 'AI Analytics Engine', icon: Sparkles, permission: 'AI_INSIGHTS_VIEW', feature: 'AI_ENGINE' },
          { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3, permission: 'PLATFORM_ANALYTICS', feature: 'BASIC_REPORTS' },
          { id: 'erp', label: 'ERP & Procurement', icon: ShoppingBag, permission: 'VENDOR_VIEW', feature: 'ERP' },
          { id: 'notifications', label: 'Notification Center', icon: Send, permission: 'REPORT_VIEW', feature: 'EMAIL_NOTIFICATIONS' }
        ]
      },
      {
        title: 'System & Security',
        items: [
          { id: 'security', label: 'Platform Security & Audit Logs', icon: ShieldAlert, permission: 'PLATFORM_AUDIT_LOGS', feature: 'SINGLE_BRANCH' },
          { id: 'settings', label: 'Global System Settings', icon: Settings, permission: 'SYSTEM_SETTINGS', feature: 'SINGLE_BRANCH' }
        ]
      }
    ];
  } else {
    sections = [
      {
        title: 'Main',
        items: [
          { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' }
        ]
      },
      {
        title: 'Library',
        items: [
          { id: 'books', label: 'Book Catalog & Barcodes', icon: BookOpen, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'shelves', label: 'Shelves & Inventory', icon: Layers, permission: 'BRANCH_VIEW', feature: 'SINGLE_BRANCH' },
          { id: 'digital_library', label: 'DRM Digital Library', icon: FileText, permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' }
        ]
      },
      {
        title: 'Circulation',
        items: [
          { id: 'circulation', label: 'Issue, Return & Fines', icon: RefreshCw, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' }
        ]
      },
      {
        title: 'Members & Team',
        items: [
          { id: 'members', label: 'Member Directory', icon: Users, permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
          { id: 'guest_management', label: 'Guest Management', icon: Users, permission: 'GUEST_VIEW', feature: 'MEMBER_MANAGEMENT' },
          { id: 'staff', label: 'Staff, Roles & Permissions', icon: UserCog, permission: 'STAFF_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'branches', label: 'Multi-Branch Network', icon: GitBranch, permission: 'BRANCH_VIEW', feature: 'MULTI_BRANCH' }
        ]
      },
      {
        title: 'Procurement & ERP',
        items: [
          { id: 'erp', label: 'Vendors, POs & Budgets', icon: ShoppingBag, permission: 'VENDOR_VIEW', feature: 'ERP' }
        ]
      },
      {
        title: 'AI & Reports',
        items: [
          { id: 'ai_engine', label: 'AI Analytics Engine', icon: Sparkles, permission: 'AI_INSIGHTS_VIEW', feature: 'AI_ENGINE' },
          { id: 'research', label: 'Research & Citations', icon: Quote, permission: 'RESEARCH_WORKSPACE_VIEW', feature: 'BASIC_REPORTS' },
          { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3, permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' },
          { id: 'notifications', label: 'Notification Center', icon: Send, permission: 'REPORT_VIEW', feature: 'EMAIL_NOTIFICATIONS' }
        ]
      },
      {
        title: 'System & Security',
        items: [
          { id: 'subscriptions', label: 'Plans & Subscriptions', icon: CreditCard, permission: 'SUBSCRIPTION_VIEW', feature: 'SINGLE_BRANCH' },
          { id: 'security', label: 'Security & Audit Logs', icon: ShieldAlert, permission: 'AUDIT_LOG_VIEW', feature: 'SINGLE_BRANCH' },
          { id: 'settings', label: 'System Settings & Rules', icon: Settings, permission: 'TENANT_SETTINGS_VIEW', feature: 'SINGLE_BRANCH' }
        ]
      }
    ];
  }

// Color Themes per Module for High-Contrast, Vibrant Sidebar Highlighting
const ITEM_THEMES = {
  dashboard: {
    iconBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35 group-hover:bg-indigo-500/30 group-hover:text-white group-hover:border-indigo-400/60',
    activeGlow: 'from-indigo-500 via-blue-600 to-indigo-700 shadow-indigo-500/50',
    accentBorder: 'border-indigo-400',
    activeBg: 'bg-gradient-to-r from-indigo-950/90 via-purple-950/60 to-indigo-950/40 border-indigo-500/50'
  },
  books: {
    iconBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35 group-hover:bg-emerald-500/30 group-hover:text-white group-hover:border-emerald-400/60',
    activeGlow: 'from-emerald-500 via-teal-600 to-emerald-700 shadow-emerald-500/50',
    accentBorder: 'border-emerald-400',
    activeBg: 'bg-gradient-to-r from-emerald-950/90 via-teal-950/60 to-slate-950/40 border-emerald-500/50'
  },
  shelves: {
    iconBg: 'bg-purple-500/20 text-purple-300 border-purple-500/35 group-hover:bg-purple-500/30 group-hover:text-white group-hover:border-purple-400/60',
    activeGlow: 'from-purple-500 via-violet-600 to-indigo-600 shadow-purple-500/50',
    accentBorder: 'border-purple-400',
    activeBg: 'bg-gradient-to-r from-purple-950/90 via-indigo-950/60 to-purple-950/40 border-purple-500/50'
  },
  digital_library: {
    iconBg: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/35 group-hover:bg-fuchsia-500/30 group-hover:text-white group-hover:border-fuchsia-400/60',
    activeGlow: 'from-fuchsia-500 via-pink-600 to-rose-600 shadow-fuchsia-500/50',
    accentBorder: 'border-fuchsia-400',
    activeBg: 'bg-gradient-to-r from-fuchsia-950/90 via-pink-950/60 to-slate-950/40 border-fuchsia-500/50'
  },
  circulation: {
    iconBg: 'bg-amber-500/20 text-amber-300 border-amber-500/35 group-hover:bg-amber-500/30 group-hover:text-white group-hover:border-amber-400/60',
    activeGlow: 'from-amber-500 via-orange-600 to-amber-700 shadow-amber-500/50',
    accentBorder: 'border-amber-400',
    activeBg: 'bg-gradient-to-r from-amber-950/90 via-orange-950/60 to-slate-950/40 border-amber-500/50'
  },
  members: {
    iconBg: 'bg-sky-500/20 text-sky-300 border-sky-500/35 group-hover:bg-sky-500/30 group-hover:text-white group-hover:border-sky-400/60',
    activeGlow: 'from-sky-500 via-blue-600 to-cyan-600 shadow-sky-500/50',
    accentBorder: 'border-sky-400',
    activeBg: 'bg-gradient-to-r from-sky-950/90 via-blue-950/60 to-slate-950/40 border-sky-500/50'
  },
  guest_management: {
    iconBg: 'bg-teal-500/20 text-teal-300 border-teal-500/35 group-hover:bg-teal-500/30 group-hover:text-white group-hover:border-teal-400/60',
    activeGlow: 'from-teal-500 via-cyan-600 to-emerald-600 shadow-teal-500/50',
    accentBorder: 'border-teal-400',
    activeBg: 'bg-gradient-to-r from-teal-950/90 via-cyan-950/60 to-slate-950/40 border-teal-500/50'
  },
  staff: {
    iconBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35 group-hover:bg-cyan-500/30 group-hover:text-white group-hover:border-cyan-400/60',
    activeGlow: 'from-cyan-500 via-blue-600 to-indigo-600 shadow-cyan-500/50',
    accentBorder: 'border-cyan-400',
    activeBg: 'bg-gradient-to-r from-cyan-950/90 via-blue-950/60 to-slate-950/40 border-cyan-500/50'
  },
  branches: {
    iconBg: 'bg-blue-500/20 text-blue-300 border-blue-500/35 group-hover:bg-blue-500/30 group-hover:text-white group-hover:border-blue-400/60',
    activeGlow: 'from-blue-500 via-indigo-600 to-violet-600 shadow-blue-500/50',
    accentBorder: 'border-blue-400',
    activeBg: 'bg-gradient-to-r from-blue-950/90 via-indigo-950/60 to-slate-950/40 border-blue-500/50'
  },
  erp: {
    iconBg: 'bg-rose-500/20 text-rose-300 border-rose-500/35 group-hover:bg-rose-500/30 group-hover:text-white group-hover:border-rose-400/60',
    activeGlow: 'from-rose-500 via-pink-600 to-rose-700 shadow-rose-500/50',
    accentBorder: 'border-rose-400',
    activeBg: 'bg-gradient-to-r from-rose-950/90 via-pink-950/60 to-slate-950/40 border-rose-500/50'
  },
  ai_engine: {
    iconBg: 'bg-violet-500/20 text-violet-300 border-violet-500/35 group-hover:bg-violet-500/30 group-hover:text-white group-hover:border-violet-400/60',
    activeGlow: 'from-violet-500 via-purple-600 to-fuchsia-600 shadow-violet-500/50',
    accentBorder: 'border-violet-400',
    activeBg: 'bg-gradient-to-r from-violet-950/90 via-purple-950/60 to-slate-950/40 border-violet-500/50'
  },
  research: {
    iconBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35 group-hover:bg-indigo-500/30 group-hover:text-white group-hover:border-indigo-400/60',
    activeGlow: 'from-indigo-500 via-purple-600 to-violet-600 shadow-indigo-500/50',
    accentBorder: 'border-indigo-400',
    activeBg: 'bg-gradient-to-r from-indigo-950/90 via-purple-950/60 to-slate-950/40 border-indigo-500/50'
  },
  analytics: {
    iconBg: 'bg-orange-500/20 text-orange-300 border-orange-500/35 group-hover:bg-orange-500/30 group-hover:text-white group-hover:border-orange-400/60',
    activeGlow: 'from-orange-500 via-amber-600 to-red-600 shadow-orange-500/50',
    accentBorder: 'border-orange-400',
    activeBg: 'bg-gradient-to-r from-orange-950/90 via-amber-950/60 to-slate-950/40 border-orange-500/50'
  },
  notifications: {
    iconBg: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/35 group-hover:bg-yellow-500/30 group-hover:text-white group-hover:border-yellow-400/60',
    activeGlow: 'from-yellow-500 via-amber-600 to-orange-600 shadow-yellow-500/50',
    accentBorder: 'border-yellow-400',
    activeBg: 'bg-gradient-to-r from-yellow-950/90 via-amber-950/60 to-slate-950/40 border-yellow-500/50'
  },
  community: {
    iconBg: 'bg-pink-500/20 text-pink-300 border-pink-500/35 group-hover:bg-pink-500/30 group-hover:text-white group-hover:border-pink-400/60',
    activeGlow: 'from-pink-500 via-rose-600 to-purple-600 shadow-pink-500/50',
    accentBorder: 'border-pink-400',
    activeBg: 'bg-gradient-to-r from-pink-950/90 via-rose-950/60 to-slate-950/40 border-pink-500/50'
  },
  subscriptions: {
    iconBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35 group-hover:bg-emerald-500/30 group-hover:text-white group-hover:border-emerald-400/60',
    activeGlow: 'from-emerald-500 via-green-600 to-teal-600 shadow-emerald-500/50',
    accentBorder: 'border-emerald-400',
    activeBg: 'bg-gradient-to-r from-emerald-950/90 via-green-950/60 to-slate-950/40 border-emerald-500/50'
  },
  security: {
    iconBg: 'bg-red-500/20 text-red-300 border-red-500/35 group-hover:bg-red-500/30 group-hover:text-white group-hover:border-red-400/60',
    activeGlow: 'from-red-500 via-rose-600 to-red-700 shadow-red-500/50',
    accentBorder: 'border-red-400',
    activeBg: 'bg-gradient-to-r from-red-950/90 via-rose-950/60 to-slate-950/40 border-red-500/50'
  },
  settings: {
    iconBg: 'bg-slate-400/20 text-slate-200 border-slate-400/35 group-hover:bg-slate-400/30 group-hover:text-white group-hover:border-slate-300/60',
    activeGlow: 'from-slate-500 via-zinc-600 to-slate-700 shadow-slate-500/50',
    accentBorder: 'border-slate-300',
    activeBg: 'bg-gradient-to-r from-slate-900/90 via-zinc-900/60 to-slate-950/40 border-slate-400/50'
  },
  reservations: {
    iconBg: 'bg-purple-500/20 text-purple-300 border-purple-500/35 group-hover:bg-purple-500/30 group-hover:text-white group-hover:border-purple-400/60',
    activeGlow: 'from-purple-500 via-violet-600 to-indigo-600 shadow-purple-500/50',
    accentBorder: 'border-purple-400',
    activeBg: 'bg-gradient-to-r from-purple-950/90 via-indigo-950/60 to-purple-950/40 border-purple-500/50'
  },
  wishlist: {
    iconBg: 'bg-rose-500/20 text-rose-300 border-rose-500/35 group-hover:bg-rose-500/30 group-hover:text-white group-hover:border-rose-400/60',
    activeGlow: 'from-rose-500 via-pink-600 to-red-600 shadow-rose-500/50',
    accentBorder: 'border-rose-400',
    activeBg: 'bg-gradient-to-r from-rose-950/90 via-pink-950/60 to-slate-950/40 border-rose-500/50'
  },
  reading_history: {
    iconBg: 'bg-teal-500/20 text-teal-300 border-teal-500/35 group-hover:bg-teal-500/30 group-hover:text-white group-hover:border-teal-400/60',
    activeGlow: 'from-teal-500 via-emerald-600 to-cyan-600 shadow-teal-500/50',
    accentBorder: 'border-teal-400',
    activeBg: 'bg-gradient-to-r from-teal-950/90 via-emerald-950/60 to-slate-950/40 border-teal-500/50'
  },
  fines: {
    iconBg: 'bg-amber-500/20 text-amber-300 border-amber-500/35 group-hover:bg-amber-500/30 group-hover:text-white group-hover:border-amber-400/60',
    activeGlow: 'from-amber-500 via-yellow-600 to-orange-600 shadow-amber-500/50',
    accentBorder: 'border-amber-400',
    activeBg: 'bg-gradient-to-r from-amber-950/90 via-yellow-950/60 to-slate-950/40 border-amber-500/50'
  },
  digital_pass: {
    iconBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35 group-hover:bg-cyan-500/30 group-hover:text-white group-hover:border-cyan-400/60',
    activeGlow: 'from-cyan-500 via-blue-600 to-sky-600 shadow-cyan-500/50',
    accentBorder: 'border-cyan-400',
    activeBg: 'bg-gradient-to-r from-cyan-950/90 via-blue-950/60 to-slate-950/40 border-cyan-500/50'
  },
  profile: {
    iconBg: 'bg-violet-500/20 text-violet-300 border-violet-500/35 group-hover:bg-violet-500/30 group-hover:text-white group-hover:border-violet-400/60',
    activeGlow: 'from-violet-500 via-purple-600 to-indigo-600 shadow-violet-500/50',
    accentBorder: 'border-violet-400',
    activeBg: 'bg-gradient-to-r from-violet-950/90 via-purple-950/60 to-slate-950/40 border-violet-500/50'
  }
};

  const renderNavContent = (isMobile = false) => (
    <>
      {/* Brand Header */}
      <div className="flex items-center gap-2.5 px-1 py-1.5 mb-2 border-b border-[#1f2d4d]/80 pb-3 shrink-0">
        <BrandLogo size="md" className="shrink-0 rounded-xl" priority />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-black tracking-tight text-white flex items-center gap-2 leading-snug">
            {normRole === 'librarian' ? 'LIBRARIAN' : normRole === 'assistant_librarian' ? 'ASSISTANT' : normRole === 'member' ? 'MEMBER PORTAL' : 'LIBRARICORE'}
          </div>
          <div className="text-[11px] font-semibold text-slate-400 truncate" title={activeTenant?.name || 'Dhaka University Library'}>
            {activeTenant?.name || 'Dhaka University Library'}
          </div>
        </div>
      </div>

      {/* Active Workspace Banner */}
      <div className="p-3 mb-2.5 bg-gradient-to-br from-[#101935] to-[#0a1024] border border-[#23355d] hover:border-purple-500/40 transition-all rounded-2xl flex flex-col gap-2.5 shadow-lg shadow-black/20 overflow-hidden shrink-0">
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 shadow-sm shadow-emerald-500/50"></span>
            </span>
            <span className="text-xs font-black text-white tracking-tight truncate flex items-center gap-1" title={activeBranch?.name || 'All Branches Context'}>
              <span>🏢</span> {activeBranch?.name || 'All Branches Context'}
            </span>
          </div>
          <span className="text-[9px] font-mono font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 shadow-xs shrink-0 whitespace-nowrap">
            Active
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 border-t border-[#1f2d4d]/80 pt-2 min-w-0">
          <span className="truncate pr-1 flex items-center gap-1">
            <span className="text-slate-400 font-medium">Role:</span>
            <strong className="text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-indigo-300 capitalize font-extrabold">{normRole.replace(/_/g, ' ')}</strong>
          </span>
          <span className="font-mono text-[9px] font-black text-purple-200 bg-gradient-to-r from-purple-600/30 to-indigo-600/30 px-2 py-0.5 rounded-full border border-purple-400/30 uppercase shadow-xs shrink-0 whitespace-nowrap">
            {activeTenantTier || 'basic'}
          </span>
        </div>
      </div>

      {/* Navigation Sections */}
      <div 
        ref={isMobile ? mobileNavScrollRef : desktopNavScrollRef} 
        className="flex-1 overflow-y-auto pr-1 space-y-3.5 custom-scrollbar"
      >
        {sections.map((sec) => {
          const visibleItems = sec.items.filter((item) => {
            if (item.id === 'dashboard') return normRole !== 'guest';
            if (normRole === 'super_admin') return true;
            return hasRolePermission(normRole, item.permission);
          });

          if (visibleItems.length === 0) return null;

          return (
            <div key={sec.title} className="space-y-1">
              <div className="flex items-center gap-2 px-3 pt-3.5 pb-1 text-[10px] font-black uppercase tracking-wider text-purple-300/80">
                <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-purple-400 to-indigo-400 shadow-xs shadow-purple-400/50 shrink-0" />
                <span className="truncate">{sec.title}</span>
                <span className="flex-1 h-[1px] bg-gradient-to-r from-purple-500/20 to-transparent ml-1" />
              </div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const access = checkTabAccess(normRole, activeTenantTier, item.permission, item.feature);
                const isLocked = !access.allowed && access.reason === 'FEATURE_NOT_AVAILABLE';
                const isActive = activeTab === item.id || (item.id === 'guest_management' && typeof activeTab === 'string' && (activeTab.startsWith('guest_') || activeTab === 'guests' || activeTab === 'guest-management'));

                const theme = ITEM_THEMES[item.id] || {
                  iconBg: 'bg-purple-500/20 text-purple-300 border-purple-500/35 group-hover:bg-purple-500/30 group-hover:text-white',
                  activeGlow: 'from-purple-500 via-indigo-600 to-purple-700 shadow-purple-500/50',
                  accentBorder: 'border-purple-400',
                  activeBg: 'bg-gradient-to-r from-purple-950/90 via-indigo-950/60 to-purple-950/40 border-purple-500/50'
                };

                return (
                  <button
                    key={item.id}
                    data-nav-id={item.id}
                    data-active-nav={isActive ? 'true' : 'false'}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (onCloseMobileNav) onCloseMobileNav();
                    }}
                    className={`w-full relative flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-[13px] transition-all duration-200 group cursor-pointer ${
                      isActive
                        ? `${theme.activeBg} text-white font-black border-l-[3.5px] ${theme.accentBorder} shadow-lg shadow-black/25 backdrop-blur-md`
                        : 'bg-transparent text-slate-200 hover:bg-white/[0.08] hover:text-white font-bold border border-transparent hover:border-white/10 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 border ${
                        isActive
                          ? `bg-gradient-to-br ${theme.activeGlow} text-white shadow-md ring-1 ring-white/30 border-white/25 scale-105`
                          : `${theme.iconBg} shadow-xs group-hover:scale-105 group-hover:shadow-md`
                      }`}>
                        <Icon size={16} className={isActive ? 'text-white drop-shadow-xs' : ''} />
                      </div>
                      <span className={`truncate tracking-tight transition-colors ${
                        isActive 
                          ? 'font-black text-white text-[13px] drop-shadow-xs' 
                          : 'font-semibold text-slate-200 group-hover:text-white group-hover:font-bold'
                      }`}>
                        {item.label}
                      </span>
                    </div>

                    {isLocked ? (
                      <span className="flex items-center gap-1 text-[9px] font-bold text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded-md border border-amber-500/30 shrink-0">
                        <Lock size={10} /> {access.requiredPlan}
                      </span>
                    ) : isActive ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse shadow-sm shadow-purple-400" />
                        <ChevronRight size={15} className="text-purple-300 shrink-0 font-black" />
                      </div>
                    ) : (
                      <ChevronRight size={14} className="text-slate-500 opacity-0 group-hover:opacity-100 group-hover:text-slate-300 shrink-0 transition-all group-hover:translate-x-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Footer System Info */}
      <div className="mt-auto pt-2.5 border-t border-[#1f2d4d] space-y-1 px-1 shrink-0">
        <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-mono">
          <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-300 tracking-wider">LIBRARICORE</span>
          <span className="bg-purple-950/60 border border-purple-500/30 px-2 py-0.5 rounded-full text-purple-300 font-bold shadow-xs">v2.5.0</span>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-gradient-to-b from-[#0c1229] via-[#090e21] to-[#070b19] border-r border-[#1e2d4e] shadow-2xl flex-col h-full px-3 py-3.5 space-y-2 overflow-hidden text-white">
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-[280px] max-w-[80vw] bg-gradient-to-b from-[#0c1229] via-[#090e21] to-[#070b19] border-r border-[#1e2d4e] flex flex-col h-full p-3.5 shadow-2xl text-white">
            <div className="flex justify-between items-center pb-2.5 mb-2 border-b border-[#1f2d4d] shrink-0">
              <span className="font-extrabold text-sm text-white">Workspace Menu</span>
              <button 
                className="text-xs p-1.5 rounded-lg border border-[#1f2d4d] bg-[#101935] text-slate-300 hover:bg-[#172346] hover:text-white cursor-pointer transition-all"
                onClick={onCloseMobileNav}
              >
                <X size={16} />
              </button>
            </div>
            {renderNavContent(true)}
          </div>
          <div className="flex-1" onClick={onCloseMobileNav} />
        </div>
      )}
    </>
  );
}
