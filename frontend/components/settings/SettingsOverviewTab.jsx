'use client';
import React from 'react';
import {
  Building2,
  BookOpen,
  Bell,
  ShieldCheck,
  CreditCard,
  Sparkles,
  ShoppingBag,
  Cpu,
  Lock,
  Calendar,
  Users
} from 'lucide-react';


/**
 * SettingsOverviewTab
 * Single Responsibility: High-level dashboard cards summarizing active system policies with direct jump shortcuts.
 */
export default function SettingsOverviewTab({ summary, onNavigate }) {
  const cards = [
    {
      id: 'general',
      title: 'Library Profile',
      subtitle: `${summary?.libraryName || 'Library'} (${summary?.currency || 'INR'})`,
      desc: 'Contact info, operating hours, timezone & address',
      icon: Building2,
      color: 'text-purple-600 dark:text-purple-400',
      action: 'Configure Profile'
    },
    {
      id: 'circulation',
      title: 'Circulation & Fines',
      subtitle: `Loan: ${summary?.loanPeriodDays || 14}d • Grace: ${summary?.gracePeriodDays ?? 2}d`,
      desc: 'Max renewals, loan durations & fine rules',
      icon: BookOpen,
      color: 'text-indigo-600 dark:text-indigo-400',
      action: 'Configure Rules'
    },
    {
      id: 'member',
      title: 'Member Policies',
      subtitle: `Max: ${summary?.maxBooksPerMember ?? 5} books/borrower`,
      desc: 'Self-registration, auto-approval & ID prefixes',
      icon: Users,
      color: 'text-blue-600 dark:text-blue-400',
      action: 'Configure Members'
    },
    {
      id: 'notifications',
      title: 'Notification Gateways',
      subtitle: `Email: ${summary?.emailNotifications ? 'Active' : 'Off'} • SMS: ${summary?.smsNotifications ? 'Active' : 'Off'}`,
      desc: 'SMTP, Twilio SMS & WhatsApp alerts',
      icon: Bell,
      color: 'text-amber-600 dark:text-amber-400',
      action: 'Configure Gateways'
    },
    {
      id: 'security',
      title: 'Security & Access',
      subtitle: 'Session timeout & lockout protection',
      desc: 'Failed login thresholds & audit log retention',
      icon: Lock,
      color: 'text-rose-600 dark:text-rose-400',
      action: 'Configure Security'
    },
    {
      id: 'drm',
      title: 'Digital DRM Policy',
      subtitle: `DRM Guard: ${summary?.drmEnabled ? 'Enforced' : 'Disabled'}`,
      desc: 'Concurrent seat limits & canvas watermarking',
      icon: ShieldCheck,
      color: 'text-emerald-600 dark:text-emerald-400',
      action: 'Configure DRM'
    },
    {
      id: 'erp',
      title: 'ERP & Procurement',
      subtitle: 'Budget locks & PO thresholds',
      desc: 'Fiscal calendar, vendor terms & tax rates',
      icon: ShoppingBag,
      color: 'text-teal-600 dark:text-teal-400',
      action: 'Configure ERP'
    },
    {
      id: 'ai',
      title: 'AI Intelligence Core',
      subtitle: `AI Suite: ${summary?.aiEnabled ? 'Enabled' : 'Disabled'}`,
      desc: 'Auto-cataloging, semantic search & risk triage',
      icon: Sparkles,
      color: 'text-cyan-600 dark:text-cyan-400',
      action: 'Configure AI'
    },
    {
      id: 'holidays',
      title: 'Holiday Calendar',
      subtitle: 'Fine exemption schedule',
      desc: 'Annual holidays and scheduled library closures',
      icon: Calendar,
      color: 'text-violet-600 dark:text-violet-400',
      action: 'View Calendar'
    },
    {
      id: 'plans',
      title: 'Membership Plans',
      subtitle: `${summary?.membershipPlans || 3} Active Tier Plans`,
      desc: 'Borrower tier caps, borrow days & monthly rates',
      icon: CreditCard,
      color: 'text-fuchsia-600 dark:text-fuchsia-400',
      action: 'Manage Plans'
    },
    {
      id: 'integrations',
      title: 'External Services',
      subtitle: 'Connected Gateways',
      desc: 'Third-party delivery status and API health',
      icon: Cpu,
      color: 'text-slate-600 dark:text-slate-400',
      action: 'View Services'
    }
  ];


  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
            System Configuration Overview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Operational status, policy summaries, and rapid navigation across all system settings
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.id}
              className="bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs flex flex-col justify-between space-y-3 hover:border-purple-300 dark:hover:border-purple-800/60 transition"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Icon className={c.color} size={22} />
                  <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase">
                    Config
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">{c.title}</h3>
                  <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 mt-0.5">{c.subtitle}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{c.desc}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(c.id)}
                className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 flex items-center gap-1 pt-2 border-t border-slate-100 dark:border-slate-800/80 cursor-pointer"
              >
                {c.action} →
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
