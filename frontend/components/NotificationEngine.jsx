'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Send,
  Mail,
  MessageSquare,
  Smartphone,
  Play,
  CheckCircle2,
  Clock,
  Bell,
  CheckCheck,
  Filter,
  Search,
  SlidersHorizontal,
  X,
  AlertTriangle,
  Info,
  ShieldAlert,
  BookOpen,
  ShoppingBag,
  DollarSign,
  FileText,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { api } from '../lib/api';

const NOTIF_TABS = [
  { id: 'all', label: 'All Notifications' },
  { id: 'unread', label: 'Unread' },
  { id: 'alerts', label: 'Alerts & Warnings' },
  { id: 'reminders', label: 'Reminders' },
  { id: 'system', label: 'System & Security' }
];

const CATEGORIES = [
  { id: 'all', label: 'All Modules' },
  { id: 'circulation', label: 'Circulation & Loans' },
  { id: 'members', label: 'Members' },
  { id: 'procurement', label: 'ERP & Procurement' },
  { id: 'budget', label: 'Fiscal Budgets' },
  { id: 'digital', label: 'Digital Library' },
  { id: 'reports', label: 'Reports & Analytics' },
  { id: 'security', label: 'Security & System' }
];

export default function NotificationEngine({
  notifications = [],
  refetchNotifications,
  onRefresh,
  members = [],
  activeTenant,
  activeRole,
  onNavigate
}) {
  const router = useRouter();
  const memberList = Array.isArray(members) ? members : (members?.data || []);

  const handleActionClick = (actionUrl) => {
    if (!actionUrl) return;
    if (typeof onNavigate === 'function') {
      onNavigate(actionUrl.replace(/^\//, ''));
    } else {
      router.push(actionUrl.startsWith('/') ? actionUrl : `/${actionUrl}`);
    }
  };
  const [activeTab, setActiveTab] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  // Dispatch & Preferences Modals
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showPrefModal, setShowPrefModal] = useState(false);
  const [isBatchRunning, setIsBatchRunning] = useState(false);

  const [dispatchForm, setDispatchForm] = useState({ recipientId: memberList[0]?.id || '', title: '', message: '', channel: 'email', priority: 'normal', category: 'circulation' });
  const [preferences, setPreferences] = useState({ inAppEnabled: true, emailEnabled: true, pushEnabled: true, smsEnabled: false });

  const loadNotificationsData = async () => {
    setIsLoading(true);
    try {
      const [listRes, countRes, prefRes] = await Promise.all([
        api.get(`/notifications?tab=${activeTab}&category=${selectedCategory}&search=${encodeURIComponent(searchQuery)}`).catch(() => []),
        api.get('/notifications/unread-count').catch(() => ({ unreadCount: 0 })),
        api.get('/notifications/preferences').catch(() => ({ inAppEnabled: true, emailEnabled: true, pushEnabled: true, smsEnabled: false }))
      ]);

      if (Array.isArray(listRes)) setItems(listRes);
      if (countRes) setUnreadCount(countRes.unreadCount || 0);
      if (prefRes) setPreferences(prefRes);
    } catch (err) {
      console.error('Error loading notifications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotificationsData();
  }, [activeTab, selectedCategory, searchQuery]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      await loadNotificationsData();
      if (refetchNotifications) refetchNotifications();
    } catch (err) {
      alert(err.message || 'Failed marking read');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      await loadNotificationsData();
      if (refetchNotifications) refetchNotifications();
    } catch (err) {
      alert(err.message || 'Failed marking all read');
    }
  };

  const handleDeleteNotif = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      await loadNotificationsData();
      if (refetchNotifications) refetchNotifications();
    } catch (err) {
      alert(err.message || 'Failed deleting notification');
    }
  };

  const handleDispatchSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/notifications', dispatchForm);
      setShowDispatchModal(false);
      setDispatchForm({ recipientId: members[0]?.id || '', title: '', message: '', channel: 'email', priority: 'normal', category: 'circulation' });
      await loadNotificationsData();
      if (refetchNotifications) refetchNotifications();
    } catch (err) {
      alert(err.message || 'Failed sending alert');
    }
  };

  const handleTriggerBatch = async () => {
    setIsBatchRunning(true);
    try {
      const res = await api.post('/notifications/batch-overdue');
      await loadNotificationsData();
      if (refetchNotifications) refetchNotifications();
      alert(res.created?.length > 0 ? `Sent ${res.created.length} overdue reminders!` : 'No overdue records requiring reminders.');
    } catch (err) {
      alert(err.message || 'Failed running overdue batch');
    } finally {
      setIsBatchRunning(false);
    }
  };

  const handleSavePreferences = async () => {
    try {
      await api.patch('/notifications/preferences', preferences);
      setShowPrefModal(false);
      alert('Notification preferences updated successfully');
    } catch (err) {
      alert(err.message || 'Failed saving preferences');
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'critical':
        return <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 uppercase">Critical</span>;
      case 'high':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 uppercase">High</span>;
      case 'low':
        return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-500/10 text-slate-500 uppercase">Low</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/10 text-indigo-600 dark:text-cyan-400 uppercase">Normal</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Bell className="text-purple-600 dark:text-purple-400" size={24} />
            Centralized Notifications Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time alerts, circulation reminders, procurement approvals, budget thresholds, and security audit logs
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            onClick={() => setShowDispatchModal(true)}
            className="h-9 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Send size={15} /> Dispatch Alert
          </button>
          <button
            onClick={handleTriggerBatch}
            disabled={isBatchRunning}
            className="h-9 px-3.5 rounded-xl text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <Play size={14} /> {isBatchRunning ? 'Running...' : 'Run Overdue Reminders'}
          </button>
          <button
            onClick={() => setShowPrefModal(true)}
            className="h-9 px-3.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-all flex items-center gap-2 whitespace-nowrap"
          >
            <SlidersHorizontal size={14} /> Settings
          </button>
        </div>
      </div>

      {/* Filter & Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-50 dark:bg-[#0b1329] p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold">
          {NOTIF_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-lg transition-all ${activeTab === t.id ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}
            >
              {t.label}
              {t.id === 'unread' && unreadCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-extrabold">{unreadCount}</span>
              )}
            </button>
          ))}
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs w-48 focus:w-60 transition-all text-slate-900 dark:text-white"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            {CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>

          <button
            onClick={handleMarkAllRead}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 transition-all flex items-center gap-1.5"
          >
            <CheckCheck size={14} /> Mark All Read
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        {isLoading ? (
          <div className="py-12 text-center text-xs text-slate-400 font-semibold">Loading notifications...</div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">🎉 You&apos;re all caught up!</p>
            <p className="text-xs text-slate-400">No notifications found matching your current filter settings.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  !item.isRead
                    ? 'bg-purple-500/[0.04] dark:bg-purple-500/10 border-purple-500/30 ring-1 ring-purple-500/20'
                    : 'bg-slate-50/50 dark:bg-[#0b1329]/50 border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    item.priority === 'critical' ? 'bg-rose-500/10 text-rose-500' : item.priority === 'high' ? 'bg-amber-500/10 text-amber-500' : 'bg-purple-500/10 text-purple-600 dark:text-purple-400'
                  }`}>
                    {item.category === 'procurement' ? <ShoppingBag size={18} /> : item.category === 'budget' ? <DollarSign size={18} /> : item.category === 'circulation' ? <BookOpen size={18} /> : <Bell size={18} />}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-white">{item.title}</span>
                      {getPriorityBadge(item.priority)}
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-100 dark:bg-slate-800 text-slate-500">{item.category}</span>
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.message}</p>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'Just now'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {item.actionUrl && (
                    <button
                      onClick={() => handleActionClick(item.actionUrl)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 transition-all flex items-center gap-1"
                    >
                      Action <ExternalLink size={12} />
                    </button>
                  )}
                  {!item.isRead && (
                    <button
                      onClick={() => handleMarkRead(item.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-all"
                      title="Mark as Read"
                    >
                      <CheckCircle2 size={16} />
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteNotif(item.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all"
                    title="Dismiss"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dispatch Custom Alert Modal */}
      {showDispatchModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
            <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Dispatch Notification Alert</h3>
              <button type="button" onClick={() => setShowDispatchModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"><X size={18} /></button>
            </div>
            <form id="dispatch-notification-form" onSubmit={handleDispatchSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3 text-xs">
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Target Member / User</label>
                <select value={dispatchForm.recipientId} onChange={(e) => setDispatchForm({ ...dispatchForm, recipientId: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white">
                  {memberList.map(m => (
                    <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Alert Title *</label>
                <input type="text" required value={dispatchForm.title} onChange={(e) => setDispatchForm({ ...dispatchForm, title: e.target.value })} placeholder="Reserved Book Ready" className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Message Content *</label>
                <textarea required rows={3} value={dispatchForm.message} onChange={(e) => setDispatchForm({ ...dispatchForm, message: e.target.value })} placeholder="Your reserved copy of Atomic Habits is available for pickup." className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white" />
              </div>
            </form>
            <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
              <button type="button" onClick={() => setShowDispatchModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">Cancel</button>
              <button type="submit" form="dispatch-notification-form" className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-md">Dispatch Notification</button>
            </div>
          </div>
        </div>
      )}

      {/* Preferences Modal */}
      {showPrefModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
            <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Notification Gateways</h3>
              <button type="button" onClick={() => setShowPrefModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"><X size={18} /></button>
            </div>
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3 text-xs">
              {[
                { key: 'inAppEnabled', label: 'In-App Notifications', desc: 'Header bell badge & notification center feed' },
                { key: 'emailEnabled', label: 'Email Gateway', desc: 'Overdue reminders, return receipts & invoices' },
                { key: 'pushEnabled', label: 'Web Push Gateway', desc: 'Instant desktop push alerts for urgent events' },
                { key: 'smsEnabled', label: 'SMS Gateway', desc: 'Mobile text messages for instant alerts' }
              ].map(row => (
                <div key={row.key} className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{row.label}</p>
                    <p className="text-[10px] text-slate-400">{row.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(preferences[row.key])}
                    onChange={(e) => setPreferences({ ...preferences, [row.key]: e.target.checked })}
                    className="w-4 h-4 rounded text-purple-600"
                  />
                </div>
              ))}
            </div>
            <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
              <button type="button" onClick={() => setShowPrefModal(false)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition">Cancel</button>
              <button onClick={handleSavePreferences} className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-md">Save Preferences</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
