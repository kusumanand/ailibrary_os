'use client';
import React, { useRef, useEffect } from 'react';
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
  const navContainerRef = useRef(null);

  useEffect(() => {
    if (!navContainerRef.current) return;
    const activeBtn = navContainerRef.current.querySelector('[data-active-nav="true"]');
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest'
      });
    }
  }, [activeTab]);

  return (
    <aside className="w-64 shrink-0 bg-[#090d1f] border-r border-[#1f2d4d] p-4 flex flex-col justify-between hidden md:flex min-h-[calc(100vh-73px)] text-white">
      <div className="space-y-6">
        <div className="px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Control Navigation
          </p>
        </div>

        <nav ref={navContainerRef} className="space-y-1 overflow-y-auto max-h-[calc(100vh-280px)] custom-scrollbar">
          {tabs.map((tab) => {
            const Icon = ICON_MAP[tab.icon] || LayoutDashboard;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                data-nav-id={tab.id}
                data-active-nav={isActive ? 'true' : 'false'}
                onClick={() => onSelectTab(tab.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/30 font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-purple-400 group-hover:text-purple-300'}`} />
                  <span>{tab.label}</span>
                </div>
                {isActive && <ChevronRight className="w-4 h-4 text-purple-200" />}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 rounded-2xl bg-[#0d152a] border border-[#1f2d4d] space-y-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-300">Libraries App</span>
          <span className="text-[10px] font-mono font-bold bg-[#101935] text-purple-300 px-1.5 py-0.5 rounded border border-[#1f2d4d]">Port 3000</span>
        </div>
        <p className="text-xs text-slate-400">
          Switch to main tenant dashboard or member portal.
        </p>
        <a
          href="http://localhost:3000"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-2 text-xs font-semibold text-purple-300 hover:text-white bg-purple-500/15 hover:bg-purple-500/25 rounded-xl border border-purple-500/30 transition-all"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open Tenant App
        </a>
      </div>
    </aside>
  );
}
