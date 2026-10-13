'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import GuestMetricsCards from './guests/GuestMetricsCards';
import GuestDirectoryTable from './guests/GuestDirectoryTable';
import GuestVisitsTable from './guests/GuestVisitsTable';
import GuestRequestsTable from './guests/GuestRequestsTable';
import GuestEnquiriesTable from './guests/GuestEnquiriesTable';
import GuestEventsTable from './guests/GuestEventsTable';
import GuestActivityTable from './guests/GuestActivityTable';
import GuestReportsView from './guests/GuestReportsView';
import GuestAddModal from './guests/GuestAddModal';
import GuestPassModal from './guests/GuestPassModal';
import GuestConvertModal from './guests/GuestConvertModal';
import GuestCheckInOutModal from './guests/GuestCheckInOutModal';
import GuestAddEnquiryModal from './guests/GuestAddEnquiryModal';
import GuestAddEditEventModal from './guests/GuestAddEditEventModal';
import {
  Users,
  UserPlus,
  LogIn,
  LogOut,
  QrCode,
  Search,
  Filter,
  RefreshCw,
  Clock,
  Building2,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  Printer,
  ShieldCheck,
  Zap,
  Sparkles,
  TrendingUp,
  Ban,
  Unlock,
  UserCheck,
  Calendar,
  Send,
  MessageSquare,
  Activity,
  BarChart3,
  Download,
  Check,
  Layers,
  HelpCircle,
  Info
} from 'lucide-react';

export default function GuestManagement({ user, activeTenant, branches = [], initialTab }) {
  const { activeBranchId } = useBranch();
  const normRole = (user?.role || 'tenant_admin').toLowerCase();
  const isAdmin = normRole === 'tenant_admin' || normRole === 'super_admin';
  const isLibrarian = normRole === 'librarian';
  const isAssistant = normRole === 'assistant_librarian';

  // Subtabs mapping:
  // Admin: dashboard, all, requests, visits, enquiries, events, activity, reports
  // Librarian: dashboard, all, requests, visits, enquiries, events
  // Assistant: all (Guests), visits (Today's Visits), requests (Assigned Requests), enquiries (Assigned Enquiries)
  const defaultTab = initialTab || (isAssistant ? 'all' : 'dashboard');
  const [activeTab, setActiveTab] = useState(defaultTab);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const [metrics, setMetrics] = useState(null);
  const [visitors, setVisitors] = useState([]);
  const [visits, setVisits] = useState([]);
  const [requests, setRequests] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [events, setEvents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [actionSuccess, setActionSuccess] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCheckInOutModal, setShowCheckInOutModal] = useState(false);
  const [showAddEnquiryModal, setShowAddEnquiryModal] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventModalMode, setEventModalMode] = useState('add'); // 'add' | 'edit'
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [checkInOutMode, setCheckInOutMode] = useState('in'); // 'in' or 'out'
  const [checkInOutVisitor, setCheckInOutVisitor] = useState(null);
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [passData, setPassData] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Convert Modal Form
  const [convertPlan, setConvertPlan] = useState('standard');

  // Enquiry Reply
  const [replyingEnquiryId, setReplyingEnquiryId] = useState(null);
  const [enquiryReplyText, setEnquiryReplyText] = useState('');

  // Form State
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    guestType: 'general',
    institution: '',
    purposeOfVisit: '',
    permittedAreas: ['reading_room'],
    identificationType: 'government_id',
    identificationNumber: '',
    validHours: '24',
    branchId: '',
    autoCheckIn: true,
    checkInTime: '',
    expectedCheckOutTime: ''
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mRes, vRes, rRes, viRes, eRes, evRes, actRes] = await Promise.all([
        api.get('/guest-management/metrics').catch(() => null),
        api.get(`/guest-management/visitors?search=${encodeURIComponent(search)}&status=${statusFilter}&guestType=${typeFilter}`).catch(() => null),
        api.get('/guest-management/requests/all').catch(() => null),
        api.get('/guest-management/visits/all').catch(() => null),
        api.get('/guest-management/enquiries/all').catch(() => null),
        api.get('/guest-events').catch(() => api.get('/guest-management/events').catch(() => null)),
        api.get('/guest-management/activity').catch(() => api.get('/audit-logs?limit=50').catch(() => null))
      ]);
      if (mRes !== null) setMetrics(mRes);
      if (vRes?.visitors !== undefined) setVisitors(vRes.visitors || []);
      if (rRes?.requests !== undefined) setRequests(rRes.requests || []);
      if (viRes?.visits !== undefined) setVisits(viRes.visits || []);
      if (eRes?.enquiries !== undefined) setEnquiries(eRes.enquiries || []);
      if (evRes?.events !== undefined) setEvents(evRes.events || []);
      if (actRes?.logs !== undefined) {
        setActivityLogs(actRes.logs || []);
      } else if (Array.isArray(actRes)) {
        setActivityLogs(actRes);
      }
    } catch (err) {
      setError(err.message || 'Failed to load guest management data.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleConvertMember = async (guestId) => {
    if (isAssistant) {
      alert('Assistant Librarians do not have permission to convert guests to members.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/guests/${guestId}/convert-member`, { membershipType: convertPlan });
      setActionSuccess(res.message || 'Guest converted to member successfully!');
      setShowConvertModal(false);
      setTimeout(() => setActionSuccess(''), 4000);
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to convert guest to member.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBlockGuest = async (guestId) => {
    if (isAssistant) {
      alert('Assistant Librarians do not have permission to block guests.');
      return;
    }
    try {
      await api.post(`/guests/${guestId}/block`, { reason: 'Blocked by staff desk' });
      setActionSuccess('Guest has been blocked.');
      setTimeout(() => setActionSuccess(''), 3000);
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to block guest.');
    }
  };

  const handleUnblockGuest = async (guestId) => {
    if (isAssistant) {
      alert('Assistant Librarians do not have permission to unblock guests.');
      return;
    }
    try {
      await api.post(`/guests/${guestId}/unblock`, {});
      setActionSuccess('Guest has been unblocked.');
      setTimeout(() => setActionSuccess(''), 3000);
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to unblock guest.');
    }
  };

  const handleAddEnquiry = async (enquiryData) => {
    setSubmitting(true);
    try {
      await api.post('/guest-enquiries', enquiryData);
      setActionSuccess('Enquiry logged successfully!');
      setShowAddEnquiryModal(false);
      setTimeout(() => setActionSuccess(''), 3500);
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEvent = async (eventData) => {
    setSubmitting(true);
    try {
      if (eventModalMode === 'edit' && selectedEvent) {
        await api.put(`/guest-events/${selectedEvent.id}`, eventData);
        setActionSuccess('Event updated successfully!');
      } else {
        await api.post('/guest-events', eventData);
        setActionSuccess('Event scheduled successfully!');
      }
      setShowEventModal(false);
      setSelectedEvent(null);
      setTimeout(() => setActionSuccess(''), 3500);
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await api.delete(`/guest-events/${eventId}`);
      setActionSuccess('Event deleted successfully.');
      setTimeout(() => setActionSuccess(''), 3500);
      loadData();
    } catch (err) {
      alert(err.message || 'Failed to delete event.');
    }
  };

  const handleResolveEnquiry = async (enquiryId) => {
    try {
      await api.patch(`/guest-enquiries/${enquiryId}`, { response: enquiryReplyText || 'Addressed by library staff.', status: 'resolved' });
      setActionSuccess('Enquiry marked as resolved!');
      setReplyingEnquiryId(null);
      setEnquiryReplyText('');
      setTimeout(() => setActionSuccess(''), 3000);
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to resolve enquiry.');
    }
  };

  const handleUpdateRequestStatus = async (reqId, newStatus) => {
    try {
      await api.put(`/guest-requests/${reqId}`, { status: newStatus, responseNotes: `Processed by ${user?.full_name || 'Staff'}` });
      setActionSuccess(`Request ${newStatus} successfully!`);
      setTimeout(() => setActionSuccess(''), 3000);
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to update request.');
    }
  };

  const resetGuestForm = () => {
    setForm({
      fullName: '',
      email: '',
      phone: '',
      guestType: 'general',
      institution: '',
      purposeOfVisit: '',
      permittedAreas: ['reading_room'],
      identificationType: 'government_id',
      identificationNumber: '',
      validHours: '24',
      branchId: activeBranchId || '',
      autoCheckIn: true,
      checkInTime: '',
      expectedCheckOutTime: ''
    });
  };

  const handleAddGuest = async (e) => {
    if (e) e.preventDefault();

    const idNumber = (form.identificationNumber || form.governmentId || '').trim();
    if (!idNumber) {
      alert('Government ID is required for visitor registration.');
      return;
    }

    if (form.phone && form.phone.trim().length > 0) {
      const cleanPhone = form.phone.trim().replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        alert('Phone Number must be exactly 10 digits (0–9).');
        return;
      }
    }

    setSubmitting(true);
    try {
      const cleanPhone = form.phone ? form.phone.trim().replace(/\D/g, '').slice(0, 10) : '';
      const payload = {
        ...form,
        identificationNumber: idNumber,
        governmentId: idNumber,
        identificationType: form.identificationType || 'government_id',
        phone: cleanPhone || null,
        branchId: form.branchId || activeBranchId || null,
        autoCheckIn: form.autoCheckIn !== false,
        checkInTime: form.checkInTime ? new Date(form.checkInTime).toISOString() : null,
        expectedCheckOutTime: form.expectedCheckOutTime ? new Date(form.expectedCheckOutTime).toISOString() : null
      };
      await api.post('/guests', payload);
      setShowAddModal(false);
      setActionSuccess('Guest registered successfully!');
      setTimeout(() => setActionSuccess(''), 3000);
      resetGuestForm();
      await loadData();
    } catch (err) {
      alert(err.message || 'Failed to register guest.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenCheckIn = (visitor) => {
    setCheckInOutVisitor(visitor);
    setCheckInOutMode('in');
    setShowCheckInOutModal(true);
  };

  const handleOpenCheckOut = (visitor) => {
    setCheckInOutVisitor(visitor);
    setCheckInOutMode('out');
    setShowCheckInOutModal(true);
  };

  const handleConfirmCheckInOut = async ({ visitorId, mode, timestamp, notes }) => {
    setSubmitting(true);
    try {
      if (mode === 'in') {
        await api.post(`/guests/${visitorId}/check-in`, { checkInTime: timestamp, notes: notes || 'Desk fast check-in' });
        setActionSuccess('Guest checked in successfully!');
      } else {
        await api.post(`/guests/${visitorId}/check-out`, { checkOutTime: timestamp, notes: notes || 'Desk check-out' });
        setActionSuccess('Guest checked out successfully!');
      }
      setShowCheckInOutModal(false);
      setTimeout(() => setActionSuccess(''), 3000);
      await loadData();
    } catch (err) {
      alert(err.message || `${mode === 'in' ? 'Check-in' : 'Check-out'} failed.`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckIn = async (visitorOrId) => {
    const visitor = typeof visitorOrId === 'object' ? visitorOrId : visitors.find(v => v.id === visitorOrId);
    if (visitor) {
      handleOpenCheckIn(visitor);
    }
  };

  const handleCheckOut = async (visitorOrId) => {
    const visitor = typeof visitorOrId === 'object' ? visitorOrId : visitors.find(v => v.id === visitorOrId);
    if (visitor) {
      handleOpenCheckOut(visitor);
    }
  };

  const handleGeneratePass = async (visitor) => {
    try {
      setSelectedVisitor(visitor);
      const res = await api.post(`/guests/${visitor.id}/pass`, {});
      setPassData(res.pass);
      setShowPassModal(true);
    } catch (err) {
      alert(err.message || 'Failed to generate visitor pass.');
    }
  };

  const handleExportCsv = () => {
    if (isAssistant) {
      alert('Assistant Librarians do not have permission to export reports.');
      return;
    }
    const headers = ['Guest Code,Full Name,Email,Phone,Type,Institution,Purpose,Status,Membership Status,Created At'];
    const rows = visitors.map(v =>
      `"${v.guest_code}","${v.full_name}","${v.email || ''}","${v.phone || ''}","${v.guest_type}","${v.institution || ''}","${v.purpose_of_visit}","${v.status}","${v.membership_status}","${v.created_at}"`
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    document.body.removeChild(link);
  };

  if (loading && !metrics && visitors.length === 0) {
    return (
      <div className="space-y-6">
        <div className="h-20 bg-white/70 dark:bg-[#111a30]/70 rounded-2xl skeleton-shimmer" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white/70 dark:bg-[#111a30]/70 skeleton-shimmer" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-white/70 dark:bg-[#111a30]/70 skeleton-shimmer" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. Header with Role Scoping Badge */}
      <div className="glass-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-purple-500/20 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Users className="text-purple-600 dark:text-purple-400" size={24} />
              {isAdmin ? 'Guest Management & Visitor Control' : (isAssistant ? 'Assistant Guest & Visitor Desk' : 'Librarian Guest Operations Console')}
            </h1>
            <span className="badge badge-standard text-[10px] font-extrabold uppercase">{normRole.replace('_', ' ')}</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">
            {isAdmin ? 'Guest registry, visitor pass generation, and member conversion workflows' : (isAssistant ? 'Front-desk walk-in registration, check-in/out, and visitor assistance' : 'Visitor tracking, pass issuance, requests, and enquiry response')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button onClick={loadData} disabled={loading} className="btn btn-secondary text-xs rounded-xl flex items-center gap-1.5">
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
          {isAdmin && (
            <button onClick={handleExportCsv} className="btn btn-secondary text-xs rounded-xl flex items-center gap-1.5">
              <Download size={13} /> Export CSV
            </button>
          )}
          <button
            onClick={() => {
              resetGuestForm();
              setShowAddModal(true);
            }}
            className="btn btn-primary text-xs rounded-xl flex items-center gap-1.5 shadow-md"
          >
            <UserPlus size={14} /> + Register Walk-in
          </button>
        </div>
      </div>

      {/* Action Success Alert */}
      {actionSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-2">
          <CheckCircle2 size={16} /> {actionSuccess}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 font-bold flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadData} className="underline font-black">Retry</button>
        </div>
      )}

      {/* 2. Subtab Navigation Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 text-xs font-bold custom-scrollbar">
        {!isAssistant && (
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            <TrendingUp size={14} /> Dashboard
          </button>
        )}

        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
            activeTab === 'all' || activeTab === 'directory'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <Users size={14} /> {isAssistant ? 'Guests' : 'All Guests'}
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
            activeTab === 'all' || activeTab === 'directory'
              ? 'bg-white/25 text-white'
              : 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-300 dark:border-purple-800/40'
          }`}>
            {visitors.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
            activeTab === 'requests'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <Clock size={14} /> {isAssistant ? 'Assigned Requests' : 'Requests'}
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
            activeTab === 'requests'
              ? 'bg-white/25 text-white'
              : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800/40'
          }`}>
            {requests.filter(r => r.status === 'new' || r.status === 'pending').length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('visits')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
            activeTab === 'visits'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <LogIn size={14} /> {isAssistant ? "Today's Visits" : 'Visits'}
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
            activeTab === 'visits'
              ? 'bg-white/25 text-white'
              : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/40'
          }`}>
            {visits.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('enquiries')}
          className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
            activeTab === 'enquiries'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
          }`}
        >
          <MessageSquare size={14} /> {isAssistant ? 'Assigned Enquiries' : 'Enquiries'}
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
            activeTab === 'enquiries'
              ? 'bg-white/25 text-white'
              : 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/60 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800/40'
          }`}>
            {enquiries.filter(e => e.status !== 'resolved' && e.status !== 'closed').length}
          </span>
        </button>

        {!isAssistant && (
          <button
            onClick={() => setActiveTab('events')}
            className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
              activeTab === 'events'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
            }`}
          >
            <Sparkles size={14} /> Events
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === 'events'
                ? 'bg-white/25 text-white'
                : 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-300 dark:border-purple-800/40'
            }`}>
              {events.length}
            </span>
          </button>
        )}

        {isAdmin && (
          <>
            <button
              onClick={() => setActiveTab('activity')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
                activeTab === 'activity'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <Activity size={14} /> Activity
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'activity'
                  ? 'bg-white/25 text-white'
                  : 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-300 dark:border-purple-800/40'
              }`}>
                {activityLogs.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('reports')}
              className={`px-4 py-2.5 rounded-xl transition flex items-center gap-2 shrink-0 whitespace-nowrap cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              <BarChart3 size={14} /> Reports
            </button>
          </>
        )}
      </div>

      {/* 3. SUBTAB: DASHBOARD (Extracted for strict SRP) */}
      {activeTab === 'dashboard' && !isAssistant && (
        <GuestMetricsCards
          metrics={metrics}
          visitors={visitors}
          requests={requests}
        />
      )}

      {/* 4. SUBTAB: ALL GUESTS DIRECTORY (Extracted for strict SRP) */}
      {(activeTab === 'all' || activeTab === 'directory') && (
        <GuestDirectoryTable
          visitors={visitors}
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          isAssistant={isAssistant}
          isAdmin={isAdmin}
          onCheckIn={handleCheckIn}
          onCheckOut={handleCheckOut}
          onGeneratePass={handleGeneratePass}
          onOpenConvertModal={(g) => {
            setSelectedVisitor(g);
            setShowConvertModal(true);
          }}
          onBlockGuest={handleBlockGuest}
          onUnblockGuest={handleUnblockGuest}
        />
      )}

      {/* 5. SUBTAB: VISITS DESK (Extracted for strict SRP) */}
      {activeTab === 'visits' && (
        <GuestVisitsTable
          visits={visits}
          isAssistant={isAssistant}
        />
      )}

      {/* 6. SUBTAB: REQUESTS QUEUE (Extracted for strict SRP) */}
      {activeTab === 'requests' && (
        <GuestRequestsTable
          requests={requests}
          isAssistant={isAssistant}
          onUpdateRequestStatus={handleUpdateRequestStatus}
        />
      )}

      {/* 7. SUBTAB: ENQUIRIES & COMMUNICATIONS (Extracted for strict SRP) */}
      {activeTab === 'enquiries' && (
        <GuestEnquiriesTable
          enquiries={enquiries}
          isAssistant={isAssistant}
          replyingEnquiryId={replyingEnquiryId}
          setReplyingEnquiryId={setReplyingEnquiryId}
          enquiryReplyText={enquiryReplyText}
          setEnquiryReplyText={setEnquiryReplyText}
          onResolveEnquiry={handleResolveEnquiry}
          onOpenAddModal={() => setShowAddEnquiryModal(true)}
        />
      )}

      {/* 8. SUBTAB: EVENTS & REGISTRATIONS (Extracted for strict SRP) */}
      {activeTab === 'events' && !isAssistant && (
        <GuestEventsTable
          events={events}
          isAssistant={isAssistant}
          isAdmin={isAdmin}
          isLibrarian={isLibrarian}
          onOpenAddModal={() => {
            setEventModalMode('add');
            setSelectedEvent(null);
            setShowEventModal(true);
          }}
          onOpenEditModal={(ev) => {
            setEventModalMode('edit');
            setSelectedEvent(ev);
            setShowEventModal(true);
          }}
          onDeleteEvent={handleDeleteEvent}
        />
      )}

      {/* 9. SUBTAB: GUEST ACTIVITY (Extracted for strict SRP) */}
      {activeTab === 'activity' && isAdmin && (
        <GuestActivityTable activityLogs={activityLogs} />
      )}

      {/* 10. SUBTAB: GUEST REPORTS (Extracted for strict SRP) */}
      {activeTab === 'reports' && isAdmin && (
        <GuestReportsView
          visitors={visitors}
          onExportCsv={handleExportCsv}
        />
      )}

      {/* ── MODAL 1: REGISTER NEW WALK-IN GUEST (Extracted for strict SRP) ── */}
      <GuestAddModal
        isOpen={showAddModal}
        form={form}
        setForm={setForm}
        branches={branches}
        activeBranchId={activeBranchId}
        submitting={submitting}
        onClose={() => {
          setShowAddModal(false);
          resetGuestForm();
        }}
        onSubmit={handleAddGuest}
      />

      {/* ── MODAL 2: QR VISITOR PASS (Extracted for strict SRP) ── */}
      <GuestPassModal
        isOpen={Boolean(showPassModal && passData)}
        passData={passData}
        onClose={() => setShowPassModal(false)}
      />

      {/* ── MODAL 3: CONVERT GUEST TO MEMBER (Extracted for strict SRP) ── */}
      <GuestConvertModal
        isOpen={Boolean(showConvertModal && selectedVisitor)}
        visitor={selectedVisitor}
        convertPlan={convertPlan}
        setConvertPlan={setConvertPlan}
        submitting={submitting}
        onClose={() => setShowConvertModal(false)}
        onConfirm={handleConvertMember}
      />

      {/* ── MODAL 4: CHECK-IN / CHECK-OUT TIME MODAL ── */}
      <GuestCheckInOutModal
        isOpen={showCheckInOutModal}
        mode={checkInOutMode}
        visitor={checkInOutVisitor}
        submitting={submitting}
        onClose={() => {
          setShowCheckInOutModal(false);
          setCheckInOutVisitor(null);
        }}
        onConfirm={handleConfirmCheckInOut}
      />

      {/* ── MODAL 5: LOG NEW GUEST ENQUIRY ── */}
      <GuestAddEnquiryModal
        isOpen={showAddEnquiryModal}
        branches={branches}
        activeBranchId={activeBranchId}
        submitting={submitting}
        onClose={() => setShowAddEnquiryModal(false)}
        onSubmit={handleAddEnquiry}
      />

      {/* ── MODAL 6: SCHEDULE / EDIT GUEST EVENT ── */}
      <GuestAddEditEventModal
        isOpen={showEventModal}
        mode={eventModalMode}
        eventData={selectedEvent}
        branches={branches}
        activeBranchId={activeBranchId}
        submitting={submitting}
        onClose={() => {
          setShowEventModal(false);
          setSelectedEvent(null);
        }}
        onSubmit={handleSaveEvent}
      />
    </div>
  );
}
