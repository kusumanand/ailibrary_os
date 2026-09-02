import React from 'react';
import { Send } from 'lucide-react';

/**
 * StaffInvitationsTable
 * Single Responsibility: Renders pending and past staff invitations with token display, resend, and revoke actions.
 */
export default function StaffInvitationsTable({
  invitations = [],
  onOpenInviteModal,
  onResend,
  onRevoke
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Pending & Historical Invitations
        </h3>
        <button
          onClick={onOpenInviteModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
        >
          <Send size={13} /> Invite Staff
        </button>
      </div>

      {invitations.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-8">No pending staff invitations sent.</p>
      ) : (
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs align-middle min-w-[850px]">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Invited Staff</th>
                <th className="px-4 py-3">Assigned Role</th>
                <th className="px-4 py-3">Token Secret</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Expires At</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {invitations.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-slate-900 dark:text-white">{inv.name}</p>
                    <p className="text-[10px] text-slate-500">{inv.email}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold capitalize">{inv.role.replace('_', ' ')}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-purple-600 font-bold">{inv.token}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${inv.status === 'pending' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-500'}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{new Date(inv.expiresAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                    {inv.status === 'pending' && (
                      <>
                        <button onClick={() => onResend(inv.id)} className="text-purple-600 font-bold hover:underline">Resend</button>
                        <button onClick={() => onRevoke(inv.id)} className="text-rose-600 font-bold hover:underline">Revoke</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
