import React from 'react';
import { 
  ShieldCheck, 
  Sun, 
  Moon, 
  LogOut, 
  Activity, 
  Sparkles,
  Server
} from 'lucide-react';
import Badge from '../ui/Badge';

export default function AdminHeader({
  user,
  onLogout,
  darkMode,
  toggleTheme,
  healthStatus,
}) {
  const isHealthy = healthStatus?.status === 'healthy' || healthStatus?.status === 'ok' || healthStatus?.database?.status === 'connected';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/20">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white tracking-tight">LIBRARICORE</h1>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest rounded bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/40 text-indigo-300">
                Super Admin
              </span>
            </div>
            <p className="text-xs text-slate-400">Multi-Tenant Platform Control Plane</p>
          </div>
        </div>

        <div className="hidden md:flex items-center ml-4 pl-4 border-l border-slate-800">
          <Badge variant={isHealthy ? 'emerald' : 'amber'} size="sm">
            <span className={`w-2 h-2 rounded-full ${isHealthy ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            {isHealthy ? 'Platform Live' : 'System Degraded'}
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleTheme}
          className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800/80 transition-colors border border-transparent hover:border-slate-700"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        <div className="hidden sm:flex items-center gap-3 pl-3 border-l border-slate-800">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white text-xs border border-indigo-400/30">
            {user?.name?.charAt(0) || 'S'}
          </div>
          <div className="text-left">
            <p className="text-xs font-semibold text-white leading-none">{user?.name || 'Super Admin'}</p>
            <p className="text-[11px] text-slate-400 mt-1 leading-none">{user?.email || 'admin@libraricore.com'}</p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl border border-rose-500/20 transition-all ml-2"
          title="Sign out of Super Admin"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
