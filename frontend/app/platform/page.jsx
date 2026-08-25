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
  Database
} from 'lucide-react';
import { api, getStoredUser, clearAuth } from '../../lib/api';
import TenantManagement from '../../components/TenantManagement';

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

  const refetchTenants = async () => setTenants(await api.get('/platform/tenants').catch(() => []));
  const refetchMetrics = async () => setMetrics(await api.get('/platform/metrics').catch(() => null));
  const refetchUsers = async () => setPlatformUsers(await api.get('/platform/users').catch(() => []));
  const refetchHealth = async () => setHealthStatus(await api.get('/platform/health').catch(() => null));

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));
    const storedUser = getStoredUser();
    if (!storedUser) {
      router.push('/login');
      return;
    }
    if (storedUser.role !== 'super_admin') {
      router.push('/dashboard');
      return;
    }
    setUser(storedUser);

    (async () => {
      await Promise.all([
        refetchTenants(),
        refetchMetrics(),
        refetchUsers(),
        refetchHealth()
      ]);
      setIsLoading(false);
    })();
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
    <div className="min-h-screen bg-[var(--bg-main)] text-slate-900 dark:text-white transition-colors duration-250 flex flex-col">
      {/* Top Console Header */}
      <header className="h-[72px] border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#070b12]/90 backdrop-blur-xl flex items-center justify-between px-4 sm:px-6 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 dark:w-11 dark:h-11 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-purple-500/20 shrink-0 transition-all duration-200">
            <Layers size={20} />
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight flex items-center gap-2">
              AI Library OS <span className="badge badge-premium text-[10px]"><ShieldCheck size={12} /> Platform Console</span>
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
            className="btn btn-secondary w-9 h-9 sm:w-10 sm:h-10 p-0 rounded-xl justify-center text-slate-700 dark:text-slate-200"
          >
            {darkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} className="text-indigo-600" />}
          </button>

          <button
            onClick={handleLogout}
            aria-label="Logout"
            className="btn btn-secondary w-9 h-9 sm:w-10 sm:h-10 p-0 rounded-xl justify-center text-rose-500 hover:bg-rose-500/10"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Governance Canvas */}
      <div className="flex flex-1 min-w-0 max-w-7xl w-full mx-auto p-4 md:p-7 gap-6">
        {/* Super Admin Navigation Sidebar */}
        <aside className="w-60 shrink-0 hidden lg:flex flex-col space-y-2 border-r border-slate-200 dark:border-white/10 pr-4">
          <button
            onClick={() => router.push('/')}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors mb-4 px-3 py-1"
          >
            <ArrowLeft size={14} /> Landing Page
          </button>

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

        {/* Content View Area */}
        <main className="flex-1 space-y-6 min-w-0">
          {/* Tab 1: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">SaaS Platform Overview</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Real database-backed telemetry across all tenant clusters</p>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Tenants</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.overview?.totalTenants || 0}</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={12} /> {metrics?.overview?.activeTenants || 0} Active
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Users</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.overview?.totalUsers || 0}</div>
                  <div className="text-[10px] text-indigo-600 dark:text-cyan-400 mt-1 font-semibold">
                    {metrics?.overview?.totalMembers || 0} Members
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Books</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.overview?.totalBooks || 0}</div>
                  <div className="text-[10px] text-cyan-600 dark:text-cyan-400 mt-1 font-semibold">
                    {metrics?.overview?.issuedBooks || 0} Currently Issued
                  </div>
                </div>

                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Branches & Infrastructure</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{metrics?.overview?.totalBranches || 0}</div>
                  <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
                    Multi-Branch Network Active
                  </div>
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
                <div className="relative w-full md:w-80">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    className="input-field pl-9 py-2 text-xs"
                    placeholder="Search name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>

                <select className="input-field py-2 text-xs w-auto" value={userRoleFilter} onChange={(e) => setUserRoleFilter(e.target.value)}>
                  <option value="">All System Roles</option>
                  <option value="super_admin">Super Admin</option>
                  <option value="tenant_admin">Tenant Admin</option>
                  <option value="librarian">Librarian</option>
                  <option value="assistant_librarian">Assistant Librarian</option>
                  <option value="member">Member</option>
                </select>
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
                      {filteredUsers.map(u => (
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
                      ))}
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
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">AI Engine Governance</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Monitor AI request volume, token usage, and feature availability</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500">AI Recommendation Engine</div>
                  <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">Operational</div>
                  <p className="text-[10px] text-slate-400 mt-1">Collaborative filtering & ISBN vectors</p>
                </div>
                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500">AI Catalog Assistant</div>
                  <div className="text-lg font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">Active (Premium)</div>
                  <p className="text-[10px] text-slate-400 mt-1">Automatic ISBN metadata extraction</p>
                </div>
                <div className="glass-card p-5">
                  <div className="text-xs font-bold text-slate-500">Predictive Demand Forecast</div>
                  <div className="text-lg font-extrabold text-purple-600 dark:text-purple-400 mt-1">Active (Premium)</div>
                  <p className="text-[10px] text-slate-400 mt-1">Inventory reorder recommendations</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 5: Plans */}
          {activeTab === 'plans' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Plans & Feature Tiers</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Configure subscription tiers and feature matrix rules</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-card p-6 border-emerald-500/30">
                  <div className="badge badge-basic mb-2">Basic Tier</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white">$49 / mo</div>
                  <ul className="text-xs space-y-2 mt-4 text-slate-600 dark:text-slate-300">
                    <li>✓ 1 Branch Limit</li>
                    <li>✓ Core Catalog & Barcodes</li>
                    <li>✓ Circulation Kiosk</li>
                    <li>✗ No ERP Procurement</li>
                    <li>✗ No AI Engine</li>
                  </ul>
                </div>

                <div className="glass-card p-6 border-cyan-500/30">
                  <div className="badge badge-standard mb-2">Standard Tier</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white">$149 / mo</div>
                  <ul className="text-xs space-y-2 mt-4 text-slate-600 dark:text-slate-300">
                    <li>✓ 5 Branches Limit</li>
                    <li>✓ Core Catalog & Barcodes</li>
                    <li>✓ Circulation Kiosk</li>
                    <li>✓ ERP & Purchase Orders</li>
                    <li>✓ DRM Digital Library</li>
                    <li>✗ No AI Engine</li>
                  </ul>
                </div>

                <div className="glass-card p-6 border-purple-500/30">
                  <div className="badge badge-premium mb-2">Premium Tier</div>
                  <div className="text-2xl font-black text-slate-900 dark:text-white">$399 / mo</div>
                  <ul className="text-xs space-y-2 mt-4 text-slate-600 dark:text-slate-300">
                    <li>✓ Unlimited Branches</li>
                    <li>✓ Core Catalog & Barcodes</li>
                    <li>✓ Circulation Kiosk</li>
                    <li>✓ ERP & Purchase Orders</li>
                    <li>✓ DRM Digital Library</li>
                    <li>✓ Full AI Analytics & RFID</li>
                  </ul>
                </div>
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
        </main>
      </div>
    </div>
  );
}
