'use client';
import React from 'react';
import { Send, X } from 'lucide-react';

/**
 * TicketThreadModal Component
 * Single Responsibility: Modal displaying ticket conversation thread and reply message input.
 */
export default function TicketThreadModal({
  selectedTicket,
  onClose,
  ticketMessages,
  replyText,
  setReplyText,
  onSendReply
}) {
  if (!selectedTicket) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
        <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {selectedTicket.ticketNumber}
            </span>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
              {selectedTicket.subject}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="max-h-60 overflow-y-auto space-y-3 p-2 text-xs">
          {ticketMessages.map((m) => (
            <div
              key={m.id}
              className={`p-3 rounded-2xl ${
                m.senderRole === 'member'
                  ? 'bg-indigo-50 dark:bg-indigo-950/30 ml-6 text-right'
                  : 'bg-slate-100 dark:bg-slate-800 mr-6 text-left'
              }`}
            >
              <p className="font-bold text-[10px] text-slate-500 uppercase">
                {m.senderName || (m.senderRole === 'member' ? 'You' : 'Staff Support')}
              </p>
              <p className="text-slate-800 dark:text-slate-200 mt-1">{m.message}</p>
            </div>
          ))}
        </div>

        <form onSubmit={onSendReply} className="flex gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <input
            type="text"
            required
            placeholder="Type reply message..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            className="flex-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
