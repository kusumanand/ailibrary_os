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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-start border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {selectedTicket.ticketNumber}
            </span>
            <h3 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
              {selectedTicket.subject}
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Thread Messages Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3 text-xs">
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

        {/* Fixed Reply Footer */}
        <form onSubmit={onSendReply} className="px-6 py-4 flex gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
          <input
            type="text"
            required
            placeholder="Type reply message..."
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            className="flex-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#070d18] text-slate-900 dark:text-white text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-md"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
