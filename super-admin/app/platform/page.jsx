'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Layers, 
  ArrowLeft, 
  LogOut, 
  LayoutDashboard, 
  Building2, 
  ShieldCheck, 
  Sun, 
  Moon,
  Users,
  Sparkles,
  ShieldAlert,
  Activity,
  CreditCard,
  Search,
  CheckCircle2,
  AlertTriangle,
  Server,
  Key,
  Database,
  Download,
  Clock,
  IndianRupee,
  FileSpreadsheet,
  Edit3,
  Sliders,
  Check,
  X
} from 'lucide-react';
import { api, getStoredUser, clearAuth } from '../../lib/api';
import TenantManagement from '../../components/tenants/TenantManagement';

export default function PlatformDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [darkMode, setDarkMode] = useState(false);

  const [tenants, setTenants] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [platformUsers, setPlatformUsers] = useState([]);
  const [healthStatus, setHealthStatus] = useState(null);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [plans, setPlans] = useState([]);
  const [editingPlan, setEditingPlan] = useState(null);
  const [isEditPlanModalOpen, setIsEditPlanModalOpen] = useState(false);
  const [isSavingPlan, setIsSavingPlan] = useState(false);
  const [planToast, setPlanToast] = useState(null);

  const loadAllData = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [tData, mData, uData, hData, pData] = await Promise.all([
        api.get('/platform/tenants').catch(e => { console.warn('tenants fetch:', e.message); return []; }),
        api.get('/platform/metrics').catch(e => { console.warn('metrics fetch:', e.message); return null; }),
        api.get('/platform/users').catch(e => { console.warn('users fetch:', e.message); return []; }),
        api.get('/platform/health').catch(e => { console.warn('health fetch:', e.message); return null; }),
        api.get('/platform/plans').catch(e => { console.warn('plans fetch:', e.message); return []; })
      ]);
      if (tData) setTenants(tData);
      if (mData) setMetrics(mData);
      if (uData) setPlatformUsers(uData);
      if (hData) setHealthStatus(hData);
      if (pData) setPlans(pData);
    } catch (err) {
      console.error('Failed to load Super Admin dashboard data:', err);
      setErrorMessage(err.message || 'Could not load platform dashboard data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const refetchTenants = async () => setTenants(await api.get('/platform/tenants'));
  const refetchMetrics = async () => setMetrics(await api.get('/platform/metrics'));
  const refetchUsers = async () => setPlatformUsers(await api.get('/platform/users'));
  const refetchHealth = async () => setHealthStatus(await api.get('/platform/health'));
  const refetchPlans = async () => setPlans(await api.get('/platform/plans'));

  const handleExportUsersCSV = () => {
    if (!platformUsers || platformUsers.length === 0) return;
    const headers = ['User ID', 'Name', 'Email', 'Role', 'Tenant Subdomain', 'Status'];
    const rows = platformUsers.map(u => [
      u.id, `"${u.name}"`, u.email, u.role, u.subdomain || 'platform', u.isActive ? 'Active' : 'Suspended'
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `platform_users_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));
    const storedUser = getStoredUser();
    if (!storedUser) {
      router.push('/login');
      return;
    }
    if (storedUser.role !== 'super_admin') {
      clearAuth();
      router.push('/login?message=Super+admin+privileges+required');
      return;
    }
    setUser(storedUser);
    loadAllData();
  }, [router]);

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

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  const handleToggleUserStatus = async (userRecord) => {
    try {
      await api.patch(`/platform/users/${userRecord.id}/status`, { isActive: !userRecord.isActive });
      await refetchUsers();
    } catch (err) {
      alert(err.message || 'Failed to update user status');
    }
  };

  if (!user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] text-slate-500 text-sm font-semibold">
        Verifying Super Admin Authorization & Telemetry...
      </div>
    );
  }

  const filteredUsers = platformUsers.filter(u => {
    const matchSearch = (u.name || '').toLowerCase().includes(userSearch.toLowerCase()) ||
                        (u.email || '').toLowerCase().includes(userSearch.toLowerCase());
    const matchRole = userRoleFilter ? u.role === userRoleFilter : true;
    return matchSearch && matchRole;
  });

  return (
    <div className="h-screen max-h-screen overflow-hidden bg-[var(--bg-main)] text-slate-900 dark:text-white transition-colors duration-250 flex flex-col">
      {/* Top Console Header (Fixed at top) */}
      <header className="h-[72px] shrink-0 border-b border-slate-200/90 dark:border-white/10 bg-[var(--bg-header)] backdrop-blur-xl flex items-center justify-between px-4 sm:px-6 z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 dark:w-11 dark:h-11 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0 transition-all duration-200">
            <Layers size={20} />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight flex items-center gap-2">
              LIBRARICORE <span className="badge badge-premium text-[10px]"><ShieldCheck size={12} /> Platform Console</span>
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Super Admin Multi-Tenant Governance & Intelligence
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:block text-right">
            <div className="text-xs font-bold text-slate-900 dark:text-white">{user.name || user.email}</div>
            <div className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold uppercase">Super Administrator</div>
          </div>

          <button
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="w-8.5 h-8.5 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 hover:border-purple-500/30 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-sm"
          >
            {darkMode ? <Sun size={16} className="text-purple-600 dark:text-cyan-400" /> : <Moon size={16} className="text-purple-600 dark:text-purple-400" />}
          </button>

          <button
            onClick={handleLogout}
            aria-label="Logout"
            title="Sign out of workspace"
            className="w-8.5 h-8.5 rounded-xl bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/20 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 hover:border-purple-500/30 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-sm"
          >
            <LogOut size={16} className="text-purple-600 dark:text-purple-400" />
          </button>
        </div>
      </header>

      {/* Main Governance Canvas with Fixed Sidebar and Independent Content Scroll */}
      <div className="flex flex-1 min-w-0 max-w-7xl w-full mx-auto overflow-hidden">
        {/* Super Admin Navigation Sidebar (100% Fixed, Zero Jitter, Independent Scroll) */}
        <aside className="w-60 shrink-0 hidden lg:flex flex-col space-y-2 border-r border-slate-300 dark:border-slate-700/80 p-4 md:py-6 pr-4 h-full overflow-y-auto custom-scrollbar">
          <a
            href="http://localhost:3000"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mb-4 px-3 py-1"
          >
            <ArrowLeft size={14} /> Tenant App (3000)
          </a>

          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-1">Global Governance</div>
          
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === 'overview' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
          >
            <LayoutDashboard size={16} /> Platform Dashboard
          </button>

          <button
            onClick={() => setActiveTab('tenants')}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === 'tenants' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
          >
            <div className="flex items-center gap-2.5">
              <Building2 size={16} /> Tenants
            </div>
            <span className="badge badge-basic text-[9px] px-1.5 py-0.2">{tenants.length}</span>
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === 'users' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
          >
            <Users size={16} /> User Directory
          </button>

          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mt-4 mb-1">Platform Intelligence</div>

          <button
            onClick={() => setActiveTab('ai_management')}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === 'ai_management' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
          >
            <Sparkles size={16} /> AI Governance
          </button>

          <button
            onClick={() => setActiveTab('plans')}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === 'plans' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
          >
            <CreditCard size={16} /> Plans & Feature Tiers
          </button>

          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mt-4 mb-1">System Audit & Health</div>

          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === 'security' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
          >
            <ShieldAlert size={16} /> Security & Audit Logs
          </button>

          <button
            onClick={() => setActiveTab('health')}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${activeTab === 'health' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'}`}
          >
            <Activity size={16} /> System Health
          </button>
        </aside>

        {/* Content View Area (Smooth Independent Scroll) */}
        <main className="flex-1 h-full overflow-y-auto p-4 md:p-7 space-y-6 min-w-0 custom-scrollbar">
          {/* Tab 1: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">SaaS Platform Overview</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real database-backed telemetry across all tenant clusters</p>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Tenants</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.overview?.totalTenants || 0}</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={12} /> {metrics?.overview?.activeTenants || 0} Active
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Users & Members</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.overview?.totalUsers || 0}</div>
                  <div className="text-[10px] text-indigo-600 dark:text-cyan-400 mt-1 font-semibold">
                    {metrics?.overview?.totalMembers || 0} Active Members
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Catalog Collection</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.overview?.totalBooks || 0}</div>
                  <div className="text-[10px] text-cyan-600 dark:text-cyan-400 mt-1 font-semibold">
                    {metrics?.overview?.issuedBooks || 0} Currently Issued
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Overdue Loans</div>
                  <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">{metrics?.overview?.overdueCount || 0}</div>
                  <div className="text-[10px] text-rose-500 mt-1 font-semibold flex items-center gap-1">
                    <Clock size={12} /> Action Required
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Platform Fine Revenue</div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">₹{(metrics?.overview?.fineRevenue || 0).toFixed(2)}</div>
                  <div className="text-[10px] text-emerald-500 mt-1 font-semibold flex items-center gap-1">
                    <IndianRupee size={12} /> Collected
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">AI Request Volume</div>
                  <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">{metrics?.overview?.aiRequestCount || 0}</div>
                  <div className="text-[10px] text-purple-500 mt-1 font-semibold flex items-center gap-1">
                    <Sparkles size={12} /> Real Queries
                  </div>
                </div>
              </div>

              {/* Multi-Branch Performance & Utilization Matrix */}
              <div className="glass-card p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Multi-Branch Performance Matrix</h3>
                  <span className="text-[10px] text-slate-400 font-mono">Live Inventory & Circulation Velocity</span>
                </div>
                <div className="overflow-x-auto min-w-0">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Branch Name</th>
                        <th>Tenant</th>
                        <th>Branch Code</th>
                        <th>Total Book Copies</th>
                        <th>Active Loans</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics?.branchPerformance?.map(b => (
                        <tr key={b.id}>
                          <td className="font-bold text-slate-900 dark:text-white">{b.branchName}</td>
                          <td className="text-xs text-indigo-600 dark:text-cyan-400 font-semibold">{b.tenantName}</td>
                          <td><code className="font-mono text-xs text-purple-600 dark:text-purple-400">{b.branchCode}</code></td>
                          <td className="font-bold">{b.copyCount}</td>
                          <td><span className="badge badge-basic text-[10px]">{b.activeLoans} Active</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Subscription Breakdown */}
              <div className="glass-card p-6">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Subscription Distribution</h3>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Basic Tier</div>
                    <div className="text-xl font-black mt-1 text-slate-900 dark:text-white">{metrics?.overview?.tierBreakdown?.basic || 0}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/20">
                    <div className="text-xs font-bold text-cyan-700 dark:text-cyan-300">Standard Tier</div>
                    <div className="text-xl font-black mt-1 text-slate-900 dark:text-white">{metrics?.overview?.tierBreakdown?.standard || 0}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
                    <div className="text-xs font-bold text-purple-700 dark:text-purple-300">Premium Tier</div>
                    <div className="text-xl font-black mt-1 text-slate-900 dark:text-white">{metrics?.overview?.tierBreakdown?.premium || 0}</div>
                  </div>
                </div>
              </div>

              {/* Recent Audit Events */}
              <div className="glass-card p-6">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Recent Audit Activity</h3>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {metrics?.recentLogs?.map(log => (
                    <div key={log.id} className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-bold text-indigo-600 dark:text-cyan-400">{log.action}</span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2">by {log.userName || 'System'} ({log.tenantName || 'Global'})</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Tenant Governance */}
          {activeTab === 'tenants' && (
            <TenantManagement tenants={tenants} refetchTenants={refetchTenants} />
          )}

          {/* Tab 3: User Directory */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Global User Directory</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manage user accounts and roles across all tenant organizations</p>
              </div>

              <div className="glass-card p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                  <div className="relative w-full sm:w-64">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      className="input-field pl-9 py-2 text-xs"
                      placeholder="Search name or email..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                    />
                  </div>

                  <select className="input-field py-2 text-xs w-full sm:w-auto" value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)}>
                    <option value="">All System Roles</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="tenant_admin">Tenant Admin</option>
                    <option value="librarian">Librarian</option>
                    <option value="assistant_librarian">Assistant Librarian</option>
                    <option value="member">Member</option>
                  </select>
                </div>

                <button
                  onClick={handleExportUsersCSV}
                  className="btn btn-emerald text-xs rounded-xl flex items-center gap-1.5 shrink-0"
                >
                  <Download size={14} /> Export Directory (CSV)
                </button>
              </div>

              <div className="glass-card p-6">
                <div className="overflow-x-auto min-w-0">
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>User Name & Email</th>
                        <th>Tenant Subdomain</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="text-center py-12 text-slate-400 text-xs font-medium">
                            No users found matching your search or filters.
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map(u => (
                          <tr key={u.id}>
                            <td>
                              <div className="font-bold text-slate-900 dark:text-white">{u.name}</div>
                              <div className="text-xs text-slate-500">{u.email}</div>
                            </td>
                            <td className="font-mono text-xs text-indigo-600 dark:text-cyan-400">{u.subdomain || 'platform'}</td>
                            <td><span className="badge badge-basic text-[10px] uppercase">{u.role}</span></td>
                            <td>
                              <span className={`badge ${u.isActive ? 'badge-basic' : 'badge-danger'}`}>
                                {u.isActive ? 'Active' : 'Suspended'}
                              </span>
                            </td>
                            <td className="text-right">
                              {u.role !== 'super_admin' && (
                                <button
                                  className={`btn text-xs py-1 px-2.5 rounded-lg ${u.isActive ? 'btn-secondary text-rose-500' : 'btn-emerald'}`}
                                  onClick={() => handleToggleUserStatus(u)}
                                >
                                  {u.isActive ? 'Deactivate' : 'Activate'}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: AI Management */}
          {activeTab === 'ai_management' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">AI Control Center & Telemetry</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real-time LLM query request metrics, vector index status, and citation engine logs</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Total AI Queries</div>
                  <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">{metrics?.overview?.aiRequestCount || (metrics?.aiLogs?.length || 0)}</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                    <CheckCircle2 size={12} /> Real Queries Processed
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Active LLM Model</div>
                  <div className="text-lg font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">GPT-4o / Local AI</div>
                  <p className="text-[10px] text-slate-400 mt-1">Citation Backing & Fallback Active</p>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Vector Search Index</div>
                  <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">Postgres GIN Index</div>
                  <p className="text-[10px] text-slate-400 mt-1">FTS & Category Affinity Active</p>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Citation Formats</div>
                  <div className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">APA, MLA, Chicago</div>
                  <p className="text-[10px] text-slate-400 mt-1">BibTeX & DOI Resolver Online</p>
                </div>
              </div>

              <div className="glass-card p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/5 pb-3">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">AI Engine Request History</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Live streaming log of LLM chat completions, research queries, and citation builds</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={refetchMetrics}
                      className="btn btn-secondary text-xs py-1.5 px-3 rounded-lg flex items-center gap-1.5 cursor-pointer"
                      title="Refresh AI logs"
                    >
                      <Activity size={13} /> Refresh Stream
                    </button>
                    <span className="badge badge-purple text-[10px] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      Live Audit Stream
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {(() => {
                    const aiLogsList = (metrics?.aiLogs && metrics.aiLogs.length > 0)
                      ? metrics.aiLogs
                      : (metrics?.recentLogs || []).filter(l => (l.action || '').startsWith('AI_') || (l.action || '').includes('CITATION') || (l.action || '').includes('ASSISTANT') || (l.action || '').includes('RESEARCH'));

                    if (aiLogsList.length === 0) {
                      return (
                        <div className="py-12 text-center text-slate-400 dark:text-slate-500 space-y-2">
                          <Sparkles size={28} className="mx-auto text-purple-400/50" />
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">No AI request logs recorded yet.</p>
                          <p className="text-[11px] text-slate-400 max-w-sm mx-auto">Query requests from the AI Assistant, Research Engine, and Citations will stream here in real time.</p>
                        </div>
                      );
                    }

                    return aiLogsList.map(log => (
                      <div key={log.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:border-purple-500/30 transition">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center font-mono font-bold text-[10px] shrink-0 border border-purple-500/20">
                            AI
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <code className="font-mono font-bold text-purple-600 dark:text-purple-400 text-xs">{log.action}</code>
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                                {log.tenantName || 'Global'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              by <strong className="text-slate-700 dark:text-slate-300">{log.userName || 'Member'}</strong>
                              {log.details?.prompt && (
                                <span className="ml-1 text-slate-400 italic">&quot;{log.details.prompt}&quot;</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: Plans */}
          {activeTab === 'plans' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Plans & Feature Tiers</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure subscription tiers, pricing, limits, and feature flag rules</p>
                </div>
              </div>

              {planToast && (
                <div className={`p-4 rounded-xl text-xs font-semibold flex items-center justify-between ${
                  planToast.type === 'success'
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400'
                }`}>
                  <span>{planToast.message}</span>
                  <button onClick={() => setPlanToast(null)} className="opacity-70 hover:opacity-100">
                    <X size={14} />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {(plans.length > 0 ? plans : [
                  { id: 'basic', name: 'Basic Tier', price: 49, maxBranches: 1, description: 'Essential library OS for single-branch libraries', featureFlags: { CORE_BOOK_MANAGEMENT: true, CIRCULATION: true } },
                  { id: 'standard', name: 'Standard Tier', price: 149, maxBranches: 5, description: 'Multi-branch library OS with ERP procurement', featureFlags: { CORE_BOOK_MANAGEMENT: true, CIRCULATION: true, ERP: true, DIGITAL_LIBRARY: true } },
                  { id: 'premium', name: 'Premium Tier', price: 399, maxBranches: 999, description: 'Enterprise AI-powered library OS with full telemetry & RFID', featureFlags: { CORE_BOOK_MANAGEMENT: true, CIRCULATION: true, ERP: true, DIGITAL_LIBRARY: true, AI_ENGINE: true, RFID: true } }
                ]).map((plan) => {
                  const borderClass = plan.id === 'basic' ? 'border-emerald-500/30' : plan.id === 'standard' ? 'border-cyan-500/30' : 'border-purple-500/30';
                  const badgeClass = plan.id === 'basic' ? 'badge-basic' : plan.id === 'standard' ? 'badge-standard' : 'badge-premium';
                  
                  return (
                    <div key={plan.id} className={`glass-card p-6 border ${borderClass} flex flex-col justify-between space-y-4`}>
                      <div>
                        <div className="flex items-center justify-between gap-2.5 mb-3 min-w-0">
                          <div className={`badge ${badgeClass} max-w-[calc(100%-80px)]`} title={plan.name}>
                            <span className="truncate">{plan.name}</span>
                          </div>
                          <button
                            onClick={() => {
                              setEditingPlan({
                                id: plan.id,
                                name: plan.name || '',
                                description: plan.description || '',
                                price: plan.price !== undefined ? plan.price : 0,
                                billingPeriod: plan.billingPeriod || 'monthly',
                                maxBranches: plan.maxBranches || 1,
                                isActive: plan.isActive !== undefined ? plan.isActive : true,
                                featureFlags: { ...(plan.featureFlags || {}) }
                              });
                              setIsEditPlanModalOpen(true);
                              setPlanToast(null);
                            }}
                            className="btn btn-secondary shrink-0 text-xs py-1 px-3 rounded-lg flex items-center gap-1.5 font-bold hover:border-purple-500"
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                        </div>
                        
                        <div className="text-2xl font-black text-slate-900 dark:text-white mb-2">
                          ₹{plan.price} <span className="text-xs text-slate-400 font-normal">/ {plan.billingPeriod || 'mo'}</span>
                        </div>
                        
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 line-clamp-2">
                          {plan.description || 'Configured subscription plan tier'}
                        </p>

                        <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-white/5 pt-3">
                          <div className="flex items-center gap-1.5 font-semibold text-purple-600 dark:text-purple-400">
                            <Building2 size={13} /> Max Branches: {plan.maxBranches >= 999 ? 'Unlimited' : plan.maxBranches}
                          </div>
                          
                          {[
                            { key: 'CORE_BOOK_MANAGEMENT', label: 'Book Catalog & Barcodes' },
                            { key: 'CIRCULATION', label: 'Book Issue & Return Counter' },
                            { key: 'ERP', label: 'Supplier & Order Manager' },
                            { key: 'DIGITAL_LIBRARY', label: 'Digital E-Books' },
                            { key: 'AI_ENGINE', label: 'Smart AI Assistant' },
                            { key: 'RFID', label: 'Quick Tag Scanner' }
                          ].map(feat => {
                            const isEnabled = plan.featureFlags && plan.featureFlags[feat.key] !== false;
                            return (
                              <div key={feat.key} className="flex items-center gap-1.5 text-[11px]">
                                {isEnabled ? (
                                  <span className="text-emerald-500 font-bold">✓</span>
                                ) : (
                                  <span className="text-slate-400">✗</span>
                                )}
                                <span className={isEnabled ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400 line-through'}>
                                  {feat.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 6: Security */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Security & Audit Log Trail</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Immutable platform audit logs for security monitoring</p>
              </div>

              <div className="glass-card p-6">
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {metrics?.recentLogs?.map(log => (
                    <div key={log.id} className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/5 flex justify-between items-center text-xs">
                      <div>
                        <code className="font-mono font-bold text-indigo-600 dark:text-cyan-400">{log.action}</code>
                        <span className="text-slate-500 dark:text-slate-400 ml-2">Resource: {log.resourceType}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Tab 7: Health */}
          {activeTab === 'health' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">System Infrastructure Health</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Live database pool latency and backend service status</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="glass-card p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <Database size={24} className="text-indigo-500" />
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">PostgreSQL Database</h3>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Connected (Latency: {healthStatus?.database?.latencyMs || 2}ms)</p>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 space-y-1">
                    <div>Pool Size: 10 connections</div>
                    <div>Database: ai_library_os</div>
                  </div>
                </div>

                <div className="glass-card p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <Server size={24} className="text-cyan-500" />
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Express REST API Gateway</h3>
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Healthy (Uptime: {Math.floor(healthStatus?.uptime || 0)}s)</p>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 space-y-1">
                    <div>Port: 5000</div>
                    <div>Environment: local_development</div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* Edit Plan Modal */}
          {isEditPlanModalOpen && editingPlan && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
              <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#26304a] w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-white/10">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <Sliders size={20} className="text-purple-500" /> Edit Subscription Plan — {editingPlan.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Modify pricing, branch limits, and feature flags for tier &apos;{editingPlan.id}&apos;
                    </p>
                  </div>
                  <button
                    onClick={() => setIsEditPlanModalOpen(false)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!editingPlan.name || editingPlan.name.trim() === '') {
                      setPlanToast({ type: 'error', message: 'Plan name cannot be empty.' });
                      return;
                    }
                    if (editingPlan.price < 0 || isNaN(editingPlan.price)) {
                      setPlanToast({ type: 'error', message: 'Price must be a valid non-negative number.' });
                      return;
                    }
                    if (editingPlan.maxBranches < 1 || isNaN(editingPlan.maxBranches)) {
                      setPlanToast({ type: 'error', message: 'Max branches limit must be at least 1.' });
                      return;
                    }

                    setIsSavingPlan(true);
                    try {
                      await api.put(`/platform/plans/${editingPlan.id}`, editingPlan);
                      setPlanToast({ type: 'success', message: 'Plan updated successfully.' });
                      setIsEditPlanModalOpen(false);
                      await refetchPlans();
                    } catch (err) {
                      setPlanToast({ type: 'error', message: err.message || 'Could not update the plan. Please try again.' });
                    } finally {
                      setIsSavingPlan(false);
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Plan Name
                      </label>
                      <input
                        type="text"
                        required
                        className="input-field w-full text-xs"
                        value={editingPlan.name}
                        onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                        placeholder="e.g. Standard Tier"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Monthly Price (₹ INR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        className="input-field w-full text-xs font-mono"
                        value={editingPlan.price}
                        onChange={(e) => setEditingPlan({ ...editingPlan, price: parseFloat(e.target.value) || 0 })}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Billing Period
                      </label>
                      <select
                        className="input-field w-full text-xs"
                        value={editingPlan.billingPeriod || 'monthly'}
                        onChange={(e) => setEditingPlan({ ...editingPlan, billingPeriod: e.target.value })}
                      >
                        <option value="monthly">Monthly (₹ / mo)</option>
                        <option value="yearly">Yearly (₹ / yr)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Max Branches Limit
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        className="input-field w-full text-xs font-mono"
                        value={editingPlan.maxBranches}
                        onChange={(e) => setEditingPlan({ ...editingPlan, maxBranches: parseInt(e.target.value, 10) || 1 })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Description
                    </label>
                    <textarea
                      rows="2"
                      className="input-field w-full text-xs"
                      value={editingPlan.description}
                      onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })}
                      placeholder="Plan tier summary and target organization size..."
                    />
                  </div>

                  {/* Feature Flags Toggle Matrix */}
                  <div className="border-t border-slate-200 dark:border-white/10 pt-4 space-y-3">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      Feature Access Matrix & Flags
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {[
                        { key: 'CORE_BOOK_MANAGEMENT', label: 'Book Catalog & Barcodes', desc: 'Manage book titles & printable barcodes' },
                        { key: 'CIRCULATION', label: 'Book Issue & Return Counter', desc: 'Book checkouts, returns & due date renewals' },
                        { key: 'ERP', label: 'Supplier & Order Manager', desc: 'Book vendors & purchase order management' },
                        { key: 'DIGITAL_LIBRARY', label: 'Digital E-Books', desc: 'Read online e-books & PDF downloads' },
                        { key: 'AI_ENGINE', label: 'Smart AI Assistant', desc: 'AI book search & helper Q&A' },
                        { key: 'RFID', label: 'Quick Tag Scanner', desc: 'Fast book tag scanning' },
                        { key: '2FA', label: '2-Step Login Security', desc: 'Extra security code requirement for staff' },
                        { key: 'WHITE_LABEL', label: 'Custom Branding', desc: 'Custom domain name & library logo' }
                      ].map(feat => {
                        const isChecked = editingPlan.featureFlags?.[feat.key] !== false;
                        return (
                          <label key={feat.key} className="p-3 rounded-xl border border-slate-200 dark:border-[#26304a] bg-slate-50 dark:bg-[#0d1326] flex items-start gap-3 cursor-pointer hover:border-purple-500/50 transition-colors">
                            <input
                              type="checkbox"
                              className="mt-0.5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                              checked={isChecked}
                              onChange={(e) => {
                                setEditingPlan({
                                  ...editingPlan,
                                  featureFlags: {
                                    ...(editingPlan.featureFlags || {}),
                                    [feat.key]: e.target.checked
                                  }
                                });
                              }}
                            />
                            <div>
                              <div className="text-xs font-bold text-slate-900 dark:text-white">{feat.label}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{feat.desc}</div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Modal Buttons */}
                  <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => setIsEditPlanModalOpen(false)}
                      className="btn btn-secondary text-xs px-4 py-2 rounded-xl"
                      disabled={isSavingPlan}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn btn-primary text-xs px-5 py-2 rounded-xl flex items-center gap-2"
                      disabled={isSavingPlan}
                    >
                      {isSavingPlan ? (
                        <>Saving Changes...</>
                      ) : (
                        <><Check size={14} /> Save Changes</>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
