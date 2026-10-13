import React from 'react';
import { Search, LogIn, LogOut, QrCode, UserCheck, Unlock, Ban, Check } from 'lucide-react';

/**
 * GuestDirectoryTable
 * Single Responsibility: Renders guest directory search/filter toolbar and the table of visitors with action triggers.
 */
export default function GuestDirectoryTable({
  visitors = [],
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
  isAssistant,
  isAdmin,
  onCheckIn,
  onCheckOut,
  onGeneratePass,
  onOpenConvertModal,
  onBlockGuest,
  onUnblockGuest
}) {
  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <Search size={16} className="text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search by name, guest code (GST-XXXX), email, phone, or institution..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field text-xs flex-1"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field text-xs font-bold"
          >
            <option value="all">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="currently_inside">Inside</option>
            <option value="checked_out">Checked Out</option>
            <option value="blocked">Blocked</option>
            <option value="converted">Converted</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input-field text-xs font-bold"
          >
            <option value="all">All Types</option>
            <option value="general">General</option>
            <option value="researcher">Researcher</option>
            <option value="student">Student</option>
            <option value="faculty_visitor">Faculty</option>
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <div className="glass-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto w-full custom-scrollbar">
          <table className="custom-table text-xs min-w-[1150px] w-full">
            <thead>
              <tr>
                <th className="w-24">Guest Code</th>
                <th>Visitor Name</th>
                <th>Government ID</th>
                <th>Contact</th>
                <th>Type & Institution</th>
                <th>Purpose</th>
                <th>Status</th>
                <th>Timing & Logs</th>
                <th>Membership</th>
                <th className="text-right w-44">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visitors.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-400 font-medium">
                    No guest visitors found matching your search.
                  </td>
                </tr>
              ) : (
                visitors.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-500/5 transition">
                    <td className="font-mono font-black text-purple-600 dark:text-purple-400 whitespace-nowrap">
                      {g.guest_code}
                    </td>
                    <td>
                      <div className="font-bold text-slate-900 dark:text-white">{g.full_name}</div>
                    </td>
                    <td>
                      <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                        {g.identification_number || g.government_id || 'N/A'}
                      </div>
                      <div className="text-[10px] text-purple-600 dark:text-purple-400 capitalize font-medium">
                        {g.identification_type ? g.identification_type.replace(/_/g, ' ') : 'Government ID'}
                      </div>
                    </td>
                    <td>
                      <div>{g.email || 'No email'}</div>
                      <div className="text-[10px] text-slate-400">{g.phone || 'No phone'}</div>
                    </td>
                    <td>
                      <span className="badge badge-purple text-[10px] capitalize whitespace-nowrap">
                        {g.guest_type?.replace('_', ' ')}
                      </span>
                      {g.institution && <div className="text-[10px] text-slate-400 mt-0.5">{g.institution}</div>}
                    </td>
                    <td className="max-w-xs truncate">{g.purpose_of_visit}</td>
                    <td>
                      <span
                        className={`badge text-[10px] whitespace-nowrap ${
                          g.status === 'currently_inside'
                            ? 'badge-success'
                            : g.status === 'blocked'
                            ? 'badge-danger'
                            : g.status === 'checked_out'
                            ? 'badge-basic'
                            : 'badge-purple'
                        }`}
                      >
                        {g.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      {g.status === 'currently_inside' && g.latest_check_in ? (
                        <div className="space-y-0.5 whitespace-nowrap">
                          <div className="text-emerald-600 dark:text-emerald-400 font-bold text-[11px] font-mono flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
                            In: {new Date(g.latest_check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(g.latest_check_in).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </div>
                        </div>
                      ) : g.status === 'checked_out' && (g.latest_check_in || g.latest_check_out) ? (
                        <div className="space-y-0.5 whitespace-nowrap text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          {g.latest_check_in && (
                            <div>In: {new Date(g.latest_check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          )}
                          {g.latest_check_out && (
                            <div>Out: {new Date(g.latest_check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                          )}
                        </div>
                      ) : g.valid_from ? (
                        <div className="text-[10px] text-slate-400 whitespace-nowrap">
                          Valid from: {new Date(g.valid_from).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">Not recorded</span>
                      )}
                    </td>
                    <td>
                      {g.membership_status === 'converted' ? (
                        <span className="badge badge-success text-[10px] flex items-center gap-1 whitespace-nowrap">
                          <Check size={10} /> Member
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">Non-member</span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                        {g.status === 'currently_inside' ? (
                          <button
                            onClick={() => onCheckOut(g)}
                            className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <LogOut size={12} /> Check-out
                          </button>
                        ) : (
                          <button
                            onClick={() => onCheckIn(g)}
                            disabled={g.status === 'blocked'}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <LogIn size={12} /> Check-in
                          </button>
                        )}

                        <button
                          onClick={() => onGeneratePass(g)}
                          title="Generate QR Pass"
                          className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 cursor-pointer"
                        >
                          <QrCode size={14} />
                        </button>

                        {!isAssistant && g.membership_status !== 'converted' && (
                          <button
                            onClick={() => onOpenConvertModal(g)}
                            title="Convert to Member"
                            className="px-2 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <UserCheck size={12} /> Upgrade
                          </button>
                        )}

                        {isAdmin && (
                          g.status === 'blocked' ? (
                            <button
                              onClick={() => onUnblockGuest(g.id)}
                              title="Unblock Guest"
                              className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 cursor-pointer"
                            >
                              <Unlock size={14} />
                            </button>
                          ) : (
                            <button
                              onClick={() => onBlockGuest(g.id)}
                              title="Block Guest"
                              className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                            >
                              <Ban size={14} />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
