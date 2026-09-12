'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import {
  RefreshCw,
  BookOpen,
  Users,
  RotateCcw,
  Receipt,
  CalendarClock,
  Calendar,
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
  BrainCircuit,
  Zap,
  CheckSquare,
  Bot,
  UserCog,
  ShoppingBag,
  Layers,
  FileText,
  DollarSign,
  UserCheck,
  ShieldCheck,
  Send,
  X
} from 'lucide-react';

import KpiCard from './ui/KpiCard';

const number = (v) => Number(v || 0).toLocaleString();
const money = (v) => {
  const n = Number(v || 0);
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  });
};

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardModule({ user, activeTenant, onNavigate, setActiveTab }) {
  const { branches: ctxBranches, activeBranchId, isBranchLocked, isAllBranches } = useBranch();
  const [data, setData] = useState(null);
  const [range, setRange] = useState('30d');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentDateTime, setCurrentDateTime] = useState(null);

  useEffect(() => {
    setCurrentDateTime(new Date());
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime
    ? currentDateTime.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : '';

  const formattedTime = currentDateTime
    ? currentDateTime.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      })
    : '';

  const navigate = onNavigate || setActiveTab || (() => { });

  // AI Drawer state
  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleAskAiAssistant = async (e) => {
    e.preventDefault();
    if (!aiQuery.trim() || isAiLoading) return;
    setIsAiLoading(true);
    try {
      const res = await api.post('/ai-engine/assistant/chat', { prompt: aiQuery });
      setAiResponse(res.answer || res.message || 'Analysis complete.');
    } catch (err) {
      setAiResponse(err.message || 'AI Assistant service unavailable.');
    } finally {
      setIsAiLoading(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const branchParam = activeBranchId && activeBranchId !== 'all' ? `&branchId=${activeBranchId}` : '';
      setData(await api.get(`/dashboard?range=${range}${branchParam}`));
    } catch {
      setError('Unable to load dashboard intelligence.');
    } finally {
      setLoading(false);
    }
  }, [range, activeBranchId]);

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
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Unable to Load Dashboard</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">{error}</p>
        <button className="btn btn-primary text-xs" onClick={load}>
          <RefreshCw size={14} /> Retry Load
        </button>
      </div>
    );
  }

  // Super Admin Platform Dashboard View
  if (data?.role === 'super_admin') {
    const p = data.platform || {};
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Platform Governance Overview
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span>Multi-tenant overview, platform health & subscription monitoring</span>
              {currentDateTime && (
                <>
                  <span className="hidden sm:inline text-slate-300 dark:text-slate-600">•</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                    <Clock size={12} className="text-indigo-500 shrink-0" />
                    <span>{formattedDate}</span>
                    <span className="text-slate-400 dark:text-slate-500">•</span>
                    <span>{formattedTime}</span>
                  </span>
                </>
              )}
            </div>
          </div>
          <button className="btn btn-secondary text-xs rounded-xl flex items-center gap-1.5 shrink-0 w-fit" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiCard label="Total Libraries" value={number(p.totalTenants)} icon={Building2} color="text-indigo-500" trend="Active SaaS" />
          <KpiCard label="Active Libraries" value={number(p.activeTenants)} icon={CheckCircle2} color="text-emerald-500" trend="100% Online" />
          <KpiCard label="Total Users" value={number(p.totalUsers)} icon={Users} color="text-purple-500" subtitle="Across all libraries" />
          <KpiCard label="Total Books" value={number(p.totalBooks)} icon={BookOpen} color="text-cyan-500" subtitle="Combined library catalog" />
        </div>
      </div>
    );
  }

  // Member Workspace View
  if (data?.role === 'member') {
    const m = data.member || {};
    const sum = m.summary || {};
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {getGreeting()}, {user?.full_name || 'Member'}!
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span>Your active library loans, reservations, and reading workspace</span>
              {currentDateTime && (
                <>
                  <span className="hidden sm:inline text-slate-300 dark:text-slate-600">•</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                    <Clock size={12} className="text-indigo-500 shrink-0" />
                    <span>{formattedDate}</span>
                    <span className="text-slate-400 dark:text-slate-500">•</span>
                    <span>{formattedTime}</span>
                  </span>
                </>
              )}
            </div>
          </div>
          <button className="btn btn-secondary text-xs rounded-xl flex items-center gap-1.5 shrink-0 w-fit" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <KpiCard label="Borrowed Books" value={number(sum.borrowedBooks)} icon={BookOpen} color="text-indigo-500" subtitle="Currently in your possession" />
          <KpiCard label="Due Soon" value={number(sum.dueSoon)} icon={Clock} color="text-amber-500" highlight={Boolean(sum.dueSoon > 0)} subtitle={sum.dueSoon > 0 ? "Return within 3 days" : "No upcoming deadlines"} />
          <KpiCard label="Reserved Books" value={number(sum.reservations)} icon={BookMarked} color="text-purple-500" subtitle="Hold requests queued" />
          <KpiCard label="Wallet Balance" value={money(sum.walletBalance || 0)} icon={Wallet} color="text-emerald-500" subtitle="Account credit & balances" />
        </div>
      </div>
    );
  }

  // Tenant Admin & Staff Operations Workspace View
  const o = data?.overview || {};
  const d = data || {};
  const isAdmin = data?.role === 'tenant_admin';
  const isAssistant = data?.role === 'assistant_librarian';
  const status = Object.fromEntries((d.inventory?.statuses || []).map((x) => [x.status, x.count]));

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Header with Live Filter Controls */}
      <div className="glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-indigo-500/20 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {isAdmin ? 'Executive Tenant Admin Dashboard' : (isAssistant ? 'Assistant Librarian Operations Desk' : 'Librarian Operations Console')}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span>
              {isAdmin ? 'Enterprise real-time circulation, financial, procurement, and staff intelligence' : 'Operational circulation desk, catalog search, and visitor workflow'}
            </span>
            {currentDateTime && (
              <>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-600">•</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                  <Clock size={12} className="text-indigo-500 shrink-0" />
                  <span>{formattedDate}</span>
                  <span className="text-slate-400 dark:text-slate-500">•</span>
                  <span>{formattedTime}</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Global Controls - Sleek Horizontal Toolbar */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0 bg-slate-100/80 dark:bg-white/5 p-1.5 rounded-2xl border border-slate-200/60 dark:border-white/10 shadow-inner">
          {/* Active Branch Context Pill */}
          <div className="h-8 text-xs py-1 px-3 rounded-xl bg-purple-500/10 text-purple-700 dark:text-purple-300 font-bold border border-purple-500/20 shadow-xs flex items-center gap-1.5" title="Active Branch Workspace Scope">
            <span>🏢</span>
            <span>{isAllBranches ? 'All Branches Context' : (ctxBranches?.find(b => b.id === activeBranchId)?.name || d.branches?.find(b => b.id === activeBranchId)?.name || 'Active Branch')}</span>
          </div>

          {/* Date Range Selector */}
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="h-8 text-xs py-1 px-3 rounded-xl bg-white dark:bg-[#0b1120] text-slate-800 dark:text-slate-200 font-bold border border-slate-200 dark:border-slate-700 shadow-sm outline-none cursor-pointer"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 3 Months</option>
            <option value="12m">Last 12 Months</option>
          </select>

          <button
            onClick={load}
            disabled={loading}
            title="Refresh dashboard data"
            className="h-8 px-3.5 text-xs rounded-xl bg-white dark:bg-[#0b1120] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-extrabold border border-slate-200 dark:border-slate-700 shadow-sm transition flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin text-indigo-500' : 'text-slate-500'} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={load} className="font-bold underline">Retry</button>
        </div>
      )}

      {/* 2. Tier 1: Core Operational Pulse (Top 4 Primary KPIs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Total Books"
          value={number(o.totalBooks)}
          subtitle={`${number(o.availableBooks)} available on shelf`}
          badge={`${number(o.availableBooks)} Available`}
          badgeColor="text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20"
          icon={BookOpen}
          color="text-indigo-500"
          onClick={() => navigate('books')}
        />
        <KpiCard
          label="Borrowed Books"
          value={number(o.booksIssued)}
          subtitle="Currently with members"
          trend={o.booksIssued > 0 ? "Active Loans" : undefined}
          badge={o.booksIssued === 0 ? "0 Active" : undefined}
          badgeColor="text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/20"
          icon={RotateCcw}
          color="text-purple-500"
          onClick={() => navigate('circulation')}
        />
        <KpiCard
          label="Overdue Books"
          value={number(o.overdueBooks)}
          subtitle={o.overdueBooks > 0 ? "Needs return or follow-up" : "All loans on schedule"}
          highlight={Boolean(o.overdueBooks > 0)}
          badge={o.overdueBooks > 0 ? `${number(o.overdueBooks)} Action Needed` : 'All On Time'}
          badgeColor={o.overdueBooks > 0 ? 'text-rose-700 dark:text-rose-300 bg-rose-500/15 border-rose-500/30' : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20'}
          icon={AlertTriangle}
          color="text-rose-500"
          onClick={() => navigate('circulation')}
        />
        <KpiCard
          label="Total Members"
          value={number(o.totalMembers)}
          subtitle={`${number(o.activeMembers)} active members`}
          badge={`${number(o.activeMembers)} Active`}
          badgeColor="text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/20"
          icon={Users}
          color="text-cyan-500"
          onClick={() => navigate('members')}
        />
      </div>

      {/* 3. Tier 2: Operations, Finance & Procurement Health (4 Secondary KPIs) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Unpaid Fines"
          value={money(o.outstandingFines)}
          subtitle={`${money(o.collectedFines)} collected this period`}
          badge={Number(o.outstandingFines || 0) > 0 ? 'Action Needed' : 'All Clear'}
          badgeColor={Number(o.outstandingFines || 0) > 0 ? 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/20' : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20'}
          icon={Receipt}
          color="text-rose-500"
          onClick={() => navigate('circulation')}
        />
        <KpiCard
          label="Library Budget"
          value={money(o.currentBudget)}
          subtitle={`${money(o.budgetSpent)} spent so far`}
          badge="Fiscal Term"
          badgeColor="text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20"
          icon={DollarSign}
          color="text-emerald-500"
          onClick={() => navigate('erp')}
        />
        <KpiCard
          label="Purchase Orders"
          value={number(o.pendingPurchaseOrders)}
          subtitle={o.pendingPurchaseOrders > 0 ? "Waiting for approval" : "All orders processed"}
          badge={o.pendingPurchaseOrders > 0 ? `${number(o.pendingPurchaseOrders)} Pending` : 'Up to date'}
          badgeColor={o.pendingPurchaseOrders > 0 ? 'text-amber-700 dark:text-amber-300 bg-amber-500/15 border-amber-500/30' : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'}
          icon={ShoppingBag}
          color="text-purple-500"
          onClick={() => navigate('erp')}
        />
        <KpiCard
          label="Today's Activity"
          value={number(o.todayTransactions)}
          subtitle="Issues & returns processed today"
          trend="Today"
          icon={Zap}
          color="text-indigo-500"
          onClick={() => navigate('circulation')}
        />
      </div>

      {/* 4. Tier 3: Facility, Staffing & Visitor Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          onClick={() => navigate('branches')}
          className="glass-card p-3 rounded-xl flex items-center justify-between cursor-pointer hover:border-indigo-500/40 transition-all"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <Building2 size={14} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">Branch Network</div>
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{number(o.totalBranches || 1)} Active Locations</div>
            </div>
          </div>
          <ArrowRight size={13} className="text-slate-400 shrink-0" />
        </div>

        <div
          onClick={() => navigate('staff')}
          className="glass-card p-3 rounded-xl flex items-center justify-between cursor-pointer hover:border-indigo-500/40 transition-all"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
              <UserCog size={14} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">Staff & Operators</div>
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{number(o.totalStaff || 1)} Trained Operators</div>
            </div>
          </div>
          <ArrowRight size={13} className="text-slate-400 shrink-0" />
        </div>

        <div
          onClick={() => navigate('guest_management')}
          className="glass-card p-3 rounded-xl flex items-center justify-between cursor-pointer hover:border-indigo-500/40 transition-all"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0">
              <UserCheck size={14} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">Guest Visitors</div>
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{number(o.totalGuests)} Registered · {number(o.todayVisits)} Today</div>
            </div>
          </div>
          <ArrowRight size={13} className="text-slate-400 shrink-0" />
        </div>

        <div
          onClick={() => navigate('guest_management')}
          className="glass-card p-3 rounded-xl flex items-center justify-between cursor-pointer hover:border-indigo-500/40 transition-all"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
              <Clock size={14} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">Guest Enquiries</div>
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{number(o.pendingGuestRequests)} Pending · {number(o.openGuestEnquiries)} Open</div>
            </div>
          </div>
          <ArrowRight size={13} className="text-slate-400 shrink-0" />
        </div>
      </div>

      {/* 3. Quick Actions Toolbar */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Zap size={16} className="text-purple-600 dark:text-purple-400" />
          <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Quick Actions</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => navigate('books')} className="btn btn-primary text-xs rounded-xl">
            <Plus size={13} /> Add Book
          </button>
          <button onClick={() => navigate('members')} className="btn btn-secondary text-xs rounded-xl">
            <Users size={13} /> Add Member
          </button>
          {isAdmin && (
            <button onClick={() => navigate('staff')} className="btn btn-secondary text-xs rounded-xl">
              <UserCog size={13} /> Add Staff
            </button>
          )}
          {isAdmin && (
            <button onClick={() => navigate('branches')} className="btn btn-secondary text-xs rounded-xl">
              <Building2 size={13} /> Add Branch
            </button>
          )}
          <button onClick={() => navigate('guest_management')} className="btn btn-secondary text-xs rounded-xl">
            <UserCheck size={13} /> Register Guest
          </button>
          <button onClick={() => navigate('circulation')} className="btn btn-secondary text-xs rounded-xl">
            <RotateCcw size={13} /> Issue / Return
          </button>
          {isAdmin && (
            <button onClick={() => navigate('erp')} className="btn btn-secondary text-xs rounded-xl">
              <ShoppingBag size={13} /> Create PO
            </button>
          )}
          <button onClick={() => navigate('analytics')} className="btn btn-secondary text-xs rounded-xl">
            <FileText size={13} /> Reports
          </button>
          <button
            onClick={() => setShowAiDrawer(!showAiDrawer)}
            className="btn btn-secondary text-xs rounded-xl bg-gradient-to-r from-purple-600/10 to-indigo-600/10 text-purple-600 dark:text-purple-400 border-purple-500/30"
          >
            <Bot size={13} /> 🤖 AI Assistant
          </button>
        </div>
      </div>

      {/* Embedded AI Assistant Drawer */}
      {showAiDrawer && (
        <div className="glass-card p-5 border-purple-500/40 space-y-4 shadow-xl animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-purple-500/20 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-purple-600 dark:text-purple-400" />
              <h3 className="text-xs font-black text-slate-900 dark:text-purple-200 uppercase tracking-wider">AI Policy, Catalog & Procurement Assistant</h3>
            </div>
            <button onClick={() => setShowAiDrawer(false)} className="text-slate-400 hover:text-white">
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleAskAiAssistant} className="flex gap-2">
            <input
              type="text"
              className="input-field text-xs rounded-xl flex-1"
              placeholder="Ask about borrowing policies, high-demand acquisitions, or branch inventory distribution..."
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
            />
            <button
              type="submit"
              disabled={isAiLoading}
              className="btn btn-primary text-xs rounded-xl shrink-0"
            >
              {isAiLoading ? 'Analyzing...' : 'Ask AI'}
            </button>
          </form>

          {aiResponse && (
            <div className="p-4 rounded-2xl bg-white dark:bg-[#0b1120] border border-purple-500/30 text-xs text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
              {aiResponse}
            </div>
          )}
        </div>
      )}

      {/* 5. Circulation Analytics & Member Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Circulation Telemetry */}
        <div className="glass-card p-4 sm:p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <RotateCcw size={15} className="text-purple-500" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Circulation & Lending Trends</h2>
            </div>
            <button onClick={() => navigate('circulation')} className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1">
              View Desk <ArrowRight size={11} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Issues</div>
              <div className="text-base font-bold text-purple-600 dark:text-purple-400 mt-0.5">
                {(d.activity || []).reduce((acc, curr) => acc + parseInt(curr.issued || 0, 10), 0)}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Returns</div>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {(d.activity || []).reduce((acc, curr) => acc + parseInt(curr.returned || 0, 10), 0)}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Renewals</div>
              <div className="text-base font-bold text-cyan-600 dark:text-cyan-400 mt-0.5">
                {(d.activity || []).reduce((acc, curr) => acc + parseInt(curr.renewed || 0, 10), 0)}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Holds</div>
              <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {(d.activity || []).reduce((acc, curr) => acc + parseInt(curr.reservations || 0, 10), 0)}
              </div>
            </div>
          </div>
        </div>

        {/* Member Analytics */}
        <div className="glass-card p-4 sm:p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <Users size={15} className="text-cyan-500" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Member Growth & Engagement</h2>
            </div>
            <button onClick={() => navigate('members')} className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1">
              Directory <ArrowRight size={11} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="p-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Active Borrowers</div>
              <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{number(d.members?.summary?.active || 0)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">New This Month</div>
              <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">{number(d.members?.summary?.newThisMonth || 0)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">With Overdues</div>
              <div className="text-base font-bold text-rose-500 mt-0.5">{number(d.members?.summary?.withOverdues || 0)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Inventory Overview & Multi-Branch Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Inventory Copy Status */}
        <div className="glass-card p-4 sm:p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <Layers size={15} className="text-amber-500" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Physical Copy Status Breakdown</h2>
            </div>
            <button onClick={() => navigate('books')} className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1">
              Copies <ArrowRight size={11} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Available</div>
              <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{number(status.available || 0)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-purple-500/10 border border-purple-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Issued</div>
              <div className="text-base font-bold text-purple-600 dark:text-purple-400 mt-0.5">{number(status.issued || 0)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">In Repair</div>
              <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">{number(status.in_repair || 0)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Lost / Damaged</div>
              <div className="text-base font-bold text-rose-600 dark:text-rose-400 mt-0.5">{number((status.lost || 0) + (status.damaged || 0))}</div>
            </div>
          </div>
        </div>

        {/* Branch Performance Comparison */}
        <div className="glass-card p-4 sm:p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <Building2 size={15} className="text-indigo-500" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Branch Performance Comparison</h2>
            </div>
            <button onClick={() => navigate('branches')} className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
              Branches <ArrowRight size={11} />
            </button>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="custom-table text-xs">
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Books</th>
                  <th>Members</th>
                  <th>Active Loans</th>
                  <th>Guests</th>
                </tr>
              </thead>
              <tbody>
                {(d.branches || []).map((b) => (
                  <tr key={b.id}>
                    <td className="font-semibold text-slate-900 dark:text-white">{b.name}</td>
                    <td>{number(b.books)}</td>
                    <td>{number(b.members)}</td>
                    <td><span className="badge badge-purple text-[10px]">{number(b.active_loans)}</span></td>
                    <td>{number(b.guests)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* 7. Alerts Center & Real-Time Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Action Center / Pending Approvals */}
        <div className="glass-card p-4 sm:p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <CheckSquare size={15} className="text-purple-500" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Alerts & Action Center</h2>
            </div>
            <span className="badge badge-warning text-[10px]">Triage Required</span>
          </div>

          <div className="space-y-2">
            {(d.notifications || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">All alerts resolved. Zero pending action items.</div>
            ) : (
              (d.notifications || []).slice(0, 5).map((n, idx) => (
                <div
                  key={idx}
                  onClick={() => navigate(n.href?.replace('/tenant/', '') || 'circulation')}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-purple-500/40 transition flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <AlertTriangle size={14} className="text-amber-500 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</div>
                      <div className="text-[10px] text-slate-500">{n.detail}</div>
                    </div>
                  </div>
                  <ArrowRight size={13} className="text-slate-400" />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Circulation Activity Feed */}
        <div className="glass-card p-4 sm:p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2.5">
            <div className="flex items-center gap-2">
              <Clock size={15} className="text-cyan-500" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">Recent Circulation Activity</h2>
            </div>
            <button onClick={() => navigate('circulation')} className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1">
              Full Log <ArrowRight size={11} />
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
            {(d.transactions || []).slice(0, 6).map((tx, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`badge text-[9px] uppercase ${tx.transaction === 'issue' ? 'badge-purple' : (tx.transaction === 'return' ? 'badge-basic' : 'badge-standard')}`}>
                    {tx.transaction}
                  </span>
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">{tx.book || 'Library Asset'}</span>
                    <span className="text-slate-400 text-[10px] block">by {tx.member || 'Member'}</span>
                  </div>
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  {tx.date ? new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 8. AI Intelligence & Recommendations (Real Backend Analysis) */}
      {d.aiInsights && (
        <div className="glass-card p-4 sm:p-5 rounded-xl border-purple-500/30 space-y-3 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-purple-500/20 pb-2.5">
            <div className="flex items-center gap-2">
              <BrainCircuit size={16} className="text-purple-600 dark:text-purple-400" />
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">LIBRARICORE Intelligence & Demand Forecasts</h2>
            </div>
            <span className="badge badge-purple text-[10px] font-bold">Autonomous Engine</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(d.aiInsights.recommendations || []).map((rec) => (
              <div key={rec.id} className="p-3.5 rounded-xl bg-gradient-to-br from-purple-500/10 via-indigo-500/5 to-purple-500/10 border border-purple-500/20 space-y-1.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-purple-200">{rec.title}</h4>
                  <span className="badge badge-standard text-[9px]">{rec.impact} Priority</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rec.description}</p>
                <button
                  onClick={() => navigate(rec.action.includes('Procurement') ? 'erp' : 'books')}
                  className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 pt-0.5"
                >
                  {rec.action} <ArrowRight size={11} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
