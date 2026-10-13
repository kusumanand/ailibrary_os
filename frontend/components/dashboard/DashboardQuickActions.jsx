'use client';
import React from 'react';
import {
  BookPlus,
  RotateCcw,
  UserPlus,
  Sparkles,
  Layers,
  QrCode,
  Clock,
  AlertTriangle,
  BookOpen,
  ShoppingBag,
  FileSpreadsheet
} from 'lucide-react';
import { hasPlanFeature } from '../../lib/rbac-config';

export default function DashboardQuickActions({ navigate, onOpenAiAssistant, activeRole = '', user = null, tier = 'basic' }) {
  const normRole = (activeRole || user?.role || 'tenant_admin').toLowerCase();
  const isAssistantLibrarian = normRole === 'assistant_librarian';
  const isLibrarian = normRole === 'librarian';

  const assistantActions = [
    {
      label: 'Issue Book',
      description: 'Check out to patron',
      icon: BookPlus,
      color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20',
      onClick: () => navigate('circulation')
    },
    {
      label: 'Return Book',
      description: 'Process loan return',
      icon: RotateCcw,
      color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20',
      onClick: () => navigate('circulation')
    },
    {
      label: 'Search Book',
      description: 'Catalog & barcodes',
      icon: BookOpen,
      color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20',
      onClick: () => navigate('books')
    },
    {
      label: 'View Members',
      description: 'Patron directory',
      icon: UserPlus,
      color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/20',
      onClick: () => navigate('members')
    },
    {
      label: 'Reservations / Holds',
      description: 'Pickup queue',
      icon: Clock,
      color: 'text-pink-600 dark:text-pink-400 bg-pink-500/10 hover:bg-pink-500/20 border-pink-500/20',
      onClick: () => navigate('circulation')
    }
  ];

  const librarianActions = [
    {
      label: 'Issue Book',
      description: 'Check out to patron',
      icon: BookPlus,
      color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20',
      onClick: () => navigate('circulation')
    },
    {
      label: 'Return Book',
      description: 'Process loan return',
      icon: RotateCcw,
      color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20',
      onClick: () => navigate('circulation')
    },
    {
      label: 'Add Book',
      description: 'New catalog title',
      icon: BookPlus,
      color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20',
      onClick: () => navigate('books')
    },
    {
      label: 'Manage Copies',
      description: 'Barcodes & shelf bays',
      icon: Layers,
      color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/20',
      onClick: () => navigate('shelves')
    },
    {
      label: 'Search Catalog',
      description: 'Find titles & authors',
      icon: BookOpen,
      color: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/20',
      onClick: () => navigate('books')
    },
    {
      label: 'Add Member',
      description: 'Register new patron',
      icon: UserPlus,
      color: 'text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 border-blue-500/20',
      onClick: () => navigate('members')
    },
    {
      label: 'Reservations / Holds',
      description: 'Queue & ready desk',
      icon: Clock,
      color: 'text-pink-600 dark:text-pink-400 bg-pink-500/10 hover:bg-pink-500/20 border-pink-500/20',
      onClick: () => navigate('circulation')
    },
    {
      label: 'View Overdues',
      description: 'Late returns & fines',
      icon: AlertTriangle,
      color: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20',
      onClick: () => navigate('circulation')
    }
  ];

  const adminActions = [
    {
      label: 'Issue / Return',
      description: 'Circulation desk',
      icon: RotateCcw,
      color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20',
      onClick: () => navigate('circulation')
    },
    {
      label: 'Add Book Title',
      description: 'Catalog inventory',
      icon: BookPlus,
      color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 border-indigo-500/20',
      onClick: () => navigate('books')
    },
    {
      label: 'Register Member',
      description: 'Onboard patron',
      icon: UserPlus,
      color: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/20',
      onClick: () => navigate('members')
    },
    {
      label: 'Visitor Desk',
      description: 'Guest pass check-in',
      icon: QrCode,
      color: 'text-teal-600 dark:text-teal-400 bg-teal-500/10 hover:bg-teal-500/20 border-teal-500/20',
      onClick: () => navigate('guest_management')
    },
    {
      label: 'AI Copilot',
      description: 'Instant analysis & queries',
      icon: Sparkles,
      color: 'text-fuchsia-600 dark:text-fuchsia-400 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 border-fuchsia-500/20',
      onClick: onOpenAiAssistant
    },
    {
      label: 'Procurement / PO',
      description: 'ERP budget & vendor',
      icon: ShoppingBag,
      color: 'text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/20',
      onClick: () => navigate('erp')
    },
    {
      label: 'Digital Library',
      description: 'E-books & DRM media',
      icon: Layers,
      color: 'text-sky-600 dark:text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 border-sky-500/20',
      onClick: () => navigate('digital_library')
    },
    {
      label: 'Export Analytics',
      description: 'Audit & telemetry reports',
      icon: FileSpreadsheet,
      color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20',
      onClick: () => navigate('analytics')
    }
  ];

  const normTier = (tier || user?.subscription_tier || user?.tier || 'basic').toLowerCase();
  const isAiAllowed = hasPlanFeature(normTier, 'AI_ENGINE');
  const isErpAllowed = hasPlanFeature(normTier, 'ERP');
  const isDigitalAllowed = hasPlanFeature(normTier, 'DIGITAL_LIBRARY');

  const filteredAdminActions = adminActions.filter(act => {
    if (act.label === 'AI Copilot' && !isAiAllowed) return false;
    if (act.label === 'Procurement / PO' && !isErpAllowed) return false;
    if (act.label === 'Digital Library' && !isDigitalAllowed) return false;
    return true;
  });

  const actions = isAssistantLibrarian ? assistantActions : isLibrarian ? librarianActions : filteredAdminActions;

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
          Quick Actions &amp; Workflows
        </h2>
        <span className="text-[11px] text-slate-400 font-medium">1-Click Dispatch</span>
      </div>

      <div className={`grid gap-2.5 sm:gap-3 ${
        isAssistantLibrarian
          ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
          : actions.length >= 8
            ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-8'
            : actions.length >= 6
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
              : actions.length >= 5
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
                : 'grid-cols-2 sm:grid-cols-4'
      }`}>
        {actions.map((act, i) => {
          const Icon = act.icon;
          return (
            <button
              key={i}
              onClick={act.onClick}
              className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all duration-200 cursor-pointer shadow-xs group ${act.color}`}
            >
              <div className="p-2 rounded-lg bg-white/80 dark:bg-black/20 shadow-xs mb-2 group-hover:scale-110 transition-transform duration-200">
                <Icon size={18} />
              </div>
              <span className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1 group-hover:underline">
                {act.label}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                {act.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
