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
    channel: 'whatsapp',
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
    channel: 'whatsapp',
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
  const [channel, setChannel] = useState('email'); // 'email' | 'whatsapp'
  
  const [subject, setSubject] = useState('Important Notice from Library Administration');
  const [message, setMessage] = useState('');
  
  const [memberList, setMemberList] = useState(Array.isArray(members) ? members : []);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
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

  // Keep memberList updated from props or fetch from API
  useEffect(() => {
    if (Array.isArray(members) && members.length > 0) {
      setMemberList(members);
    }
  }, [members]);

  const loadAllMembers = async (search = '') => {
    setIsLoadingMembers(true);
    try {
      const res = await api.get(`/members?limit=100${search ? `&search=${encodeURIComponent(search)}` : ''}`);
      const list = res?.data || (Array.isArray(res) ? res : []);
      setMemberList(list);
    } catch (err) {
      console.warn('Failed loading members for communication dispatcher:', err.message);
    } finally {
      setIsLoadingMembers(false);
    }
  };

  useEffect(() => {
    loadAllMembers();
  }, []);

  // Debounced search when searching
  useEffect(() => {
    if (!memberSearch.trim()) {
      return;
    }
    const timer = setTimeout(() => {
      loadAllMembers(memberSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [memberSearch]);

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

  const filteredSearchMembers = memberList.filter(m => {
    if (!memberSearch.trim()) return true;
    const q = memberSearch.toLowerCase();
    return (m.name || '').toLowerCase().includes(q) ||
           (m.email || '').toLowerCase().includes(q) ||
           (m.cardNumber || '').toLowerCase().includes(q) ||
           (m.phone || m.phoneNumber || '').toLowerCase().includes(q);
  });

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
            Send instant Transactional Emails and WhatsApp alerts directly to library members.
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
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Select Member Recipient
                  </label>
                  <span className="text-[11px] text-slate-400 font-medium">
                    {memberList.length > 0 ? `${memberList.length} members loaded` : 'Loading directory...'}
                  </span>
                </div>

                {selectedMember ? (
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-purple-500/10 border border-purple-500/30 text-slate-900 dark:text-white shadow-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm shrink-0">
                        {selectedMember.name?.charAt(0) || 'M'}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold truncate flex items-center gap-2">
                          <span>{selectedMember.name}</span>
                          {selectedMember.cardNumber && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-600 dark:text-purple-300">
                              {selectedMember.cardNumber}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 font-mono truncate mt-0.5">
                          <span>{selectedMember.email || 'No email'}</span>
                          <span>•</span>
                          <span>{selectedMember.phone || selectedMember.phoneNumber || 'No phone'}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedMember(null)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-500/15 rounded-xl transition-colors shrink-0 flex items-center gap-1"
                      title="Change recipient"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Change Member</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* 1. Direct Dropdown Selector */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                        <span>Option A: Select from Member Dropdown</span>
                        {isLoadingMembers && (
                          <span className="text-purple-500 flex items-center gap-1 text-[10px]">
                            <RefreshCw className="w-3 h-3 animate-spin" /> Loading...
                          </span>
                        )}
                      </label>
                      <select
                        value={selectedMember?.id || ''}
                        onChange={(e) => {
                          const found = memberList.find(m => String(m.id) === e.target.value);
                          if (found) {
                            setSelectedMember(found);
                            setMemberSearch('');
                          }
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-purple-500"
                      >
                        <option value="">-- Click to Select a Member ({memberList.length} available) --</option>
                        {memberList.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name} {m.cardNumber ? `[${m.cardNumber}]` : ''} — {m.email || m.phone || m.phoneNumber || 'No contact'}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 2. Instant Search Filter & List */}
                    <div className="space-y-1.5 pt-1">
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Option B: Or Search &amp; Click
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Type name, email, phone number, or card barcode..."
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                          className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-purple-500 transition-colors"
                        />
                        {isLoadingMembers && (
                          <RefreshCw className="w-3.5 h-3.5 absolute right-3 top-3 text-purple-500 animate-spin" />
                        )}
                      </div>
                    </div>

                    {/* Scrollable Member List */}
                    <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5 border border-slate-200 dark:border-white/10 rounded-2xl bg-white/50 dark:bg-slate-900/50">
                      {filteredSearchMembers.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400 space-y-2">
                          <p>No matching members found.</p>
                          <button
                            type="button"
                            onClick={() => { setMemberSearch(''); loadAllMembers(); }}
                            className="text-[11px] text-purple-600 dark:text-purple-400 font-bold hover:underline inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Reload Full Member Directory</span>
                          </button>
                        </div>
                      ) : (
                        filteredSearchMembers.map(m => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => { setSelectedMember(m); setMemberSearch(''); }}
                            className="w-full p-2.5 text-left hover:bg-purple-500/10 flex items-center justify-between text-xs transition-all group cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-bold flex items-center justify-center text-xs shrink-0 group-hover:scale-105 transition-transform">
                                {m.name?.charAt(0) || 'M'}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors truncate">
                                  {m.name}
                                </div>
                                <div className="text-slate-400 font-mono text-[10.5px] truncate">
                                  {m.cardNumber ? `${m.cardNumber} • ` : ''}{m.email || m.phone || m.phoneNumber || 'No contact'}
                                </div>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold text-[10.5px] shrink-0 opacity-85 group-hover:opacity-100 transition-opacity">
                              Select
                            </span>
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
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setChannel('email')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                    channel === 'email'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/25'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-purple-400'
                  }`}
                >
                  <Mail className="w-5 h-5" />
                  <span>Email</span>
                </button>

                <button
                  type="button"
                  onClick={() => setChannel('whatsapp')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all ${
                    channel === 'whatsapp'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  <MessageSquare className="w-5 h-5" />
                  <span>WhatsApp</span>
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

            {/* Email Subject (if email) */}
            {channel === 'email' && (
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
            {channel === 'email' && (
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 shadow-sm p-4 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-white/5">
                  <div className="w-7 h-7 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs">
                    LIB
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                      {activeTenant?.name || 'Library System'} &lt;notifications@libraricore.com&gt;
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

            {/* WhatsApp Chat Simulation */}
            {channel === 'whatsapp' && (
              <div className="rounded-2xl border border-emerald-500/20 bg-slate-900 p-4 space-y-3 text-white">
                <div className="flex items-center justify-between text-[11px] text-emerald-400 pb-1 border-b border-white/10">
                  <span className="flex items-center gap-1.5 font-bold">
                    <MessageSquare size={13} />
                    WhatsApp • {selectedMember?.phone || '+1 (555) 019-2834'}
                  </span>
                  <span className="text-[10px] text-slate-400">Online</span>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[88%] bg-[#005c4b] text-white p-3 rounded-2xl rounded-tl-none text-xs leading-relaxed whitespace-pre-line shadow-md">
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
            <p className="text-xs text-slate-400">Live delivery records across email, WhatsApp, and in-app alerts</p>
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
