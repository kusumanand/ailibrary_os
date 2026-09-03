import React from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Activity,
  ShieldCheck,
  ChevronRight,
  ExternalLink
} from 'lucide-react';

const ICON_MAP = {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Activity,
  ShieldCheck,
};

export default function AdminSidebar({
  tabs,
  activeTab,
  onSelectTab,
  metrics,
}) {
  return (
    <aside className="w-64 shrink-0 bg-slate-950/80 border-r border-slate-800/80 p-4 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-73px)]">
      <div className="space-y-6">
        <div className="px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Control Navigation
          </p>
        </div>

        <nav className="space-y-1">
          {tabs.map((tab) => {
            const Icon = ICON_MAP[tab.icon] || LayoutDashboard;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </div>
                {isActive && <ChevronRight className="w-4 h-4 text-indigo-200" />}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 rounded-2xl bg-gradient-to-b from-slate-900/80 to-slate-950 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">Libraries App</span>
          <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">Port 3000</span>
        </div>
        <p className="text-xs text-slate-500">
          Switch to main tenant dashboard or member portal.
        </p>
        <a
          href="http://localhost:3000"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-xl border border-indigo-500/30 transition-all"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Tenant App
        </a>
      </div>
    </aside>
  );
}
