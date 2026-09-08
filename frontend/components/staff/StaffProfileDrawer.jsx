import React from 'react';
import { X } from 'lucide-react';

/**
 * StaffProfileDrawer
 * Single Responsibility: Slideout drawer displaying single staff member details and recent audit actions.
 */
export default function StaffProfileDrawer({ staff, onClose }) {
  if (!staff) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex justify-end">
      <div className="w-full max-w-xl bg-white dark:bg-[#111a30] h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-[#1e293b]">
        <div className="p-5 border-b border-slate-200 dark:border-[#1e293b] flex items-center justify-between bg-slate-50 dark:bg-[#0b1329] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold text-base">
              {staff.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{staff.name}</h3>
              <p className="text-xs text-slate-500 capitalize">{staff.role?.replace('_', ' ')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs flex-1 overflow-y-auto custom-scrollbar min-h-0">
          <div className="bg-slate-50 dark:bg-[#0b1329] p-4 rounded-xl space-y-2 border border-slate-200 dark:border-slate-800">
            <p><strong className="text-slate-400">Email:</strong> {staff.email}</p>
            <p><strong className="text-slate-400">Primary Branch:</strong> {staff.branchName || 'Main Branch'}</p>
            <p><strong className="text-slate-400">Joined:</strong> {new Date(staff.createdAt).toLocaleDateString()}</p>
            <p><strong className="text-slate-400">Granted Permissions:</strong> {staff.permissions?.length || 0} RBAC Permissions Active</p>
          </div>

          <h4 className="font-bold text-slate-900 dark:text-white uppercase pt-2">Recent Staff Actions</h4>
          <div className="space-y-1.5">
            {staff.activityLogs?.map((log) => (
              <div key={log.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0b1329] text-[11px] flex justify-between">
                <span>{log.action} ({log.resourceType})</span>
                <span className="text-slate-400 font-mono">{new Date(log.timestamp).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
