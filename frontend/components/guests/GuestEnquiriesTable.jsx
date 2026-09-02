import React from 'react';
import { MessageSquare, Send } from 'lucide-react';

/**
 * GuestEnquiriesTable
 * Single Responsibility: Renders guest enquiries list and handles staff response/resolution workflows.
 */
export default function GuestEnquiriesTable({
  enquiries = [],
  isAssistant,
  replyingEnquiryId,
  setReplyingEnquiryId,
  enquiryReplyText,
  setEnquiryReplyText,
  onResolveEnquiry
}) {
  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="text-cyan-500" size={18} />
            <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
              {isAssistant ? "Assigned Guest Enquiries" : "Guest Enquiries & Multi-Channel Communications"}
            </h3>
          </div>
          <span className="badge badge-purple text-[10px]">{enquiries.length} enquiries</span>
        </div>

        <div className="space-y-3">
          {enquiries.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs">Zero enquiries awaiting reply.</div>
          ) : (
            enquiries.map((e) => (
              <div
                key={e.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{e.subject}</span>
                    <span className="badge badge-standard text-[10px] capitalize">{e.category || 'General'}</span>
                    <span className={`badge text-[10px] ${e.status === 'resolved' ? 'badge-success' : 'badge-warning'}`}>
                      {e.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">{new Date(e.created_at).toLocaleString()}</span>
                </div>

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{e.message}</p>
                <div className="text-[10px] text-slate-400">
                  From: {e.guest_name || 'Guest'} ({e.guest_email || 'No email'}) • Phone: {e.guest_phone || 'N/A'}
                </div>

                {e.response && (
                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-950 dark:text-purple-200">
                    <span className="font-bold block text-[10px] text-purple-700 dark:text-purple-400">Staff Response:</span>
                    {e.response}
                  </div>
                )}

                {e.status !== 'resolved' && (
                  <div className="pt-2">
                    {replyingEnquiryId === e.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={enquiryReplyText}
                          onChange={(ev) => setEnquiryReplyText(ev.target.value)}
                          placeholder="Type response notes to resolve this enquiry..."
                          className="input-field text-xs w-full"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onResolveEnquiry(e.id)}
                            className="btn btn-primary text-xs rounded-xl flex items-center gap-1"
                          >
                            <Send size={12} /> Send Response & Resolve
                          </button>
                          <button
                            onClick={() => setReplyingEnquiryId(null)}
                            className="btn btn-secondary text-xs rounded-xl"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setReplyingEnquiryId(e.id);
                          setEnquiryReplyText('');
                        }}
                        className="btn btn-secondary text-xs rounded-xl flex items-center gap-1.5"
                      >
                        <MessageSquare size={13} /> Respond & Resolve
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
