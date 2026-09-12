import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Download, 
  Power, 
  CheckCircle2, 
  ShieldCheck, 
  GraduationCap 
} from 'lucide-react';
import Badge from '../ui/Badge';
import UserStatusModal from './UserStatusModal';

export default function PlatformUsersTable({
  users = [],
  onUpdateStatus,
  isActionLoading,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [affiliationFilter, setAffiliationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [targetUser, setTargetUser] = useState(null);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        (u.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.subdomain || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole =
        roleFilter === 'all' ? true : (u.role || '').toLowerCase() === roleFilter.toLowerCase();

      const matchesAffiliation =
        affiliationFilter === 'all'
          ? true
          : (u.academicAffiliation || '').toLowerCase() === affiliationFilter.toLowerCase();

      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'active'
          ? u.isActive
          : !u.isActive;

      return matchesSearch && matchesRole && matchesAffiliation && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, affiliationFilter, statusFilter]);

  const handleExportCSV = () => {
    if (!filteredUsers || filteredUsers.length === 0) return;
    const headers = ['User ID', 'Name', 'Email', 'Role', 'Academic Affiliation', 'Tenant Subdomain', 'Status'];
    const rows = filteredUsers.map((u) => [
      u.id,
      `"${u.name}"`,
      u.email,
      u.role,
      u.academicAffiliation || 'student',
      u.subdomain || 'platform',
      u.isActive ? 'Active' : 'Suspended',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `platform_users_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleStatusConfirm = async (userId, newStatus) => {
    await onUpdateStatus(userId, newStatus);
    setTargetUser(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" />
            Global Platform Directory
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Cross-tenant user authentication registry, role mapping, and status management.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={filteredUsers.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl border border-slate-700 transition-all self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          Export Directory CSV
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="glass-panel rounded-2xl p-4 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search name, email, tenant..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900/80 border border-slate-750 text-white text-xs focus:outline-none focus:border-cyan-500 transition-colors placeholder:text-slate-500"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-750 px-3 py-1.5 rounded-xl">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full bg-transparent text-xs font-semibold text-slate-300 focus:outline-none cursor-pointer capitalize"
          >
            <option value="all">All Roles</option>
            <option value="super_admin">Super Admin</option>
            <option value="tenant_admin">Tenant Admin</option>
            <option value="librarian">Librarian</option>
            <option value="assistant_librarian">Assistant Librarian</option>
            <option value="member">Member</option>
            <option value="guest">Guest</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-750 px-3 py-1.5 rounded-xl">
          <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={affiliationFilter}
            onChange={(e) => setAffiliationFilter(e.target.value)}
            className="w-full bg-transparent text-xs font-semibold text-slate-300 focus:outline-none cursor-pointer capitalize"
          >
            <option value="all">All Affiliations</option>
            <option value="faculty">Faculty</option>
            <option value="student">Student</option>
            <option value="researcher">Researcher</option>
            <option value="staff">Staff</option>
            <option value="guest">Guest</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-750 px-3 py-1.5 rounded-xl">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-transparent text-xs font-semibold text-slate-300 focus:outline-none cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="suspended">Suspended Only</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/80 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5">User Identity</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Academic Affiliation</th>
                <th className="px-4 py-3.5">Tenant Subdomain</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500 text-xs">
                    No users matching the filters found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-300 text-xs">
                          {u.name?.charAt(0) || 'U'}
                        </div>
                        <div>
                          <p className="font-semibold text-white text-xs">{u.name}</p>
                          <p className="text-[11px] text-slate-400">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold uppercase bg-slate-800/80 text-cyan-300 border border-cyan-500/20">
                        {u.role}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-slate-300 capitalize">
                      {u.academicAffiliation || 'student'}
                    </td>

                    <td className="px-4 py-3.5 text-xs font-mono text-slate-400">
                      {u.subdomain ? `${u.subdomain}.libraricore.io` : 'Platform Root'}
                    </td>

                    <td className="px-4 py-3.5">
                      <Badge variant={u.isActive ? 'emerald' : 'rose'} size="sm">
                        {u.isActive ? 'Active' : 'Suspended'}
                      </Badge>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      {u.role !== 'super_admin' ? (
                        <button
                          onClick={() => setTargetUser(u)}
                          disabled={isActionLoading}
                          className={`p-1.5 rounded-lg transition-colors ${
                            u.isActive
                              ? 'text-slate-400 hover:text-rose-400 hover:bg-rose-500/10'
                              : 'text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10'
                          }`}
                          title={u.isActive ? 'Suspend User' : 'Activate User'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-600 font-mono">Protected</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <UserStatusModal
        isOpen={Boolean(targetUser)}
        onClose={() => setTargetUser(null)}
        user={targetUser}
        onConfirm={handleStatusConfirm}
        isSubmitting={isActionLoading}
      />
    </div>
  );
}
