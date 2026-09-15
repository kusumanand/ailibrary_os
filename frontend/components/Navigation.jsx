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
  X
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
        title: 'My Account',
        items: [
          { id: 'dashboard', label: 'My Member Dashboard', icon: LayoutDashboard, permission: 'MY_PROFILE', feature: 'CIRCULATION' },
        ]
      },
      {
        title: 'Explore & Borrow',
        items: [
          { id: 'books', label: 'Discover Books & Catalog', icon: Search, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'digital_library', label: 'DRM Digital Reader', icon: FileText, permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
        ]
      },
      {
        title: 'My Activity',
        items: [
          { id: 'circulation', label: 'My Loans & Renewals', icon: RefreshCw, permission: 'MY_BORROWED_BOOKS', feature: 'CIRCULATION' },
          { id: 'members', label: 'My Profile & Digital Pass', icon: QrCode, permission: 'MY_PROFILE', feature: 'MEMBER_MANAGEMENT' },
          { id: 'notifications', label: 'Notifications', icon: Send, permission: 'MY_PROFILE', feature: 'BASIC_REPORTS' }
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
      <div className="p-3 mb-3 bg-[#0d152a] border border-[#1f2d4d] rounded-2xl flex flex-col gap-2 shadow-xs overflow-hidden shrink-0">
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span className="text-[11px] font-extrabold text-white tracking-tight truncate" title={activeBranch?.name || 'All Branches Context'}>
              🏢 {activeBranch?.name || 'All Branches Context'}
            </span>
          </div>
          <span className="text-[9px] font-mono font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/25 shrink-0 whitespace-nowrap">
            Active
          </span>
        </div>

        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 border-t border-[#1f2d4d]/70 pt-2 mt-0.5 min-w-0">
          <span className="truncate pr-1">Role: <strong className="text-purple-400 capitalize">{normRole.replace(/_/g, ' ')}</strong></span>
          <span className="font-mono text-[9px] font-extrabold text-purple-300 bg-purple-500/15 px-1.5 py-0.5 rounded border border-purple-500/25 uppercase shrink-0 whitespace-nowrap">
            {activeTenantTier || 'basic'}
          </span>
        </div>
      </div>

      {/* Navigation Sections */}
      <div 
        ref={isMobile ? mobileNavScrollRef : desktopNavScrollRef} 
        className="flex-1 overflow-y-auto pr-1 space-y-4 custom-scrollbar"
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
              <div className="text-[11px] font-black uppercase tracking-wide text-slate-400 px-3.5 pt-3 pb-1.5">
                {sec.title}
              </div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const access = checkTabAccess(normRole, activeTenantTier, item.permission, item.feature);
                const isLocked = !access.allowed && access.reason === 'FEATURE_NOT_AVAILABLE';
                const isActive = activeTab === item.id || (item.id === 'guest_management' && typeof activeTab === 'string' && (activeTab.startsWith('guest_') || activeTab === 'guests' || activeTab === 'guest-management'));

                return (
                  <button
                    key={item.id}
                    data-nav-id={item.id}
                    data-active-nav={isActive ? 'true' : 'false'}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (onCloseMobileNav) onCloseMobileNav();
                    }}
                    className={`w-full relative flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs sm:text-[13px] transition-all duration-200 group cursor-pointer ${
                      isActive
                        ? 'bg-purple-950/70 text-white font-extrabold border-l-[3.5px] border-purple-500 shadow-md'
                        : 'bg-transparent text-slate-300 hover:bg-white/[0.06] hover:text-white font-bold'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                        isActive
                          ? 'bg-gradient-to-br from-purple-600 to-violet-600 text-white shadow-md shadow-purple-500/30'
                          : 'bg-purple-950/40 border border-purple-800/40 text-purple-300 group-hover:bg-purple-900/50 group-hover:text-white'
                      }`}>
                        <Icon size={15} />
                      </div>
                      <span className={`truncate tracking-tight ${isActive ? 'font-black text-white' : 'font-bold text-slate-300 group-hover:text-white'}`}>
                        {item.label}
                      </span>
                    </div>

                    {isLocked ? (
                      <span className="flex items-center gap-1 text-[9px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-md border border-amber-500/20 shrink-0">
                        <Lock size={10} /> {access.requiredPlan}
                      </span>
                    ) : isActive ? (
                      <ChevronRight size={16} className="text-purple-400 shrink-0 font-extrabold" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Footer System Info */}
      <div className="mt-auto pt-3 border-t border-[#1f2d4d] space-y-1 px-1 shrink-0">
        <div className="flex items-center justify-between px-3.5 py-1 text-[10px] text-slate-400 font-mono">
          <span className="font-bold text-slate-300">LIBRARICORE</span>
          <span className="bg-[#101935] border border-[#1f2d4d] px-2 py-0.5 rounded-full text-purple-300 font-bold">v2.5.0</span>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar Matching Reference */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-[#090d1f] border-r border-[#1f2d4d]/90 flex-col h-full px-3.5 py-4 space-y-2 overflow-hidden text-white">
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-[280px] max-w-[80vw] bg-[#090d1f] border-r border-[#1f2d4d] flex flex-col h-full p-4 shadow-2xl text-white">
            <div className="flex justify-between items-center pb-3 mb-2 border-b border-[#1f2d4d] shrink-0">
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
