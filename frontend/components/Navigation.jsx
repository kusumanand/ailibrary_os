'use client';
import React from 'react';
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
  X
} from 'lucide-react';
import { checkTabAccess, hasRolePermission } from '../lib/rbac-config';

export default function Navigation({ 
  activeTab, 
  setActiveTab, 
  activeTenantTier, 
  activeRole,
  mobileNavOpen,
  onCloseMobileNav
}) {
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
        ]
      }
    ];
  } else if (normRole === 'assistant_librarian') {
    sections = [
      {
        title: 'Desk Main',
        items: [
          { id: 'dashboard', label: 'Circulation Desk Console', icon: LayoutDashboard, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
        ]
      },
      {
        title: 'Core Desk Operations',
        items: [
          { id: 'books', label: 'Book Catalog & Barcodes', icon: BookOpen, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'circulation', label: 'Issue & Return Kiosk', icon: RefreshCw, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
          { id: 'members', label: 'Member Directory', icon: Users, permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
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
        title: 'Core Operations',
        items: [
          { id: 'books', label: 'Book Catalog & Barcodes', icon: BookOpen, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'circulation', label: 'Issue & Return Kiosk', icon: RefreshCw, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
          { id: 'members', label: 'Member Directory', icon: Users, permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
        ]
      },
      {
        title: 'Digital & Reports',
        items: [
          { id: 'digital_library', label: 'DRM Digital Library', icon: FileText, permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
          { id: 'analytics', label: 'Circulation Reports', icon: BarChart3, permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' },
          { id: 'notifications', label: 'Notification Dispatch', icon: Send, permission: 'REPORT_VIEW', feature: 'EMAIL_NOTIFICATIONS' },
        ]
      }
    ];
  } else {
    sections = [
      {
        title: 'Main',
        items: [
          { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' }
        ]
      },
      {
        title: 'Core Operations',
        items: [
          { id: 'books', label: 'Book Catalog & Barcodes', icon: BookOpen, permission: 'BOOK_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'circulation', label: 'Issue & Return Kiosk', icon: RefreshCw, permission: 'CIRCULATION_VIEW', feature: 'CIRCULATION' },
          { id: 'members', label: 'Member Directory', icon: Users, permission: 'MEMBER_VIEW', feature: 'MEMBER_MANAGEMENT' },
          { id: 'staff', label: 'Staff & Team Access', icon: UserCog, permission: 'STAFF_VIEW', feature: 'CORE_BOOK_MANAGEMENT' },
          { id: 'branches', label: 'Multi-Branch Network', icon: GitBranch, permission: 'BRANCH_VIEW', feature: 'MULTI_BRANCH' }
        ]
      },
      {
        title: 'Digital & Intelligence',
        items: [
          { id: 'digital_library', label: 'DRM Digital Library', icon: FileText, permission: 'DIGITAL_LIBRARY_VIEW', feature: 'DIGITAL_LIBRARY' },
          { id: 'ai_engine', label: 'AI Analytics Engine', icon: Sparkles, permission: 'AI_INSIGHTS_VIEW', feature: 'AI_ENGINE' },
          { id: 'analytics', label: 'Reports & Analytics', icon: BarChart3, permission: 'REPORT_VIEW', feature: 'BASIC_REPORTS' },
          { id: 'erp', label: 'ERP & Procurement', icon: ShoppingBag, permission: 'VENDOR_VIEW', feature: 'ERP' },
          { id: 'notifications', label: 'Notification Center', icon: Send, permission: 'REPORT_VIEW', feature: 'EMAIL_NOTIFICATIONS' }
        ]
      },
      {
        title: 'System & Security',
        items: [
          { id: 'subscriptions', label: 'Plans & Subscriptions', icon: CreditCard, permission: 'SUBSCRIPTION_VIEW', feature: 'SINGLE_BRANCH' },
          { id: 'security', label: 'Security & Audit Logs', icon: ShieldAlert, permission: 'AUDIT_LOG_VIEW', feature: 'SINGLE_BRANCH' },
          { id: 'settings', label: 'System Settings', icon: Settings, permission: 'TENANT_SETTINGS_VIEW', feature: 'SINGLE_BRANCH' }
        ]
      }
    ];
  }

  const renderNavContent = () => (
    <>
      {/* Active Workspace Banner */}
      <div className="px-3.5 py-3 mb-4 bg-gradient-to-r from-indigo-500/10 via-indigo-500/5 to-cyan-500/10 border border-indigo-500/20 dark:border-white/10 rounded-xl flex items-center justify-between transition-all duration-200 hover:border-indigo-500/40">
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <div className="leading-snug">
            <div className="text-xs font-extrabold text-slate-900 dark:text-white">Workspace Active</div>
            <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400 capitalize mt-0.5">
              Role: <span className="font-bold text-indigo-600 dark:text-cyan-400">{normRole.replace('_', ' ')}</span>
            </div>
          </div>
        </div>
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-500/20 shrink-0">
          {activeTenantTier || 'basic'}
        </span>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-5">
        {sections.map((sec) => {
          const visibleItems = sec.items.filter((item) => {
            if (item.id === 'dashboard') return normRole !== 'guest';
            if (normRole === 'super_admin') return true;
            return hasRolePermission(normRole, item.permission);
          });

          if (visibleItems.length === 0) return null;

          return (
            <div key={sec.title} className="space-y-1">
              <div className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                {sec.title}
              </div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const access = checkTabAccess(normRole, activeTenantTier, item.permission, item.feature);
                const isLocked = !access.allowed && access.reason === 'FEATURE_NOT_AVAILABLE';
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      if (onCloseMobileNav) onCloseMobileNav();
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs transition-all duration-200 relative group ${
                      isActive
                        ? 'bg-indigo-600 text-white font-bold border-indigo-500 shadow-md shadow-indigo-600/25'
                        : 'border-transparent text-slate-700 dark:text-slate-300 font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon 
                        size={18} 
                        className={`shrink-0 transition-colors duration-200 ${
                          isActive 
                            ? 'text-white' 
                            : 'text-slate-500 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400'
                        }`} 
                      />
                      <span className="truncate tracking-tight leading-normal font-semibold">{item.label}</span>
                    </div>

                    {isLocked ? (
                      <span className="flex items-center gap-1 text-[9px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-md border border-amber-500/20 shrink-0">
                        <Lock size={10} /> {access.requiredPlan}
                      </span>
                    ) : isActive ? (
                      <ChevronRight size={14} className="text-white/80 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Footer Version Tag */}
      <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-white/10 text-center text-[10px] font-medium text-slate-400 dark:text-slate-500 flex items-center justify-between px-2">
        <span>AI Library SaaS</span>
        <span className="font-mono bg-slate-100 dark:bg-white/5 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400">v2.4.0</span>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex w-[270px] shrink-0 bg-white dark:bg-[#070b12] border-r border-slate-200/90 dark:border-white/10 flex-col h-[calc(100vh-72px)] sticky top-[72px] px-3 py-4 transition-colors duration-250">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-[280px] max-w-[80vw] bg-white dark:bg-[#070b12] border-r border-slate-200 dark:border-white/10 flex flex-col h-full p-4 shadow-2xl">
            <div className="flex justify-between items-center pb-3 mb-2 border-b border-slate-200 dark:border-white/10">
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">Workspace Menu</span>
              <button 
                className="btn btn-secondary text-xs p-1.5 rounded-lg"
                onClick={onCloseMobileNav}
              >
                <X size={16} />
              </button>
            </div>
            {renderNavContent()}
          </div>
          <div className="flex-1" onClick={onCloseMobileNav} />
        </div>
      )}
    </>
  );
}
