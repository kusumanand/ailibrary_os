import React from 'react';
import { X } from 'lucide-react';

/**
 * MemberProfileDrawer
 * Single Responsibility: Renders full member profile drawer (overview, loans, notes, digital pass trigger).
 */
export default function MemberProfileDrawer({
  member,
  profileTab,
  setProfileTab,
  onClose,
  onRenew,
  onViewPass,
  newNote,
  setNewNote,
  isNoteAdding,
  onAddNote,
  onOpenCommModal
}) {
  if (!member) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex justify-end">
      <div className="w-full max-w-2xl bg-white dark:bg-[#111a30] h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-[#1e293b] overflow-hidden">
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-200 dark:border-[#1e293b] flex items-center justify-between bg-slate-50 dark:bg-[#0b1329] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-600 text-white flex items-center justify-center font-bold text-lg">
              {member.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-tight">{member.name}</h3>
              <p className="text-xs text-slate-500 font-mono">{member.cardBarcode || member.cardNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            <X size={20} />
          </button>
        </div>

        {/* Sub-Tabs Header */}
        <div className="flex items-center gap-1 p-2 bg-slate-100 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-xs font-bold shrink-0 overflow-x-auto">
          {['overview', 'loans', 'history', 'notes', 'cards'].map(tab => (
            <button
              key={tab}
              onClick={() => setProfileTab(tab)}
              className={`px-3 py-1.5 rounded-lg capitalize transition-colors shrink-0 ${profileTab === tab ? 'bg-white dark:bg-purple-600 text-purple-700 dark:text-white shadow-xs font-bold' : 'text-slate-600 dark:text-slate-400'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Sub-Tab Content */}
        <div className="p-5 sm:p-6 space-y-6 flex-1 overflow-y-auto custom-scrollbar min-h-0">
          {profileTab === 'overview' && (
            <div className="space-y-6 text-xs">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-[#0b1329] p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div><span className="text-slate-400 font-semibold">Email:</span> <p className="font-bold text-slate-900 dark:text-white">{member.email}</p></div>
                <div><span className="text-slate-400 font-semibold">Phone:</span> <p className="font-bold text-slate-900 dark:text-white">{member.phone || 'N/A'}</p></div>
                <div><span className="text-slate-400 font-semibold">Membership Plan:</span> <p className="font-bold text-slate-900 dark:text-white">{member.membershipPlan || 'Standard Reader'}</p></div>
                <div><span className="text-slate-400 font-semibold">Expiry Date:</span> <p className="font-bold text-purple-600">{member.expiryDate ? member.expiryDate.split('T')[0] : 'N/A'}</p></div>
                <div><span className="text-slate-400 font-semibold">Home Branch:</span> <p className="font-bold text-slate-900 dark:text-white">{member.branchName || 'Main Branch'}</p></div>
                <div><span className="text-slate-400 font-semibold">Card Status:</span> <p className="font-bold text-emerald-600 capitalize">{member.cardStatus || 'active'}</p></div>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={() => onRenew(member.id)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500"
                >
                  Renew Membership (+12 Months)
                </button>
                {onOpenCommModal && (
                  <button
                    onClick={() => { onClose(); onOpenCommModal(member); }}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm"
                  >
                    Send Email / WhatsApp
                  </button>
                )}
                <button
                  onClick={() => onViewPass(member)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  View Digital Pass
                </button>
              </div>
            </div>
          )}


          {profileTab === 'loans' && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase">Active Borrowed Books</h4>
              {member.activeLoans?.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">No active book loans currently.</p>
              ) : (
                <div className="space-y-2">
                  {member.activeLoans?.map(loan => (
                    <div key={loan.id} className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{loan.bookTitle}</p>
                        <p className="text-[10px] text-slate-500">Barcode: {loan.barcode} • Due: {loan.dueDate.split('T')[0]}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">Issued</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {profileTab === 'notes' && (
            <div className="space-y-4">
              <form onSubmit={onAddNote} className="space-y-2">
                <textarea
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Add internal staff note..."
                  className="w-full p-3 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  rows={3}
                />
                <button
                  type="submit"
                  disabled={isNoteAdding || !newNote.trim()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white disabled:opacity-50"
                >
                  Save Internal Note
                </button>
              </form>

              <div className="space-y-2 pt-2">
                {member.notes?.map(n => (
                  <div key={n.id} className="p-3 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                    <p className="text-slate-800 dark:text-slate-200 font-medium">{n.note}</p>
                    <p className="text-[10px] text-slate-400">By {n.authorName || 'Staff'} on {new Date(n.createdAt).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
