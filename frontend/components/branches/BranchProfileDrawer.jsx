import React from 'react';
import { GitBranch, X } from 'lucide-react';

/**
 * BranchProfileDrawer
 * Single Responsibility: Display a sliding side drawer for inspecting a single branch's metadata and assigned staff.
 */
export default function BranchProfileDrawer({ profileBranch, onClose }) {
  if (!profileBranch) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex justify-end">
      <div className="w-full max-w-xl bg-white dark:bg-[#111a30] h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-[#1e293b]">
        <div className="p-5 border-b border-slate-200 dark:border-[#1e293b] flex items-center justify-between bg-slate-50 dark:bg-[#0b1329] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold text-base">
              <GitBranch size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{profileBranch.name}</h3>
              <p className="text-xs font-mono text-purple-600 dark:text-purple-400">{profileBranch.code}</p>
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

        <div className="p-6 space-y-6 text-xs flex-1 overflow-y-auto custom-scrollbar min-h-0">
          <div className="bg-slate-50 dark:bg-[#0b1329] p-4 rounded-xl space-y-2 border border-slate-200 dark:border-slate-800">
            <p>
              <strong className="text-slate-400">Manager:</strong>{' '}
              {profileBranch.managerName || 'Unassigned'}
            </p>
            <p>
              <strong className="text-slate-400">Address:</strong> {profileBranch.address || 'N/A'}
            </p>
            <p>
              <strong className="text-slate-400">Phone:</strong> {profileBranch.contactPhone || 'N/A'}
            </p>
            <p>
              <strong className="text-slate-400">Hours:</strong>{' '}
              {profileBranch.operatingHours || '09:00 AM - 06:00 PM'}
            </p>
          </div>

          <h4 className="font-bold text-slate-900 dark:text-white uppercase pt-2">
            Assigned Staff ({profileBranch.staff?.length || 0})
          </h4>
          <div className="space-y-1.5">
            {profileBranch.staff?.map((st) => (
              <div
                key={st.id}
                className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0b1329] text-[11px] flex justify-between"
              >
                <span className="font-bold text-slate-900 dark:text-white">
                  {st.name} ({st.email})
                </span>
                <span className="text-purple-600 dark:text-purple-400 font-bold capitalize">
                  {st.role?.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
