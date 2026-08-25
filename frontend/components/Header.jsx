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
  ShieldCheck
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { logout } from '../lib/api';

export default function Header({
  activeTenant,
  activeRole,
  searchTerm,
  setSearchTerm,
  notifications = [],
  onToggleMobileNav
}) {
  const router = useRouter();
  const [showNotifications, setShowNotifications] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));

    // Keyboard shortcut handler for Cmd+K / Ctrl+K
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
      <header className="h-[76px] border-b border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-[#070b12]/95 backdrop-blur-xl flex items-center justify-between px-4 sm:px-6 sticky top-0 z-40 transition-colors duration-200">
        {/* Brand & Search Container (Left Side starts directly with Logo) */}
        <div className="flex items-center gap-3 sm:gap-5 flex-1 max-w-[640px] min-w-0">
          <div className="flex items-center gap-3 shrink-0">
            {/* Main Application Logo (Medium Size) */}
            <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0 transition-transform duration-200 hover:scale-105">
              <Layers size={18} />
            </div>
            <div className="hidden sm:block shrink-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white leading-snug">
                AI Library OS
              </div>
              <div className="text-[11px] font-semibold text-indigo-600 dark:text-cyan-400">
                Enterprise SaaS
              </div>
            </div>
          </div>

          {/* Global Command Palette Quick Search Input */}
          <div className="relative w-full min-w-0">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              className="input-field pl-10 pr-14 py-2.5 text-xs rounded-xl cursor-text"
              placeholder="Quick Search (ISBN, title, barcode...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClick={() => setCmdPaletteOpen(true)}
            />
            <div
              onClick={() => setCmdPaletteOpen(true)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden sm:flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-1.5 py-0.5 rounded-md cursor-pointer hover:bg-slate-200 dark:hover:bg-white/10"
            >
              <Command size={10} /> K
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Tenant Identity Pill */}
          <div className="hidden lg:flex items-center gap-3 px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03]">
            <span className="text-lg">{activeTenant?.logo || '🏛️'}</span>
            <div className="text-left leading-tight">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {activeTenant?.name || 'Your Library'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1 mt-0.5">
                <span>subdomain:</span>
                <code className="text-indigo-600 dark:text-cyan-400 font-bold bg-indigo-500/10 dark:bg-cyan-500/10 px-1.5 py-0.5 rounded text-[10px]">
                  {activeTenant?.subdomain || 'demo'}
                </code>
              </div>
            </div>
            <div className="ml-1">{getTierBadge(activeTenant?.tier)}</div>
          </div>

          {/* Role Badge */}
          <div className="hidden md:flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-slate-800 dark:text-emerald-300">
            <UserCheck size={14} className="text-emerald-500 dark:text-emerald-400 shrink-0" />
            <span className="text-[11px] font-bold">{getRoleLabel(activeRole)}</span>
          </div>

          {/* Sleek Dark Mode Toggle Button */}
          <button
            onClick={toggleTheme}
            aria-label="Toggle dark and light mode"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="w-9 h-9 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 shrink-0 transition-all duration-200 hover:bg-slate-200 dark:hover:bg-white/10 hover:scale-105 active:scale-95"
          >
            {darkMode ? <Sun size={19} className="text-amber-400" /> : <Moon size={19} className="text-indigo-600" />}
          </button>

          {/* Notifications Button & Dropdown */}
          <div className="relative">
            <button
              className="w-9 h-9 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 relative shrink-0 transition-all duration-200 hover:bg-slate-200 dark:hover:bg-white/10 hover:scale-105 active:scale-95"
              onClick={() => setShowNotifications(!showNotifications)}
              aria-label="Notifications"
            >
              <Bell size={19} />
              {notifications.length > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#070b12] animate-pulse" />
              )}
            </button>

            {showNotifications && (
              <div className="glass-card absolute top-[125%] right-0 w-[300px] sm:w-[340px] p-4 z-50 shadow-2xl border border-slate-200 dark:border-white/10 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Bell size={16} className="text-indigo-500" />
                    <span className="font-bold text-xs text-slate-900 dark:text-white">Notifications Log</span>
                  </div>
                  <span className="badge badge-basic text-[10px] font-mono">{notifications.length} Unread</span>
                </div>
                <div className="flex flex-col gap-2 max-h-[280px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      No unread system notifications
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id || Math.random()}
                        className="p-3 rounded-xl bg-slate-50/90 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/5 text-xs transition hover:border-indigo-500/30"
                      >
                        <div className="flex justify-between items-center text-indigo-600 dark:text-cyan-400 font-semibold mb-1">
                          <span>{n.user || 'System Dispatch'}</span>
                          <span className="text-[10px] text-slate-400 font-normal">{n.sentAt || 'Just now'}</span>
                        </div>
                        <div className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                          {n.type} via <code className="uppercase font-mono text-[10px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 px-1 py-0.5 rounded">{n.channel}</code>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            aria-label="Logout"
            title="Sign out of workspace"
            className="w-9 h-9 sm:w-9.5 sm:h-9.5 flex items-center justify-center rounded-xl bg-rose-500/10 dark:bg-rose-500/20 border border-rose-500/30 text-rose-600 dark:text-rose-400 shrink-0 transition-all duration-200 hover:bg-rose-500/20 hover:scale-105 active:scale-95"
          >
            <LogOut size={19} />
          </button>
        </div>
      </header>

      {/* Command Palette Modal */}
      {cmdPaletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="glass-card max-w-xl w-full rounded-2xl border border-indigo-500/30 p-4 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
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

            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                className="input-field pl-9 py-2.5 rounded-xl text-xs"
                placeholder="Search catalog books, members, barcode tags, or settings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="space-y-1 text-xs">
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