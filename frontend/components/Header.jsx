'use client';
import React, { useState, useEffect } from 'react';
import {
  Building2,
  UserCheck,
  Bell,
  Sparkles,
  Search,
  Sun,
  Moon,
  LogOut,
  Layers,
  Menu,
  Command,
  X,
  BookOpen,
  Users,
  ShieldCheck,
  GitBranch
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { logout } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import IconButton from './IconButton';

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
  const [darkMode, setDarkMode] = useState(false);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));

    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdPaletteOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setCmdPaletteOpen(false);
        setShowNotifications(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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

  const getTierBadge = (tier) => {
    switch (tier) {
      case 'premium':
        return (
          <span className="badge badge-premium">
            <Sparkles size={12} className="animate-pulse text-purple-400" /> Premium Tier
          </span>
        );
      case 'standard':
        return (
          <span className="badge badge-standard">
            <Building2 size={12} /> Standard Tier
          </span>
        );
      default:
        return <span className="badge badge-basic">Basic Plan</span>;
    }
  };

  const getRoleLabel = (role) => {
    const labels = {
      super_admin: 'Platform Super Admin',
      tenant_admin: 'Tenant Administrator',
      librarian: 'Head Librarian',
      assistant_librarian: 'Assistant Librarian',
      member: 'Library Member',
      guest: 'Public Guest'
    };
    return labels[role] || role;
  };

  return (
    <>
      <header className="h-[72px] border-b border-slate-200/90 dark:border-[#26304a] bg-[var(--bg-header)] backdrop-blur-xl flex items-center justify-between px-3 sm:px-6 sticky top-0 z-40 transition-colors duration-200 gap-2 sm:gap-4">
        {/* Left: Mobile Menu, Branding & Search Input */}
        <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0 max-w-[500px]">
          <IconButton
            icon={Menu}
            onClick={onToggleMobileNav}
            label="Open mobile menu"
            className="lg:hidden shrink-0"
          />

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0">
              <Layers size={18} className="sm:w-5 sm:h-5" />
            </div>
            <div className="hidden xl:block shrink-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2 leading-snug">
                LIBRARIAN
              </div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {activeTenant?.name || 'Dhaka University Library'}
              </div>
            </div>
          </div>

          {/* Reference Search Input */}
          <div className="relative flex-1 min-w-0 max-w-[130px] xs:max-w-[170px] sm:max-w-[240px] md:max-w-[320px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              className="input-field pl-9 pr-10 md:pr-14 py-2 text-xs rounded-xl cursor-text bg-slate-100 dark:bg-[#0d1326] border-slate-200 dark:border-[#26304a] text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 w-full"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClick={() => setCmdPaletteOpen(true)}
            />
            <div
              onClick={() => setCmdPaletteOpen(true)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 bg-slate-200 dark:bg-[#111a30] border border-slate-300 dark:border-[#26304a] px-1.5 py-0.5 rounded-md cursor-pointer hover:bg-slate-300 dark:hover:bg-[#151f38]"
            >
              <Command size={10} /> K
            </div>
          </div>
        </div>

        {/* Right Controls matching Reference Header */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Global Branch Selector Pill */}
          <div className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl border border-purple-500/30 bg-gradient-to-r from-purple-500/10 to-indigo-500/10 dark:bg-purple-500/20 text-slate-900 dark:text-white shadow-sm shrink-0 max-w-[130px] xs:max-w-[160px] sm:max-w-[210px] md:max-w-[240px]">
            <GitBranch size={14} className="text-purple-600 dark:text-purple-400 shrink-0" />
            {isBranchLocked || ['librarian', 'assistant_librarian'].includes(activeRole) ? (
              <div className="text-xs font-black text-slate-900 dark:text-white truncate w-full flex items-center gap-1" title="Assigned Branch">
                <span className="truncate">🏢 {branches.find(b => b.id === activeBranchId)?.name || 'Assigned Branch'}</span>
              </div>
            ) : (
              <select
                value={activeBranchId || 'all'}
                onChange={(e) => setActiveBranchId(e.target.value === 'all' ? '' : e.target.value)}
                className="bg-transparent text-xs font-black text-slate-900 dark:text-white border-none focus:outline-none cursor-pointer pr-1 truncate w-full"
                aria-label="Global Branch Workspace Selector"
              >
                <option value="all" className="bg-slate-900 text-white font-semibold">🏢 All Branches Context</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id} className="bg-slate-900 text-white font-semibold">
                    🏢 {b.name} {b.code ? `(${b.code})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* User Profile Avatar Pill matching reference squircle style */}
          <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-purple-500/20 bg-purple-500/10 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 shadow-sm">
            <span className="w-6 h-6 rounded-lg bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white font-black text-[10px] flex items-center justify-center shadow-sm">
              SA
            </span>
            <span className="text-xs font-extrabold text-slate-900 dark:text-white">{getRoleLabel(activeRole)}</span>
          </div>

          {/* Theme Toggle Button matching reference squircle style */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="w-8.5 h-8.5 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 hover:border-purple-500/30 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-sm"
          >
            {darkMode ? <Sun size={16} className="text-purple-600 dark:text-cyan-400" /> : <Moon size={16} className="text-purple-600 dark:text-purple-400" />}
          </button>

          {/* Notifications Button matching reference squircle style */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              aria-label="Notifications"
              className="w-8.5 h-8.5 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 hover:border-purple-500/30 transition-all cursor-pointer flex items-center justify-center relative shrink-0 shadow-sm"
            >
              <Bell size={16} className="text-purple-600 dark:text-purple-400" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold bg-purple-600 text-white ring-2 ring-white dark:ring-[#070b12] shadow-xs">
                  {notifications.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="glass-card absolute top-[125%] right-0 w-[300px] sm:w-[340px] p-4 z-50 shadow-2xl border border-purple-500/20 dark:border-white/10 animate-in fade-in duration-150">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Bell size={16} className="text-purple-600 dark:text-purple-400" />
                    <span className="font-bold text-xs text-slate-900 dark:text-white">Notifications Center</span>
                  </div>
                  <span className="badge badge-basic text-[10px] font-mono">{notifications.length} Unread</span>
                </div>
                <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      🎉 You&apos;re all caught up! No unread notifications.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id || Math.random()}
                        className="p-3 rounded-xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-xs transition hover:border-purple-500/30"
                      >
                        <div className="flex justify-between items-center text-purple-600 dark:text-cyan-400 font-semibold mb-1">
                          <span>{n.title || n.user || 'System Alert'}</span>
                          <span className="text-[10px] text-slate-400 font-normal">{n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}</span>
                        </div>
                        <div className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                          {n.message || n.type}
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="pt-3 mt-3 border-t border-slate-200 dark:border-white/10 flex justify-between items-center text-xs">
                  <button
                    onClick={async () => {
                      try { await api.patch('/notifications/read-all'); if (refetchNotifications) refetchNotifications(); } catch (e) {}
                    }}
                    className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    Mark All as Read
                  </button>
                  <button
                    onClick={() => { setShowNotifications(false); if (onNavigate) onNavigate('notifications'); }}
                    className="text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900"
                  >
                    View All →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Logout Button matching reference squircle style */}
          <button
            onClick={handleLogout}
            aria-label="Logout"
            title="Sign out of workspace"
            className="w-8.5 h-8.5 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 hover:border-purple-500/30 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-sm"
          >
            <LogOut size={16} className="text-purple-600 dark:text-purple-400" />
          </button>
        </div>
      </header>

      {/* Command Palette Modal */}
      {cmdPaletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150">
          <div className="glass-card max-w-xl w-full max-h-[85vh] flex flex-col rounded-2xl border border-indigo-500/30 p-4 shadow-2xl space-y-4 overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10 shrink-0">
              <div className="flex items-center gap-2 text-indigo-500 font-bold text-xs">
                <Command size={16} /> Global Command Palette
              </div>
              <button
                onClick={() => setCmdPaletteOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X size={16} />
              </button>
            </div>

            <div className="relative shrink-0">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                className="input-field pl-9 py-2.5 rounded-xl text-xs w-full"
                placeholder="Search catalog books, members, barcode tags, or settings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-1 text-xs overflow-y-auto custom-scrollbar flex-1 min-h-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2">Quick Navigation</div>
              <button
                onClick={() => { setCmdPaletteOpen(false); router.push('/public-library'); }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 font-semibold flex items-center gap-2 text-slate-700 dark:text-slate-200"
              >
                <BookOpen size={14} className="text-indigo-400" /> Browse Public Library Discovery Catalog
              </button>
              <button
                onClick={() => { setCmdPaletteOpen(false); router.push('/dashboard'); }}
                className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 font-semibold flex items-center gap-2 text-slate-700 dark:text-slate-200"
              >
                <Layers size={14} className="text-cyan-400" /> Operational Library Workspace Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}