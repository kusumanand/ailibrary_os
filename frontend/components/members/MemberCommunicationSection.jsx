'use client';
import React, { useState, useEffect } from 'react';
import {
  Mail,
  MessageSquare,
  Send,
  Sparkles,
  Users,
  User,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  Layers,
  Smartphone,
  Info,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Check,
  X
} from 'lucide-react';
import { api } from '../../lib/api';

const TEMPLATES = [
  {
    id: 'overdue',
    label: 'Overdue Notice',
    icon: '🔴',
    subject: 'Urgent: Overdue Book Return Notice',
    channel: 'all',
    message: 'Dear {member_name},\n\nOur records indicate you have one or more books past their due date. Please return them to the library desk to avoid additional overdue fines.\n\nThank you,\nLibrary Circulation Desk'
  },
  {
    id: 'expiry',
    label: 'Membership Expiry',
    icon: '🟡',
    subject: 'Your Library Membership is Expiring Soon',
    channel: 'email',
    message: 'Hello {member_name},\n\nYour library membership card ({card_number}) is set to expire soon. Please visit the member portal or circulation desk to renew your membership and keep borrowing without interruption.\n\nBest regards,\nLibrary Services'
  },
  {
    id: 'pickup',
    label: 'Hold Ready for Pickup',
    icon: '🟢',
    subject: 'Your Reserved Book is Ready for Pickup',
    channel: 'sms',
    message: 'Hi {member_name}, your reserved book is ready for pickup at the Main Library desk. It will be held for 3 business days.'
  },
  {
    id: 'welcome',
    label: 'Welcome Pass',
    icon: '🟣',
    subject: 'Welcome to the Library!',
    channel: 'email',
    message: 'Welcome {member_name}!\n\nYour membership card ({card_number}) is active. You can now browse our physical collection, borrow digital books, and access research journals anytime.'
  },
  {
    id: 'announcement',
    label: 'Announcement',
    icon: '🔵',
    subject: 'Important Library Announcement',
    channel: 'email',
    message: 'Dear {member_name},\n\nPlease be advised of our updated library hours and upcoming events this month. Check our portal for full details.'
  }
];

export default function MemberCommunicationSection({ members = [], activeTenant, initialSelectedMember = null }) {
  const [mode, setMode] = useState('single'); // 'single' | 'broadcast'
  const [selectedMember, setSelectedMember] = useState(initialSelectedMember);
  const [targetGroup, setTargetGroup] = useState('all'); // 'all' | 'active' | 'expiring' | 'overdue' | 'suspended'
  const [channel, setChannel] = useState('email'); // 'email' | 'sms' | 'whatsapp' | 'all'
  
  const [subject, setSubject] = useState('Important Notice from Library Administration');
  const [message, setMessage] = useState('');
  
  const [memberSearch, setMemberSearch] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [sendError, setSendError] = useState('');
  
  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    if (initialSelectedMember) {
      setSelectedMember(initialSelectedMember);
      setMode('single');
    }
  }, [initialSelectedMember]);

  const loadHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const logs = await api.get('/members/communications/history');
      if (Array.isArray(logs)) setHistory(logs);
    } catch (e) {
      console.warn('Failed to load communication history:', e.message);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleApplyTemplate = (tmpl) => {
    setSubject(tmpl.subject);
    setMessage(tmpl.message);
    if (tmpl.channel) setChannel(tmpl.channel);
  };

  const handleInsertTag = (tag) => {
    setMessage(prev => prev + tag);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      setSendError('Please enter a message before sending.');
      return;
    }

    setSendError('');
    setSendResult(null);
    setIsSending(true);

    try {
      if (mode === 'single') {
        if (!selectedMember) {
          setSendError('Please select a recipient member.');
          setIsSending(false);
          return;
        }

        const res = await api.post(`/members/${selectedMember.id}/communicate`, {
          channel,
          subject,
          message
        });

        setSendResult({
          type: 'single',
          recipient: selectedMember.name,
          channel,
          details: res.deliveryStatus
        });
      } else {
        const res = await api.post('/members/communicate/broadcast', {
          targetGroup,
          channel,
          subject,
          message
        });

        setSendResult({
          type: 'broadcast',
          count: res.sentCount || 0,
          total: res.totalRecipients || 0,
          channel
        });
      }

      await loadHistory();
    } catch (err) {
      setSendError(err.message || 'Failed to dispatch communication.');
    } finally {
      setIsSending(false);
    }
  };

  const filteredSearchMembers = members.filter(m => {
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return (m.name || '').toLowerCase().includes(q) ||
           (m.email || '').toLowerCase().includes(q) ||
           (m.cardNumber || '').toLowerCase().includes(q) ||
           (m.phone || '').toLowerCase().includes(q);
  }).slice(0, 8);

  const previewMessage = message
    ? message
        .replace(/{member_name}/g, selectedMember?.name || 'Jane Doe')
        .replace(/{library_name}/g, activeTenant?.name || 'Central Library')
        .replace(/{card_number}/g, selectedMember?.cardNumber || 'LC-98231')
        .replace(/{due_date}/g, 'Tomorrow, 5:00 PM')
    : 'Your message preview will appear here in real-time...';

  const charCount = message.length;
  const smsSegments = Math.max(1, Math.ceil(charCount / 160));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Header Card */}
      <div className="glass-card p-6 border-l-4 border-l-purple-600 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Mail className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Member Communication Dispatcher
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Send instant Transactional Emails, SMS Text Messages, and WhatsApp alerts directly to library members.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200 dark:border-white/10 self-stretch md:self-auto">
          <button
            onClick={() => setMode('single')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              mode === 'single'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Direct Member
          </button>
          <button
            onClick={() => setMode('broadcast')}
            className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              mode === 'broadcast'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Group / Broadcast
          </button>
        </div>
      </div>

      {/* Main Grid: Composer & Live Phone/Email Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form & Options (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSend} className="glass-card p-6 space-y-5">
            {/* Target Selector */}
            {mode === 'single' ? (
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Select Member Recipient
                </label>
                {selectedMember ? (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-slate-900 dark:text-white">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-xs">
                        {selectedMember.name?.charAt(0) || 'M'}
                      </div>
                      <div>
                        <div className="text-xs font-bold">{selectedMember.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 font-mono">
                          <span>{selectedMember.email || 'No email'}</span>
                          <span>•</span>
                          <span>{selectedMember.phone || selectedMember.phoneNumber || 'No phone'}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedMember(null)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg transition-colors"
                      title="Change recipient"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search member by name, email, card barcode, or phone..."
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 transition-colors"
                      />
                    </div>
                    <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5 border border-slate-200 dark:border-white/10 rounded-xl">
                      {filteredSearchMembers.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-400">No matching members found.</div>
                      ) : (
                        filteredSearchMembers.map(m => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => { setSelectedMember(m); setMemberSearch(''); }}
                            className="w-full px-3 py-2 text-left hover:bg-purple-500/10 flex items-center justify-between text-xs transition-colors"
                          >
                            <span className="font-semibold text-slate-900 dark:text-white">{m.name}</span>
                            <span className="text-slate-400 font-mono text-[11px]">{m.email}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Target Member Group
                </label>
                <select
                  value={targetGroup}
                  onChange={(e) => setTargetGroup(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-purple-500"
                >
                  <option value="all">All Registered Members</option>
                  <option value="active">Active Members Only</option>
                  <option value="expiring">Members Expiring in Next 15 Days</option>
                  <option value="overdue">Members with Active Overdue Loans</option>
                  <option value="suspended">Suspended or Blocked Members</option>
                </select>
              </div>
            )}

            {/* Channel Switcher */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Dispatch Channel
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setChannel('email')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    channel === 'email'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-purple-400'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>Email</span>
                </button>

                <button
                  type="button"
                  onClick={() => setChannel('sms')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    channel === 'sms'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-purple-400'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  <span>SMS Gateway</span>
                </button>

                <button
                  type="button"
                  onClick={() => setChannel('whatsapp')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    channel === 'whatsapp'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => setChannel('all')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    channel === 'all'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Email + SMS</span>
                </button>
              </div>
            </div>

            {/* Ready Templates */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Quick Template Presets
              </span>
              <div className="flex flex-wrap gap-1.5">
                {TEMPLATES.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleApplyTemplate(t)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-purple-500/15 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 text-xs flex items-center gap-1.5 transition-colors font-medium"
                  >
                    <span>{t.icon}</span>
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Email Subject (if email or all) */}
            {(channel === 'email' || channel === 'all') && (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Email Subject Line
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Overdue Book Reminder"
                  required
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                />
              </div>
            )}

            {/* Message Body & Variable Injectors */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Message Content
                </label>
                {channel === 'sms' && (
                  <span className="text-[10px] font-mono text-slate-400">
                    {charCount}/160 chars ({smsSegments} SMS)
                  </span>
                )}
              </div>

              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message to the member..."
                required
                className="w-full p-3 text-xs rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 transition-colors font-sans"
              />

              {/* Dynamic Variables Tags */}
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                <span className="font-semibold">Insert Tag:</span>
                <button type="button" onClick={() => handleInsertTag('{member_name}')} className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 font-mono hover:bg-purple-500/20">
                  {'{member_name}'}
                </button>
                <button type="button" onClick={() => handleInsertTag('{card_number}')} className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 font-mono hover:bg-purple-500/20">
                  {'{card_number}'}
                </button>
                <button type="button" onClick={() => handleInsertTag('{library_name}')} className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 font-mono hover:bg-purple-500/20">
                  {'{library_name}'}
                </button>
              </div>
            </div>

            {sendError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{sendError}</span>
              </div>
            )}

            {sendResult && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  {sendResult.type === 'single'
                    ? `Dispatched successfully to ${sendResult.recipient} via ${sendResult.channel.toUpperCase()}.`
                    : `Broadcast sent to ${sendResult.count} of ${sendResult.total} members.`}
                </span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSending}
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/30 transition-all flex items-center justify-center gap-2"
            >
              {isSending ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    {mode === 'single'
                      ? `Send Message to ${selectedMember?.name || 'Member'}`
                      : `Broadcast to ${targetGroup.toUpperCase()} Members`}
                  </span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Column: Live Simulated Preview Screen (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-card p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Live Member Device Preview
                </span>
              </div>
              <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-500">
                {channel.toUpperCase()}
              </span>
            </div>

            {/* Email Screen Simulation */}
            {(channel === 'email' || channel === 'all') && (
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 shadow-sm p-4 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-white/5">
                  <div className="w-7 h-7 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs">
                    LIB
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {activeTenant?.name || 'Library System'} &lt;notifications@ailibraryos.com&gt;
                    </div>
                    <div className="text-[10px] text-slate-400">
                      To: {selectedMember?.email || 'member@university.edu'}
                    </div>
                  </div>
                </div>

                <div className="text-xs font-bold text-purple-600 dark:text-purple-400">
                  {subject || '(No subject)'}
                </div>

                <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line font-sans leading-relaxed bg-slate-50 dark:bg-white/5 p-3 rounded-xl border border-slate-100 dark:border-white/5">
                  {previewMessage}
                </div>
              </div>
            )}

            {/* SMS Mobile Chat Simulation */}
            {(channel === 'sms' || channel === 'whatsapp' || channel === 'all') && (
              <div className="rounded-2xl border border-slate-300 dark:border-white/10 bg-slate-900 p-4 space-y-3 text-white">
                <div className="flex items-center justify-between text-[11px] text-slate-400 pb-1 border-b border-white/10">
                  <span>SMS • {selectedMember?.phone || '+1 (555) 019-2834'}</span>
                  <span>Now</span>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[85%] bg-purple-600 text-white p-3 rounded-2xl rounded-tl-none text-xs leading-relaxed whitespace-pre-line shadow-md">
                    {previewMessage}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dispatch History & Logs Table */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Recent Member Communication Dispatch Logs
            </h3>
            <p className="text-xs text-slate-400">Live delivery records across email, SMS, and in-app alerts</p>
          </div>
          <button
            onClick={loadHistory}
            disabled={isLoadingHistory}
            className="p-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 text-slate-600 dark:text-slate-300 text-xs transition-colors flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
            <span>Refresh Logs</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="custom-table w-full text-xs">
            <thead>
              <tr>
                <th>Recipient</th>
                <th>Subject / Purpose</th>
                <th>Message Snippet</th>
                <th>Status</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-6 text-slate-400">
                    No communication dispatch logs found.
                  </td>
                </tr>
              ) : (
                history.map((log) => (
                  <tr key={log.id}>
                    <td className="font-semibold text-slate-900 dark:text-white">
                      <div>{log.memberName || 'Member'}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{log.memberEmail || log.memberPhone || 'Direct'}</div>
                    </td>
                    <td className="font-medium text-purple-600 dark:text-purple-400">
                      {log.subject || 'Library Alert'}
                    </td>
                    <td className="text-slate-500 dark:text-slate-400 max-w-xs truncate">
                      {log.message}
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        <Check className="w-3 h-3" />
                        Delivered
                      </span>
                    </td>
                    <td className="text-slate-400 font-mono text-[11px]">
                      {log.sentAt ? new Date(log.sentAt).toLocaleString() : 'Just now'}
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
