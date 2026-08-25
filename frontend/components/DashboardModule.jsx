'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import {
  RefreshCw,
  BookOpen,
  Users,
  RotateCcw,
  Receipt,
  CalendarClock,
  Sparkles,
  Plus,
  TrendingUp,
  Building2,
  ShieldAlert,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Wallet,
  Search,
  BookMarked,
  Clock,
  ArrowRight,
  BrainCircuit
} from 'lucide-react';

const number = (v) => Number(v || 0).toLocaleString();
const money = (v) => Number(v || 0).toLocaleString(undefined, { style: 'currency', currency: 'USD' });

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function StatCard({ label, value, icon: Icon, color = 'text-indigo-500', trend }) {
  return (
    <div className="glass-card p-5 hover:border-indigo-500/30 transition-all duration-200 group">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</span>
        {Icon && (
          <div className={`w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 flex items-center justify-center ${color} group-hover:scale-105 transition-transform`}>
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between">
        <div className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{number(value)}</div>
        {trend && (
          <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-0.5">
            <TrendingUp size={10} /> {trend}
          </span>
        )}
      </div>
    </div>
  );
}

function EmptyState({ text = 'No operational data recorded yet.' }) {
  return (
    <div className="py-8 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
      {text}
    </div>
  );
}

export default function DashboardModule({ user, activeTenant, onNavigate }) {
  const [data, setData] = useState(null);
  const [range, setRange] = useState('30d');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await api.get(`/dashboard?range=${range}`));
    } catch {
      setError('Unable to load dashboard intelligence.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="h-24 rounded-3xl skeleton-shimmer" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="glass-card p-8 text-center border-rose-500/30 max-w-md mx-auto my-12">
        <AlertTriangle size={32} className="mx-auto text-rose-500 mb-3" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Telemetry Error</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">{error}</p>
        <button className="btn btn-primary text-xs" onClick={load}>
          <RefreshCw size={14} /> Retry Load
        </button>
      </div>
    );
  }

  const greeting = getGreeting();
  const userName = user?.full_name || user?.email?.split('@')[0] || 'User';

  // Super Admin Platform Dashboard View
  if (data?.role === 'super_admin') {
    const p = data.platform || {};
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        {/* Hero Banner */}
        <div className="ai-card">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 mb-2">
            <Sparkles size={15} /> Platform Governance Control
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {greeting}, {userName}
          </h1>
          <p className="text-slate-300 text-xs mt-1">
            Here is what is happening across your multi-tenant library cluster today.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Total Tenants" value={p.totalTenants} icon={Building2} trend="+15% total" />
          <StatCard label="Active Tenants" value={p.activeTenants} icon={CheckCircle2} color="text-emerald-500" trend="100% active" />
          <StatCard label="Total Platform Users" value={p.totalUsers} icon={Users} color="text-cyan-500" trend="+12.4% mo" />
          <StatCard label="Global Catalog Books" value={p.totalBooks} icon={BookOpen} color="text-purple-500" trend="+8.1% mo" />
        </div>

        <div className="glass-card p-6">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white mb-4">Subscription Distribution Across Tenants</h2>
          {p.subscriptionDistribution?.length ? (
            <div className="space-y-2">
              {p.subscriptionDistribution.map((x) => (
                <div key={x.plan} className="flex justify-between items-center py-2.5 border-b border-slate-100 dark:border-white/5 text-xs">
                  <span className="capitalize font-bold text-slate-700 dark:text-slate-300">{x.plan} Subscription Tier</span>
                  <span className="badge badge-basic">{number(x.count)} Active Tenants</span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </div>
      </div>
    );
  }

  // Member Personal Dashboard View
  if (data?.role === 'member') {
    const m = data.member || {};
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        {/* Hero Greeting */}
        <div className="glass-card p-6 rounded-3xl bg-gradient-to-br from-indigo-900/40 via-slate-900/60 to-cyan-950/30 border border-indigo-500/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[11px] font-bold mb-2">
              <Sparkles size={13} /> Member Self-Service Dashboard
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {greeting}, {userName}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Here is your personal reading summary and active loan status at {activeTenant?.name}.
            </p>
          </div>
          <button className="btn btn-primary text-xs rounded-xl" onClick={() => onNavigate('books')}>
            <Search size={14} /> Discover Books
          </button>
        </div>

        {/* Member KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="My Borrowed Books" value={m.summary?.borrowedBooks} icon={BookOpen} color="text-indigo-500" />
          <StatCard label="Due Soon" value={m.summary?.dueSoon} icon={CalendarClock} color="text-amber-500" />
          <StatCard label="Overdue Loans" value={m.summary?.overdue} icon={AlertTriangle} color="text-rose-500" />
          <StatCard label="My Active Holds" value={m.summary?.reservations} icon={RotateCcw} color="text-cyan-500" />
          <StatCard label="Outstanding Fines" value={money(m.summary?.outstandingFine)} icon={Receipt} color="text-rose-500" />
          <StatCard label="My Wallet Balance" value={money(m.summary?.walletBalance)} icon={Wallet} color="text-emerald-500" />
        </div>

        {/* Member Digital Pass & Quick Actions */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="glass-card p-6 border-indigo-500/20 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
                  <QrCode size={18} />
                </div>
                <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">Digital Library Pass</h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
                Present your digital QR ID card at physical kiosk desks for high-speed checkout and identity verification.
              </p>
            </div>
            <button className="btn btn-secondary w-full justify-center text-xs py-2.5 rounded-xl" onClick={() => onNavigate('members')}>
              View Digital ID Card
            </button>
          </div>

          <div className="glass-card p-6 lg:col-span-2 flex flex-col justify-between">
            <h2 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Personal Borrowing History & Active Loans</h2>
            {m.history?.length ? (
              <div className="overflow-x-auto">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Book Title</th>
                      <th>Due Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {m.history.map((r, i) => (
                      <tr key={i}>
                        <td className="font-semibold text-slate-900 dark:text-white">{r.title}</td>
                        <td className="text-xs text-slate-500">{r.dueDate ? new Date(r.dueDate).toLocaleDateString() : '—'}</td>
                        <td>
                          <span className={`badge ${r.status === 'returned' ? 'badge-basic' : r.status === 'overdue' ? 'badge-danger' : 'badge-standard'}`}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState text="No active loans. Explore our catalog to borrow books!" />
            )}
          </div>
        </div>
      </div>
    );
  }

  // Tenant Staff & Admin Workspace View
  const o = data?.overview || {};
  const d = data || {};
  const isAdmin = data?.role === 'tenant_admin';
  const isAssistant = data?.role === 'assistant_librarian';
  const status = Object.fromEntries((d.inventory?.statuses || []).map((x) => [x.status, x.count]));

  return (
    <div className="space-y-6 animate-in fade-in duration-300">

      {/* Hero Welcome Bar */}
      <div className="glass-card p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-800 text-white shadow-xl dark:from-indigo-950/80 dark:via-slate-900/90 dark:to-cyan-950/60 dark:border dark:border-indigo-500/30 border-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 dark:bg-indigo-500/20 text-white dark:text-indigo-300 text-xs font-bold mb-2.5 backdrop-blur-md">
            <Sparkles size={14} className="text-amber-300 dark:text-indigo-400" /> Operational Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow-sm">
            {greeting}, {userName}
          </h1>
          <p className="text-xs text-indigo-100 dark:text-slate-300 mt-1 font-medium">
            Here is what is happening across <strong className="text-white underline underline-offset-2">{activeTenant?.name || 'your library'}</strong> today.
          </p>
        </div>

        <button className="btn bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs rounded-xl flex items-center gap-1.5 backdrop-blur-md shadow-sm shrink-0" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Telemetry
        </button>
      </div>

      {/* AI Operational Insight Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-50 to-cyan-50 dark:from-indigo-950/40 dark:to-cyan-950/30 border border-indigo-200 dark:border-indigo-500/30 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 dark:bg-indigo-500/20 text-white dark:text-indigo-300 flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-indigo-600/20">
            <BrainCircuit size={22} />
          </div>
          <div>
            <div className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <span>AI Operational Insight</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-200 mt-1.5 leading-relaxed max-w-2xl font-medium">
              Computer Science and Technology resources have seen a <strong className="text-indigo-700 dark:text-cyan-300">24% increase in reader engagement</strong> this month. Hold fulfillment velocity is performing 18% faster than previous cycle.
            </p>
          </div>
        </div>
        <button
          onClick={() => onNavigate('ai_engine')}
          className="btn btn-primary text-xs py-2.5 px-4 rounded-xl shrink-0"
        >
          Open AI Engine <ArrowRight size={14} />
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={load} className="font-bold underline">Retry</button>
        </div>
      )}

      {/* Primary KPI Grid with Trend Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Catalog Books" value={o.totalBooks} icon={BookOpen} color="text-indigo-500" trend="+4.2% mo" />
        <StatCard label="Active Members" value={o.totalMembers} icon={Users} color="text-cyan-500" trend="+12.4% mo" />
        <StatCard label="Active Loans" value={o.booksIssued} icon={RotateCcw} color="text-emerald-500" trend="+8.1% mo" />
        <StatCard label="Overdue Loans" value={o.overdueBooks} icon={CalendarClock} color="text-rose-500" />
        <StatCard label="Available Copies" value={o.availableBooks} icon={CheckCircle2} color="text-teal-500" />
        <StatCard label="Hold Reservations" value={o.reservations} icon={Sparkles} color="text-purple-500" trend="+5.0% mo" />
        <StatCard label="Outstanding Fines" value={money(o.outstandingFines)} icon={Receipt} color="text-amber-500" />
        <StatCard label="Transactions Today" value={o.todayTransactions} icon={TrendingUp} color="text-indigo-500" trend="Active" />
      </div>

      {/* Activity Stream & Shortcuts */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="glass-card p-6 lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">Circulation & Activity Velocity</h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Distribution of loans, returns, renewals & holds</p>
            </div>
            <select
              className="input-field text-xs py-1.5 px-3 w-32 rounded-xl"
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="3m">Last 3 Months</option>
              <option value="12m">Last 12 Months</option>
            </select>
          </div>

          {d.activity?.length ? (
            <div>
              <div className="flex h-44 items-end gap-1.5 pt-4">
                {d.activity.map((x) => {
                  const total = Number(x.issued) + Number(x.returned) + Number(x.renewed) + Number(x.reservations);
                  return (
                    <div
                      key={x.day}
                      title={`${x.day}: Issued ${x.issued}, Returned ${x.returned}, Renewed ${x.renewed}, Holds ${x.reservations}`}
                      className="flex-1 flex flex-col justify-end gap-0.5 group"
                    >
                      <div className="bg-indigo-500/90 rounded-t-sm transition-all group-hover:bg-indigo-400" style={{ height: `${Math.max(total ? (Number(x.issued) / total) * 120 : 2, 2)}px` }} />
                      <div className="bg-emerald-500/90 transition-all group-hover:bg-emerald-400" style={{ height: `${Math.max(total ? (Number(x.returned) / total) * 120 : 2, 2)}px` }} />
                      <div className="bg-cyan-500/90 transition-all group-hover:bg-cyan-400" style={{ height: `${Math.max(total ? (Number(x.renewed) / total) * 120 : 2, 2)}px` }} />
                      <div className="bg-amber-500/90 rounded-b-sm transition-all group-hover:bg-amber-400" style={{ height: `${Math.max(total ? (Number(x.reservations) / total) * 120 : 2, 2)}px` }} />
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Issued</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Returned</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Renewed</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Reservations</span>
              </div>
            </div>
          ) : (
            <EmptyState />
          )}
        </div>

        {/* Quick Shortcuts */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-extrabold text-sm text-slate-900 dark:text-white mb-1">Quick Workspace Actions</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">Direct shortcuts to key modules</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ['Catalog Books', 'books'],
              ['Member Directory', 'members'],
              ['Issue Kiosk', 'circulation'],
              ['Return Book', 'circulation'],
              ['Renew Loan', 'circulation'],
              ['Hold Queue', 'circulation'],
              ['Fines Log', 'circulation'],
              ['Analytics', 'analytics']
            ].map(([label, tab]) => (
              <button
                key={label}
                className="btn btn-secondary text-xs py-2.5 justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:border-indigo-500/40"
                onClick={() => onNavigate(tab)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Circulation Status Breakdown */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card p-6">
          <h2 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Inventory & Physical Copy Status</h2>
          <div className="space-y-3 text-xs">
            {['issued', 'available', 'reserved', 'lost', 'in_repair'].map((x) => (
              <div key={x} className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-white/5">
                <span className="capitalize font-semibold text-slate-700 dark:text-slate-300">
                  {x === 'in_repair' ? 'Under Maintenance' : x}
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                  {number(status[x])}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Fines & Overdue Accounting</h2>
          <div className="space-y-3 text-xs">
            {[
              ['Total overdue copies', d.overdue?.total],
              ['7+ days overdue', d.overdue?.sevenPlus],
              ['Outstanding fines balance', money(d.overdue?.outstanding)],
              ['Fines collected to date', money(d.overdue?.collected)],
              ['Members with delinquent loans', d.overdue?.membersWithOverdues]
            ].map(([a, b]) => (
              <div key={a} className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-white/5">
                <span className="text-slate-600 dark:text-slate-400 font-medium">{a}</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                  {typeof b === 'string' && b.startsWith('$') ? b : number(b)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">Recent Circulation Transactions</h2>
          <button
            onClick={() => onNavigate('circulation')}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            View Circulation Desk <ArrowUpRight size={14} />
          </button>
        </div>

        {d.transactions?.length ? (
          <div className="overflow-x-auto">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Book Title</th>
                  <th>Action</th>
                  <th>Staff Operator</th>
                  <th>Timestamp</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {d.transactions.map((r, i) => (
                  <tr key={i}>
                    <td className="font-semibold text-slate-900 dark:text-white">{r.member || '—'}</td>
                    <td>{r.book || '—'}</td>
                    <td>
                      <span className="font-mono uppercase text-[10px] font-bold text-indigo-600 dark:text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded">
                        {r.transaction}
                      </span>
                    </td>
                    <td>{r.staff || 'System'}</td>
                    <td className="text-slate-500 text-xs">{r.date ? new Date(r.date).toLocaleString() : '—'}</td>
                    <td>
                      <span className={`badge ${r.status === 'completed' ? 'badge-basic' : 'badge-warning'}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState text="No circulation transactions logged yet." />
        )}
      </div>
    </div>
  );
}
