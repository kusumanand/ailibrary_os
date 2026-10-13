'use client';
import React, { useState } from 'react';
import {
  Activity,
  Search,
  Filter,
  LogIn,
  LogOut,
  UserPlus,
  QrCode,
  Sparkles,
  MessageSquare,
  UserCheck,
  ShieldAlert,
  Clock,
  Building2,
  CheckCircle2
} from 'lucide-react';

/**
 * GuestActivityTable
 * Single Responsibility: Displays real-time audit log and visitor activity stream for library administrators.
 */
export default function GuestActivityTable({ activityLogs = [] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('all');

  const filteredLogs = activityLogs.filter((act) => {
    if (actionFilter !== 'all') {
      const actType = (act.action || '').toUpperCase();
      if (actionFilter === 'checkin' && !actType.includes('CHECKIN') && !actType.includes('CHECK_IN')) return false;
      if (actionFilter === 'checkout' && !actType.includes('CHECKOUT') && !actType.includes('CHECK_OUT')) return false;
      if (actionFilter === 'register' && !actType.includes('REGISTER') && !actType.includes('REGISTRATION')) return false;
      if (actionFilter === 'pass' && !actType.includes('PASS')) return false;
      if (actionFilter === 'enquiry' && !actType.includes('ENQUIRY')) return false;
      if (actionFilter === 'event' && !actType.includes('EVENT')) return false;
      if (actionFilter === 'convert' && !actType.includes('CONVERT')) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (act.title || '').toLowerCase().includes(q);
      const matchDesc = (act.description || '').toLowerCase().includes(q);
      const matchActor = (act.actor || act.user || '').toLowerCase().includes(q);
      const matchAction = (act.action || '').toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchActor && !matchAction) return false;
    }
    return true;
  });

  const getActionBadge = (actionStr = '') => {
    const act = actionStr.toUpperCase();
    if (act.includes('CHECKIN') || act.includes('CHECK_IN')) {
      return {
        label: 'Check-In',
        icon: LogIn,
        className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
      };
    }
    if (act.includes('CHECKOUT') || act.includes('CHECK_OUT')) {
      return {
        label: 'Check-Out',
        icon: LogOut,
        className: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
      };
    }
    if (act.includes('REGISTER') || act.includes('REGISTRATION')) {
      return {
        label: 'Registration',
        icon: UserPlus,
        className: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30'
      };
    }
    if (act.includes('PASS')) {
      return {
        label: 'Pass Issued',
        icon: QrCode,
        className: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30'
      };
    }
    if (act.includes('CONVERT')) {
      return {
        label: 'Member Upgrade',
        icon: UserCheck,
        className: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30'
      };
    }
    if (act.includes('EVENT')) {
      return {
        label: 'Event Activity',
        icon: Sparkles,
        className: 'bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30'
      };
    }
    if (act.includes('ENQUIRY')) {
      return {
        label: 'Enquiry',
        icon: MessageSquare,
        className: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30'
      };
    }
    if (act.includes('BLOCK')) {
      return {
        label: 'Access Blocked',
        icon: ShieldAlert,
        className: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
      };
    }
    return {
      label: actionStr.replace('GUEST_', '').replace(/_/g, ' '),
      icon: Activity,
      className: 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
    };
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="text-purple-500" size={20} />
            <div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Guest Security & Live Activity Trail
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Audited timeline of visitor registrations, desk check-ins, passes, conversions, and workshop events
              </p>
            </div>
          </div>
          <span className="badge badge-purple text-[10px]">{activityLogs.length} logged events</span>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
            <input
              type="text"
              placeholder="Search activity by guest name, pass code, staff, or action..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-8 text-xs w-full"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="input-field text-xs font-semibold py-1.5"
            >
              <option value="all">All Actions</option>
              <option value="checkin">Check-Ins</option>
              <option value="checkout">Check-Outs</option>
              <option value="register">Registrations</option>
              <option value="pass">Pass Generation</option>
              <option value="convert">Member Upgrades</option>
              <option value="enquiry">Enquiries</option>
              <option value="event">Events & Workshops</option>
            </select>
          </div>
        </div>

        {/* Activity Stream Feed */}
        <div className="space-y-2.5 max-h-[500px] overflow-y-auto custom-scrollbar pt-1">
          {filteredLogs.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs space-y-2">
              <Activity className="mx-auto text-slate-300 dark:text-slate-600" size={32} />
              <p>No activity logs found matching your filters.</p>
            </div>
          ) : (
            filteredLogs.map((act, i) => {
              const badge = getActionBadge(act.action || '');
              const BadgeIcon = badge.icon;
              const dateVal = act.timestamp || act.time || act.created_at;

              return (
                <div
                  key={act.id || i}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs transition hover:border-purple-500/30"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
                      <BadgeIcon size={16} />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`badge text-[10px] font-extrabold border ${badge.className}`}>
                          {badge.label}
                        </span>
                        <h4 className="font-extrabold text-slate-900 dark:text-white tracking-tight">
                          {act.title || (act.details?.fullName ? `${badge.label}: ${act.details.fullName}` : (act.action || 'Guest Event'))}
                        </h4>
                      </div>

                      {act.description && (
                        <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                          {act.description}
                        </p>
                      )}

                      <div className="flex items-center gap-3 text-[10px] text-slate-400 flex-wrap pt-0.5">
                        <span>
                          <strong className="text-slate-600 dark:text-slate-300">Handled by:</strong> {act.actor || act.user || 'Front Desk Staff'}
                        </span>
                        {act.branch && (
                          <span className="flex items-center gap-1">
                            <Building2 size={10} /> {act.branch}
                          </span>
                        )}
                        {act.ip && <span>IP: {act.ip}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="text-left sm:text-right shrink-0 pl-11 sm:pl-0 border-t sm:border-t-0 pt-1 sm:pt-0 border-slate-200/50 dark:border-white/5">
                    <span className="text-[10px] text-slate-400 font-medium flex items-center sm:justify-end gap-1">
                      <Clock size={11} /> {dateVal ? new Date(dateVal).toLocaleString() : 'Recent'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
