'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { hasPlanFeature } from '../lib/rbac-config';

import DashboardHeader from './dashboard/DashboardHeader';
import DashboardKpiCards from './dashboard/DashboardKpiCards';
import DashboardQuickActions from './dashboard/DashboardQuickActions';
import DashboardCirculationAnalytics from './dashboard/DashboardCirculationAnalytics';
import DashboardMembershipAnalytics from './dashboard/DashboardMembershipAnalytics';
import DashboardInventoryOverview from './dashboard/DashboardInventoryOverview';
import DashboardAlertsPanel from './dashboard/DashboardAlertsPanel';
import DashboardMultiBranchOverview from './dashboard/DashboardMultiBranchOverview';
import DashboardStaffOverview from './dashboard/DashboardStaffOverview';
import DashboardFinancialSummary from './dashboard/DashboardFinancialSummary';
import DashboardErpSummary from './dashboard/DashboardErpSummary';
import DashboardAiInsights from './dashboard/DashboardAiInsights';
import DashboardRecentActivity from './dashboard/DashboardRecentActivity';
import DashboardAiDrawer from './dashboard/DashboardAiDrawer';
import DashboardLibrarianShelfTelemetry from './dashboard/DashboardLibrarianShelfTelemetry';
import DashboardAssistantTodayOperations from './dashboard/DashboardAssistantTodayOperations';
import DashboardAssistantDueAndOverdue from './dashboard/DashboardAssistantDueAndOverdue';
import DashboardAssistantReservations from './dashboard/DashboardAssistantReservations';

export default function DashboardModule({
  user,
  activeTenant,
  activeRole,
  onNavigate,
  setActiveTab
}) {
  const { activeBranchId, setActiveBranchId, refetchBranches } = useBranch();
  const [data, setData] = useState(null);
  const [range, setRange] = useState('30d');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentDateTime, setCurrentDateTime] = useState(null);

  const normRole = (activeRole || user?.role || 'tenant_admin').toLowerCase();
  const isAssistantLibrarian = normRole === 'assistant_librarian';
  const isLibrarian = normRole === 'librarian';
  const isAdmin = normRole === 'tenant_admin' || normRole === 'super_admin';

  const tier = (activeTenant?.tier || user?.subscription_tier || user?.tier || 'basic').toLowerCase();
  const isAiAllowed = hasPlanFeature(tier, 'AI_ENGINE');
  const isErpAllowed = hasPlanFeature(tier, 'ERP');
  const isMultiBranchAllowed = hasPlanFeature(tier, 'MULTI_BRANCH');

  // Real-time Clock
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

  const navigate = onNavigate || setActiveTab || (() => {});

  // AI Assistant Drawer state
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
      const res = await api.get(`/dashboard?range=${range}${branchParam}`);
      setData(res);
    } catch (err) {
      if (err?.message?.includes('branch does not exist') || err?.code === 'FORBIDDEN_BRANCH_ACCESS') {
        if (setActiveBranchId) setActiveBranchId('');
        try {
          const fallbackRes = await api.get(`/dashboard?range=${range}`);
          setData(fallbackRes);
          return;
        } catch (fallbackErr) {
          setError(fallbackErr?.message || 'Unable to load dashboard intelligence.');
        }
      } else {
        setError(err?.message || 'Unable to load dashboard intelligence.');
      }
    } finally {
      setLoading(false);
    }
  }, [range, activeBranchId, setActiveBranchId]);

  useEffect(() => {
    load();
  }, [load]);

  // Loading skeleton state
  if (loading && !data) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="h-20 rounded-2xl skeleton-shimmer" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 rounded-2xl skeleton-shimmer" />
          <div className="h-80 rounded-2xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  // Error state
  if (error && !data) {
    return (
      <div className="glass-card p-8 text-center border-rose-500/30 max-w-md mx-auto my-12 rounded-2xl">
        <AlertTriangle size={32} className="mx-auto text-rose-500 mb-3" />
        <h3 className="text-base font-bold text-slate-900 dark:text-white">Unable to Load Dashboard</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">{error}</p>
        <button
          className="btn btn-primary text-xs"
          onClick={async () => {
            if (setActiveBranchId) setActiveBranchId('');
            if (refetchBranches) await refetchBranches();
            load();
          }}
        >
          <RefreshCw size={14} /> Retry Load
        </button>
      </div>
    );
  }

  const o = data?.overview || {};
  const d = data || {};

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Dashboard Header: Title, Branch Badge, Global Search, Live Clock & Refresh */}
      <DashboardHeader
        isAdmin={isAdmin}
        activeRole={normRole}
        user={user}
        currentDateTime={currentDateTime}
        formattedDate={formattedDate}
        formattedTime={formattedTime}
        range={range}
        setRange={setRange}
        load={load}
        loading={loading}
      />

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={load} className="font-bold underline">Retry</button>
        </div>
      )}

      {/* 2. Compact, Operational KPI Cards */}
      <DashboardKpiCards
        overview={o}
        activeRole={normRole}
        user={user}
        navigate={navigate}
        loading={loading}
      />

      {/* 3. Quick Actions Toolbar */}
      <DashboardQuickActions
        navigate={navigate}
        activeRole={normRole}
        user={user}
        tier={tier}
        onOpenAiAssistant={() => setShowAiDrawer(true)}
      />

      {/* 4. Assistant Librarian Dedicated Operational Panels */}
      {isAssistantLibrarian ? (
        <>
          {/* Today's Library Operations */}
          <DashboardAssistantTodayOperations
            operations={d.todayOperations || []}
            navigate={navigate}
            loading={loading}
          />

          {/* Due Today & Overdue Books Monitor */}
          <DashboardAssistantDueAndOverdue
            dueToday={d.dueToday || []}
            overdueList={d.overdueList || []}
            navigate={navigate}
            loading={loading}
            onRefresh={load}
          />

          {/* Reservations & Holds Queue + Recent Branch Activity Stream */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <DashboardAssistantReservations
              reservations={d.reservationsQueue || d.reservations || []}
              navigate={navigate}
              loading={loading}
              onRefresh={load}
            />
            <DashboardRecentActivity
              transactions={d.transactions || []}
              navigate={navigate}
              activeRole={normRole}
            />
          </div>
        </>
      ) : isLibrarian ? (
        /* 5. Complete Production-Ready Librarian Operations Workspace */
        <>
          {/* Today's Library Operations */}
          <DashboardAssistantTodayOperations
            operations={d.todayOperations || []}
            navigate={navigate}
            loading={loading}
          />

          {/* Circulation Overview & Operational Alerts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardCirculationAnalytics
              activity={d.activity}
              range={range}
              setRange={setRange}
              loading={loading}
              navigate={navigate}
            />
            <DashboardAlertsPanel
              alerts={d.notifications || []}
              navigate={navigate}
              activeRole={normRole}
              user={user}
            />
          </div>

          {/* Due Today & Overdue Books Monitor */}
          <DashboardAssistantDueAndOverdue
            dueToday={d.dueToday || []}
            overdueList={d.overdueList || []}
            navigate={navigate}
            loading={loading}
            onRefresh={load}
          />

          {/* Reservations & Holds Queue + Recent Branch Activity Stream */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <DashboardAssistantReservations
              reservations={d.reservationsQueue || d.reservations || []}
              navigate={navigate}
              loading={loading}
              onRefresh={load}
            />
            <DashboardRecentActivity
              transactions={d.transactions || []}
              navigate={navigate}
              activeRole={normRole}
            />
          </div>

          {/* Collection Classification & Catalog Overview with Popular Titles */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardLibrarianShelfTelemetry
              categories={d.categories || []}
              inventory={d.inventory || {}}
              overview={o}
              popular={d.popular || []}
              navigate={navigate}
            />
            <DashboardInventoryOverview
              overview={o}
              inventory={d.inventory || {}}
              popular={d.popular || []}
              navigate={navigate}
            />
          </div>

          {/* Member Activity & Staff / Assistant Librarian Operations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardMembershipAnalytics
              membersData={d.members || {}}
              navigate={navigate}
            />
            <DashboardStaffOverview
              staffData={d.staff || {}}
              navigate={navigate}
            />
          </div>
        </>
      ) : (
        /* 6. Tenant Admin & Super Admin Complete Multi-Branch / ERP Workspace */
        <>
          {/* Circulation Analytics & Membership Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardCirculationAnalytics
              activity={d.activity}
              range={range}
              setRange={setRange}
              loading={loading}
              navigate={navigate}
            />
            <DashboardMembershipAnalytics
              membersData={d.members || {}}
              navigate={navigate}
            />
          </div>

          {/* Inventory Overview & Alerts Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DashboardInventoryOverview
              overview={o}
              inventory={d.inventory || {}}
              popular={d.popular || []}
              navigate={navigate}
            />
            <DashboardAlertsPanel
              alerts={d.notifications || []}
              navigate={navigate}
              activeRole={normRole}
              user={user}
            />
          </div>

          {/* Multi-Branch Network Overview & Staff Overview (Admins only) */}
          {isMultiBranchAllowed ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <DashboardMultiBranchOverview
                branches={d.branches || []}
                navigate={navigate}
              />
              <DashboardStaffOverview
                staffData={d.staff || {}}
                navigate={navigate}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              <DashboardStaffOverview
                staffData={d.staff || {}}
                navigate={navigate}
              />
            </div>
          )}

          {/* Financial Summary & ERP Summary (Tenant Admins only) */}
          {isErpAllowed ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <DashboardFinancialSummary
                finance={d.finance || {}}
                navigate={navigate}
              />
              <DashboardErpSummary
                erp={d.erp || {}}
                overview={o}
                navigate={navigate}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              <DashboardFinancialSummary
                finance={d.finance || {}}
                navigate={navigate}
              />
            </div>
          )}

          {/* AI Intelligence Insights & Recent Activity Stream */}
          {isAiAllowed ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <DashboardAiInsights
                insights={d.aiInsights || {}}
                navigate={navigate}
                onOpenAiDrawer={() => setShowAiDrawer(true)}
                activeRole={normRole}
                user={user}
              />
              <DashboardRecentActivity
                transactions={d.transactions || []}
                navigate={navigate}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 items-start">
              <DashboardRecentActivity
                transactions={d.transactions || []}
                navigate={navigate}
              />
            </div>
          )}
        </>
      )}

      {/* Embedded AI Assistant Drawer (Premium Plan Only) */}
      {isAiAllowed && (
        <DashboardAiDrawer
          showAiDrawer={showAiDrawer}
          setShowAiDrawer={setShowAiDrawer}
          handleAskAiAssistant={handleAskAiAssistant}
          aiQuery={aiQuery}
          setAiQuery={setAiQuery}
          isAiLoading={isAiLoading}
          aiResponse={aiResponse}
        />
      )}
    </div>
  );
}
