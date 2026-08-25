'use client';
import React, { useState } from 'react';
import { Send, Mail, MessageSquare, Smartphone, Play, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../lib/api';

export default function NotificationEngine({ notifications = [], refetchNotifications, members = [], activeTenant }) {
  const [recipientId, setRecipientId] = useState(members[0]?.id || '');
  const [channel, setChannel] = useState('email');
  const [messageText, setMessageText] = useState('Your reserved book is ready for pickup.');
  const [isSending, setIsSending] = useState(false);
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSendNotification = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSending(true);
    try {
      await api.post('/notifications', { memberId: recipientId, channel, message: messageText });
      await refetchNotifications();
    } catch (err) {
      setErrorMessage(err.message || 'Failed to send notification');
    } finally {
      setIsSending(false);
    }
  };

  const handleTriggerAutomatedOverdueBatch = async () => {
    setErrorMessage('');
    setIsBatchRunning(true);
    try {
      const result = await api.post('/notifications/batch-overdue', {});
      await refetchNotifications();
      if (result.created?.length === 0) {
        alert('No overdue books right now — no notifications needed.');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to run overdue batch');
    } finally {
      setIsBatchRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Notification Engine</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Multi-channel dispatch (Email, SMS, WhatsApp, Push) & automated overdue batch triggers
          </p>
        </div>
        <button
          className="btn btn-emerald text-xs rounded-xl"
          onClick={handleTriggerAutomatedOverdueBatch}
          disabled={isBatchRunning}
        >
          <Play size={15} /> {isBatchRunning ? 'Running Batch...' : 'Run Overdue Reminder Batch'}
        </button>
      </div>

      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {errorMessage}
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dispatch Form Card */}
        <div className="glass-card p-6">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Send size={18} className="text-indigo-500" /> Dispatch Custom Alert
          </h3>

          <form onSubmit={handleSendNotification} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Target Member</label>
              <select className="input-field" value={recipientId} onChange={(e) => setRecipientId(e.target.value)} required>
                <option value="" disabled>Select a member...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Notification Channel</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { id: 'email', label: 'Email', icon: Mail },
                  { id: 'sms', label: 'SMS', icon: MessageSquare },
                  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
                  { id: 'push', label: 'Push', icon: Smartphone }
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setChannel(item.id)}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                        channel === item.id 
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-600/20 text-indigo-600 dark:text-white ring-2 ring-indigo-500/20' 
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Message Content</label>
              <textarea
                className="input-field py-2.5"
                rows={3}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary w-full py-3 text-xs rounded-xl" disabled={isSending}>
              {isSending ? 'Dispatching...' : 'Dispatch Instant Alert'}
            </button>
          </form>
        </div>

        {/* Dispatch Log Card */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Clock size={18} className="text-cyan-500" /> Recent Dispatch Logs
            </h3>

            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No dispatch records logged yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div key={n.id || Math.random()} className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex justify-between items-center text-xs">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="badge badge-basic text-[9px] uppercase">{n.channel}</span>
                        <strong className="text-slate-900 dark:text-white text-xs">{n.user || 'Member'}</strong>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">{n.type}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] text-slate-400 font-mono block">
                        {n.sentAt ? new Date(n.sentAt).toLocaleString() : 'Just now'}
                      </span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-[10px] capitalize mt-0.5 block">
                        {n.status || 'Sent'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
