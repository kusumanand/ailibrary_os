'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Bookmark,
  Calendar,
  Clock,
  CreditCard,
  QrCode,
  ShieldCheck,
  Sparkles,
  Search,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  X,
  FileText,
  DollarSign,
  Send,
  MessageSquare,
  HelpCircle,
  Lock,
  User,
  Star,
  ExternalLink,
  ChevronRight,
  Eye,
  Download,
  Printer,
  Layers,
  Heart,
  BookMarked,
  Bell,
  Sliders,
  LogOut,
  Building2,
  Check
} from 'lucide-react';
import { api, clearAuth } from '../lib/api';
import PayFineModal from './member-portal/PayFineModal';
import ReceiptInvoiceModal from './member-portal/ReceiptInvoiceModal';
import CreateSupportTicketModal from './member-portal/CreateSupportTicketModal';
import TicketThreadModal from './member-portal/TicketThreadModal';
import ChangePasswordModal from './member-portal/ChangePasswordModal';
import SubmitReviewModal from './member-portal/SubmitReviewModal';
import KpiCard from './ui/KpiCard';

const MEMBER_TABS = [
  { id: 'overview', label: 'Overview Hub', icon: Sparkles },
  { id: 'loans', label: 'My Loans & Renewals', icon: RefreshCw },
  { id: 'reservations', label: 'Holds & Queue', icon: Clock },
  { id: 'wishlist', label: 'Wishlist & Saved', icon: Heart },
  { id: 'reading_history', label: 'Reading History', icon: BookMarked },
  { id: 'fines', label: 'Fines & Wallet', icon: DollarSign },
  { id: 'digital_pass', label: 'Digital Library Pass', icon: QrCode },
  { id: 'support', label: 'Support & Desk', icon: HelpCircle },
  { id: 'profile', label: 'Profile & Security', icon: User }
];

export default function MemberPortal({ activeTenant, user, initialTab = 'overview', onNavigate = () => {} }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [dashboardData, setDashboardData] = useState(null);
  const [loans, setLoans] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [finesData, setFinesData] = useState({ fines: [], payments: [] });
  const [readingHistory, setReadingHistory] = useState({ data: [], pagination: {} });
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketMessages, setTicketMessages] = useState([]);
  const [preferences, setPreferences] = useState({
    inAppEnabled: true,
    emailEnabled: true,
    whatsappEnabled: true,
    pushEnabled: true,
    smsEnabled: false
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  // Modals
  const [showPayModal, setShowPayModal] = useState(null);
  const [payMethod, setPayMethod] = useState('online_wallet');
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketForm, setTicketForm] = useState({ category: 'general', subject: '', description: '', priority: 'normal' });
  const [replyText, setReplyText] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showReviewModal, setShowReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, reviewTitle: '', reviewText: '' });

  // Profile & Preferences Edit
  const [profileForm, setProfileForm] = useState({ phone: '', address: '', city: '', state: '', pincode: '' });
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isSavingPreferences, setIsSavingPreferences] = useState(false);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const loadPortalData = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [dashRes, loansRes, wishRes, finesRes, historyRes, ticketsRes, prefRes] = await Promise.all([
        api.get('/member/dashboard').catch((err) => { throw err; }),
        api.get('/member/loans').catch(() => []),
        api.get('/member/wishlist').catch(() => []),
        api.get('/member/fines').catch(() => ({ fines: [], payments: [] })),
        api.get('/member/reading-history').catch(() => ({ data: [], pagination: {} })),
        api.get('/member/support-tickets').catch(() => []),
        api.get('/member/preferences').catch(() => null)
      ]);

      if (dashRes) {
        setDashboardData(dashRes);
        if (dashRes.profile) {
          setProfileForm({
            phone: dashRes.profile.phone || '',
            address: dashRes.profile.address || '',
            city: dashRes.profile.city || '',
            state: dashRes.profile.state || '',
            pincode: dashRes.profile.pincode || ''
          });
        }
      }
      if (Array.isArray(loansRes)) setLoans(loansRes);
      if (Array.isArray(wishRes)) setWishlist(wishRes);
      if (finesRes) setFinesData(finesRes);
      if (historyRes) setReadingHistory(historyRes);
      if (Array.isArray(ticketsRes)) setTickets(ticketsRes);
      if (prefRes) {
        setPreferences({
          inAppEnabled: prefRes.inAppEnabled ?? true,
          emailEnabled: prefRes.emailEnabled ?? true,
          whatsappEnabled: prefRes.whatsappEnabled ?? true,
          pushEnabled: prefRes.pushEnabled ?? true,
          smsEnabled: prefRes.smsEnabled ?? false
        });
      }
    } catch (err) {
      console.error('Error loading member portal data:', err);
      setLoadError(err.message || 'Failed to load member portal data. Please check your connection and retry.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  // Actions
  const handleRenewBook = async (loanId) => {
    setActionMessage('');
    setActionError('');
    try {
      const res = await api.post(`/member/loans/${loanId}/renew`);
      setActionMessage(res.message || 'Book renewed successfully!');
      await loadPortalData();
    } catch (err) {
      setActionError(err.message || 'Renewal failed. Limit reached or title is reserved.');
    }
  };

  const handleCancelReservation = async (reservationId) => {
    if (!confirm('Are you sure you want to cancel this book reservation?')) return;
    try {
      await api.delete(`/reservations/${reservationId}`);
      setActionMessage('Reservation cancelled successfully.');
      await loadPortalData();
    } catch (err) {
      setActionError(err.message || 'Failed to cancel reservation');
    }
  };

  const handleToggleWishlist = async (bookId) => {
    const isInWishlist = wishlist.some(item => item.bookId === bookId);
    try {
      if (isInWishlist) {
        await api.delete(`/member/wishlist/${bookId}`);
        setActionMessage('Removed from wishlist');
      } else {
        await api.post(`/member/wishlist/${bookId}`);
        setActionMessage('Added to your wishlist!');
      }
      await loadPortalData();
    } catch (err) {
      setActionError(err.message || 'Failed to update wishlist');
    }
  };

  const handleRemoveWishlist = async (bookId) => {
    try {
      await api.delete(`/member/wishlist/${bookId}`);
      setActionMessage('Removed from wishlist');
      await loadPortalData();
    } catch (err) {
      setActionError(err.message || 'Failed removing from wishlist');
    }
  };

  const handlePayFineSubmit = async (e) => {
    e.preventDefault();
    if (!showPayModal) return;
    try {
      const res = await api.post(`/member/fines/${showPayModal.circulationId}/pay`, {
        paymentMethod: payMethod,
        amount: showPayModal.unpaidAmount
      });
      setShowPayModal(null);
      setSelectedReceipt(res.receipt);
      setActionMessage(res.message);
      await loadPortalData();
    } catch (err) {
      alert(err.message || 'Failed processing fine payment');
    }
  };

  const resetTicketForm = () => {
    setTicketForm({ category: 'general', subject: '', description: '', priority: 'normal' });
  };

  const resetPasswordForm = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const resetReviewForm = () => {
    setReviewForm({ rating: 5, reviewTitle: '', reviewText: '' });
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      await api.post('/member/support-tickets', ticketForm);
      setShowTicketModal(false);
      resetTicketForm();
      setActionMessage('Support ticket created! A librarian will review your request.');
      await loadPortalData();
    } catch (err) {
      alert(err.message || 'Failed creating ticket');
    }
  };

  const handleViewTicket = async (ticket) => {
    try {
      const res = await api.get(`/member/support-tickets/${ticket.id}`);
      setSelectedTicket(res.ticket);
      setTicketMessages(res.messages || []);
    } catch (err) {
      alert(err.message || 'Failed loading ticket thread');
    }
  };

  const handleSendTicketReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;
    try {
      await api.post(`/member/support-tickets/${selectedTicket.id}/reply`, { message: replyText });
      setReplyText('');
      const res = await api.get(`/member/support-tickets/${selectedTicket.id}`);
      setTicketMessages(res.messages || []);
    } catch (err) {
      alert(err.message || 'Failed sending reply');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      await api.patch('/members/me/profile', profileForm);
      setActionMessage('Profile details updated successfully!');
      await loadPortalData();
    } catch (err) {
      setActionError(err.message || 'Failed updating profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setIsSavingPreferences(true);
    try {
      await api.patch('/member/preferences', preferences);
      setActionMessage('Notification preferences saved successfully!');
    } catch (err) {
      setActionError(err.message || 'Failed saving notification preferences');
    } finally {
      setIsSavingPreferences(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('New password and confirmation do not match.');
      return;
    }
    try {
      await api.post('/member/security/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setShowPasswordModal(false);
      resetPasswordForm();
      alert('Password updated successfully!');
    } catch (err) {
      alert(err.message || 'Failed to update password');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!showReviewModal) return;
    try {
      await api.post(`/member/reviews/${showReviewModal.bookId}`, reviewForm);
      setShowReviewModal(null);
      resetReviewForm();
      setActionMessage('Thank you! Your book review and rating has been recorded.');
      await loadPortalData();
    } catch (err) {
      alert(err.message || 'Failed submitting review');
    }
  };

  const handleLogout = () => {
    clearAuth();
    window.location.href = '/login';
  };

  // Skeleton Loading State
  if (isLoading && !dashboardData) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="h-12 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-80 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  // Error State with Retry
  if (loadError && !dashboardData) {
    return (
      <div className="min-h-[400px] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-rose-500/10 border border-rose-500/20 rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-500 flex items-center justify-center mx-auto">
            <AlertTriangle size={28} />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Failed to Load Member Portal</h3>
          <p className="text-xs text-rose-600 dark:text-rose-300">{loadError}</p>
          <button
            onClick={loadPortalData}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition shadow-md flex items-center gap-2 mx-auto"
          >
            <RefreshCw size={14} /> Retry Loading
          </button>
        </div>
      </div>
    );
  }

  const metrics = dashboardData?.metrics || {
    totalBorrowed: 0,
    dueSoonCount: 0,
    overdueCount: 0,
    activeReservations: 0,
    unpaidFines: 0,
    walletBalance: 0,
    wishlistCount: 0
  };

  const profile = dashboardData?.profile || {};
  const recommendations = dashboardData?.recommendations || [];
  const recentDigitalReads = dashboardData?.recentDigitalReads || [];

  return (
    <div className="space-y-6">
      {/* Toast Alert Feedback */}
      {actionMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} /> {actionMessage}
          </div>
          <button onClick={() => setActionMessage('')} className="text-emerald-500 hover:text-emerald-700"><X size={14} /></button>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} /> {actionError}
          </div>
          <button onClick={() => setActionError('')} className="text-rose-500 hover:text-rose-700"><X size={14} /></button>
        </div>
      )}

      {/* Hero Banner - Crisp Rich Indigo-Slate Gradient with High Contrast */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-indigo-700 via-indigo-800 to-slate-900 border border-indigo-500/30 p-4 sm:p-5 rounded-xl shadow-lg text-white relative overflow-hidden">
        <div className="space-y-1 z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Welcome back, {profile.name || user?.full_name || 'Standard Member'}
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/20 border border-white/30 text-white backdrop-blur-md">
              {profile.membershipPlan || 'Standard Member'}
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${profile.isActive ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/30' : 'bg-rose-500/30 text-rose-200'}`}>
              {profile.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <p className="text-xs text-slate-200">
            Card ID: <span className="font-mono font-bold text-cyan-300">{profile.cardNumber || 'LC-98214'}</span> &nbsp;|&nbsp; Branch: <span className="font-semibold text-white">{profile.branchName || 'Main Campus'}</span> &nbsp;|&nbsp; Borrow Limit: <span className="font-bold text-cyan-200">{profile.allowedBooks || 5} Books</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap z-10">
          <button
            onClick={() => onNavigate('books')}
            className="px-3.5 py-2 bg-white text-indigo-900 hover:bg-slate-100 text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition"
          >
            <Search size={13} /> Search Catalog
          </button>
          <button
            onClick={() => setActiveTab('digital_pass')}
            className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-semibold rounded-lg flex items-center gap-1.5 backdrop-blur-md transition"
          >
            <QrCode size={13} /> View Digital Pass
          </button>
        </div>
      </div>

      {/* KPI Metric Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard
          label="Active Loans"
          value={metrics.totalBorrowed}
          subtitle="Items currently on loan"
          icon={BookOpen}
          color="text-indigo-500"
        />
        <KpiCard
          label="Due Soon"
          value={metrics.dueSoonCount}
          subtitle="Due within 3 days"
          highlight={Boolean(metrics.dueSoonCount > 0)}
          badge={metrics.dueSoonCount > 0 ? 'Upcoming' : 'Clear'}
          badgeColor={metrics.dueSoonCount > 0 ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10' : 'text-slate-500 bg-slate-100 dark:bg-slate-800'}
          icon={Clock}
          color="text-amber-500"
        />
        <KpiCard
          label="Overdue"
          value={metrics.overdueCount}
          subtitle="Requires return"
          highlight={Boolean(metrics.overdueCount > 0)}
          badge={metrics.overdueCount > 0 ? 'Urgent' : 'None'}
          badgeColor={metrics.overdueCount > 0 ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10' : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'}
          icon={AlertTriangle}
          color="text-rose-500"
        />
        <KpiCard
          label="Active Holds"
          value={metrics.activeReservations}
          subtitle="Queue reservations"
          icon={BookMarked}
          color="text-purple-500"
        />
        <KpiCard
          label="Unpaid Fines"
          value={`₹${metrics.unpaidFines.toFixed(2)}`}
          subtitle="Outstanding balance"
          highlight={Boolean(metrics.unpaidFines > 0)}
          icon={DollarSign}
          color="text-rose-500"
        />
        <KpiCard
          label="Wallet Balance"
          value={`₹${metrics.walletBalance.toFixed(2)}`}
          subtitle="Preloaded credit"
          icon={CreditCard}
          color="text-emerald-500"
        />
      </div>

      {/* Quick Actions Bar */}
      <div className="bg-white dark:bg-[#111a30] p-3 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">
          Quick Actions
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
          <button
            onClick={() => onNavigate('books')}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center"
          >
            <Search size={14} className="text-indigo-500" /> Search Catalog
          </button>
          <button
            onClick={() => setActiveTab('loans')}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center"
          >
            <BookOpen size={14} className="text-indigo-500" /> My Borrowings
          </button>
          <button
            onClick={() => onNavigate('books')}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center"
          >
            <Clock size={14} className="text-purple-500" /> Reserve a Book
          </button>
          <button
            onClick={() => setActiveTab('loans')}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center"
          >
            <RefreshCw size={14} className="text-emerald-500" /> Renew Loan
          </button>
          <button
            onClick={() => onNavigate('digital_library')}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center"
          >
            <FileText size={14} className="text-cyan-500" /> Digital Library
          </button>
          <button
            onClick={() => setActiveTab('fines')}
            className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center"
          >
            <DollarSign size={14} className="text-rose-500" /> View Fines
          </button>
        </div>
      </div>

      {/* Sub-Navigation Strip */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs text-xs font-bold overflow-x-auto">
        {MEMBER_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW HUB                                                       */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Due Soon Warning Callout */}
          {dashboardData?.dueSoonLoans && dashboardData.dueSoonLoans.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shrink-0">
                  <Clock size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-amber-800 dark:text-amber-300">Books Due Soon for Return or Renewal</h4>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                    {dashboardData.dueSoonLoans.map(l => `"${l.title}" (${l.daysRemaining} days left)`).join(', ')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('loans')}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-600 text-white hover:bg-amber-500 whitespace-nowrap self-start sm:self-auto"
              >
                Manage Loans →
              </button>
            </div>
          )}

          {/* Continue Reading Section (if active digital progress exists) */}
          {recentDigitalReads.length > 0 && (
            <div className="bg-white dark:bg-[#111a30] rounded-3xl p-5 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <h3 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <BookOpen size={14} className="text-cyan-500" /> Continue Reading (Digital E-Books)
                </h3>
                <button onClick={() => onNavigate('digital_library')} className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline">
                  All E-Books →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {recentDigitalReads.map((read) => {
                  const progressPct = read.totalPages ? Math.round((read.currentPage / read.totalPages) * 100) : 0;
                  return (
                    <div key={read.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-14 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg overflow-hidden shrink-0 flex items-center justify-center font-bold text-indigo-400 text-xs border border-indigo-200 dark:border-indigo-800/40">
                          {read.coverUrl ? <img src={read.coverUrl} alt={read.title} className="w-full h-full object-cover" /> : read.title.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{read.title}</h5>
                          <p className="text-[10px] text-slate-500 line-clamp-1">{read.author}</p>
                          <p className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold mt-1">Page {read.currentPage || 1} of {read.totalPages || '?'}</p>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-cyan-500 h-full rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-slate-400">{progressPct}% completed</span>
                          <button
                            onClick={() => onNavigate('digital_library')}
                            className="font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-0.5"
                          >
                            Resume <ArrowRight size={10} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Active Loans Card */}
            <div className="lg:col-span-2 bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <BookOpen size={16} className="text-indigo-600" /> Currently Borrowed Books ({loans.filter(l => l.status === 'issued' || l.status === 'overdue').length})
                </h3>
                <button onClick={() => setActiveTab('loans')} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                  View All ({loans.length}) →
                </button>
              </div>

              {loans.filter(l => l.status === 'issued' || l.status === 'overdue').length === 0 ? (
                <div className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-2">
                  <BookOpen size={28} className="mx-auto text-slate-400 dark:text-slate-500" />
                  <p className="font-semibold text-xs text-slate-700 dark:text-slate-300">No books currently borrowed.</p>
                  <button onClick={() => onNavigate('books')} className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500">
                    Discover Catalog
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loans.filter(l => l.status === 'issued' || l.status === 'overdue').slice(0, 4).map((l) => (
                    <div key={l.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-14 bg-slate-100 dark:bg-[#0b1329] rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-800 flex items-center justify-center font-bold text-slate-400 text-xs">
                          {l.coverUrl ? <img src={l.coverUrl} alt={l.title} className="w-full h-full object-cover" /> : l.title.charAt(0)}
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{l.title}</h4>
                          <p className="text-[11px] text-slate-500">{l.author}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              l.daysRemaining < 0 ? 'bg-rose-500/10 text-rose-600' :
                              l.daysRemaining <= 3 ? 'bg-amber-500/10 text-amber-600' :
                              'bg-emerald-500/10 text-emerald-600'
                            }`}>
                              {l.daysRemaining < 0 ? `Overdue by ${Math.abs(l.daysRemaining)} days` : `Due in ${l.daysRemaining} days`}
                            </span>
                            <span className="text-[10px] text-slate-400">Due: {new Date(l.dueDate).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRenewBook(l.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 flex items-center gap-1 shrink-0"
                      >
                        <RefreshCw size={12} /> Renew
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Digital Reader Jump & Fines Summary */}
            <div className="space-y-6">
              {/* Digital Reader Card - Crisp Indigo Gradient */}
              <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 border border-indigo-500/30 p-6 rounded-3xl space-y-3 text-white shadow-xl">
                <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-wider">
                  <BookOpen size={15} /> DRM Digital Library
                </div>
                <h4 className="font-black text-sm text-white">Instant E-Books & Interactive Reading</h4>
                <p className="text-xs text-slate-200">Read catalog titles with highlights, night mode, bookmarks, and automated progress saving.</p>
                <button
                  onClick={() => onNavigate('digital_library')}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-white text-indigo-900 hover:bg-slate-100 shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  Open Digital Reader <ArrowRight size={14} />
                </button>
              </div>

              {/* Outstanding Fines Mini Card */}
              <div className="bg-white dark:bg-[#111a30] p-5 rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-xs uppercase text-slate-500">Fine Balance</h4>
                  <span className="font-mono font-black text-sm text-rose-600">₹{metrics.unpaidFines.toFixed(2)}</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  {metrics.unpaidFines > 0 ? 'Clear outstanding loan fines online using your library wallet balance.' : 'No outstanding fines on your account. Clear record!'}
                </p>
                <button
                  onClick={() => setActiveTab('fines')}
                  className="w-full py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 flex items-center justify-center gap-1.5"
                >
                  <DollarSign size={14} /> View Fines & Payments
                </button>
              </div>
            </div>
          </div>

          {/* Personalized Book Recommendations Section */}
          {recommendations.length > 0 && (
            <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <Sparkles size={16} className="text-amber-500" /> Recommended for You
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Curated from your borrowing history and favorite categories</p>
                </div>
                <button onClick={() => onNavigate('books')} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
                  Browse Catalog →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
                {recommendations.map((book) => {
                  const isInWishlist = wishlist.some(w => w.bookId === book.id);
                  return (
                    <div key={book.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2 hover:border-indigo-500/40 transition">
                      <div className="space-y-2">
                        <div className="w-full h-32 bg-slate-200 dark:bg-slate-800 rounded-xl overflow-hidden flex items-center justify-center font-bold text-slate-400 text-xs">
                          {book.coverUrl ? <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" /> : book.title.charAt(0)}
                        </div>
                        <div>
                          <h5 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{book.title}</h5>
                          <p className="text-[10px] text-slate-500 line-clamp-1">{book.author}</p>
                          <div className="flex items-center justify-between mt-1 text-[10px]">
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">{book.category}</span>
                            <span className="flex items-center gap-0.5 font-bold text-amber-500">
                              <Star size={10} className="fill-amber-400 text-amber-400" /> {book.avgRating || 4.5}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                        <button
                          onClick={() => handleToggleWishlist(book.id)}
                          className={`p-1.5 rounded-lg transition ${isInWishlist ? 'text-rose-500 bg-rose-500/10' : 'text-slate-400 hover:text-rose-500'}`}
                          title={isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
                        >
                          <Heart size={14} className={isInWishlist ? 'fill-rose-500' : ''} />
                        </button>
                        {book.isDigital ? (
                          <button
                            onClick={() => onNavigate('digital_library')}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-cyan-600 text-white hover:bg-cyan-500"
                          >
                            Read E-Book
                          </button>
                        ) : (
                          <button
                            onClick={() => onNavigate('books')}
                            className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-indigo-600 text-white hover:bg-indigo-500"
                          >
                            View Book
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: MY LOANS & RENEWALS                                                */}
      {/* ========================================================================= */}
      {activeTab === 'loans' && (
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">My Borrowed Books & Loan Ledger</h3>
              <p className="text-xs text-slate-500 mt-0.5">Manage current loans, review return due dates, and extend borrowings up to 3 times</p>
            </div>
            <button onClick={() => onNavigate('books')} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1">
              <Search size={13} /> Discover More Books
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Book & Author</th>
                  <th className="px-4 py-3">Barcode</th>
                  <th className="px-4 py-3">Borrowed On</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Days Left</th>
                  <th className="px-4 py-3">Renewals</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loans.length === 0 ? (
                  <tr><td colSpan={8} className="py-10 text-center text-slate-400">No borrowing records found.</td></tr>
                ) : (
                  loans.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/60 dark:hover:bg-[#16203a] transition-colors">
                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-12 bg-slate-100 dark:bg-[#0b1329] rounded-lg overflow-hidden shrink-0 border flex items-center justify-center font-bold text-slate-400 text-xs">
                            {l.coverUrl ? <img src={l.coverUrl} alt={l.title} className="w-full h-full object-cover" /> : l.title.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{l.title}</p>
                            <p className="text-[11px] text-slate-500">{l.author}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-indigo-600 dark:text-indigo-400 font-semibold">{l.barcode || 'BAR-98214'}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(l.issuedAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{new Date(l.dueDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        {l.status === 'returned' ? (
                          <span className="text-slate-400">Returned</span>
                        ) : (
                          <span className={`font-bold ${l.daysRemaining < 0 ? 'text-rose-600' : l.daysRemaining <= 3 ? 'text-amber-600' : 'text-emerald-600'}`}>
                            {l.daysRemaining < 0 ? `${Math.abs(l.daysRemaining)}d Overdue` : `${l.daysRemaining}d Left`}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold">{l.renewCount || 0} / 3</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          l.status === 'returned' ? 'bg-slate-100 text-slate-600' :
                          l.daysRemaining < 0 || l.status === 'overdue' ? 'bg-rose-100 text-rose-700' :
                          'bg-emerald-100 text-emerald-700'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {l.status !== 'returned' && (
                          <button
                            onClick={() => handleRenewBook(l.id)}
                            className="px-3 py-1 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition flex items-center gap-1 inline-flex"
                          >
                            <RefreshCw size={12} /> Renew (+14d)
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: HOLDS & QUEUE                                                      */}
      {/* ========================================================================= */}
      {activeTab === 'reservations' && (
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">My Active Book Reservations & Waitlist Queue</h3>
              <p className="text-xs text-slate-500 mt-0.5">When reserved titles are returned, notifications are dispatched for immediate counter pickup</p>
            </div>
            <button onClick={() => onNavigate('books')} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1">
              <Search size={13} /> Find Books to Hold
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Book Title</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Reserved On</th>
                  <th className="px-4 py-3">Queue Position</th>
                  <th className="px-4 py-3">Hold Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(dashboardData?.reservations || []).length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400">No active book hold requests.</td></tr>
                ) : (
                  (dashboardData?.reservations || []).map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{r.title}</td>
                      <td className="px-4 py-3 text-slate-500">{r.author}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">#{r.queuePosition || 1} in line</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 uppercase">
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleCancelReservation(r.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100"
                        >
                          Cancel Hold
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: WISHLIST & SAVED BOOKS                                             */}
      {/* ========================================================================= */}
      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white dark:bg-[#111a30] p-5 rounded-3xl border border-slate-200 dark:border-[#1e293b]">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">My Saved Wishlist ({wishlist.length})</h3>
              <p className="text-xs text-slate-500 mt-0.5">Keep track of upcoming reads and check copy availability in real-time</p>
            </div>
            <button onClick={() => onNavigate('books')} className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1.5">
              <Search size={14} /> Browse More Books
            </button>
          </div>

          {wishlist.length === 0 ? (
            <div className="bg-white dark:bg-[#111a30] rounded-3xl p-12 text-center text-slate-500 dark:text-slate-400 space-y-3 border border-slate-300 dark:border-[#2e3c59]">
              <Bookmark size={36} className="mx-auto text-slate-400 dark:text-slate-500" />
              <p className="font-bold text-slate-700 dark:text-slate-300">Your wishlist is currently empty.</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">Save books from the catalog to easily track and borrow them later.</p>
              <button onClick={() => onNavigate('books')} className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500">
                Explore Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {wishlist.map((item) => (
                <div key={item.wishlistId} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-4 flex flex-col justify-between space-y-3 shadow-xs hover:border-indigo-500/30 transition-all">
                  <div className="space-y-2">
                    <div className="w-full h-40 bg-slate-100 dark:bg-[#0b1329] rounded-xl overflow-hidden flex items-center justify-center font-bold text-slate-400 text-sm">
                      {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover" /> : item.title}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{item.title}</h4>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{item.author}</p>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-semibold">{item.category}</span>
                      <span className={`font-bold ${item.availableCopies > 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {item.availableCopies > 0 ? `${item.availableCopies} available` : 'Reserved'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => handleRemoveWishlist(item.bookId)}
                      className="text-xs font-semibold text-rose-500 hover:text-rose-700"
                    >
                      Remove
                    </button>
                    <button
                      onClick={() => onNavigate(item.isDigital ? 'digital_library' : 'books')}
                      className="px-3 py-1 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
                    >
                      {item.isDigital ? 'Read Online' : 'View in Catalog'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: READING HISTORY                                                    */}
      {/* ========================================================================= */}
      {activeTab === 'reading_history' && (
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Completed Reading History</h3>
              <p className="text-xs text-slate-500 mt-0.5">Timeline of all returned library books with duration stats and review options</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Book Title</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Borrowed On</th>
                  <th className="px-4 py-3">Returned On</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">My Rating / Review</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(readingHistory.data || []).length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-slate-400">No completed reading history records yet.</td></tr>
                ) : (
                  (readingHistory.data || []).map((h) => (
                    <tr key={h.circulationId}>
                      <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{h.title}</td>
                      <td className="px-4 py-3 text-slate-500">{h.author}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(h.borrowDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3 font-semibold">{new Date(h.returnDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{h.readingDays || 1} Days</td>
                      <td className="px-4 py-3">
                        {h.myRating ? (
                          <span className="flex items-center gap-1 font-bold text-amber-500">
                            <Star size={12} className="fill-amber-400 text-amber-400" /> {h.myRating} / 5
                          </span>
                        ) : (
                          <span className="text-slate-400">Not rated</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => {
                            setShowReviewModal(h);
                            setReviewForm({ rating: h.myRating || 5, reviewTitle: h.myReviewTitle || '', reviewText: '' });
                          }}
                          className="px-3 py-1 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 hover:bg-amber-500/20"
                        >
                          {h.myRating ? 'Edit Review' : 'Rate & Review'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: FINES & WALLET                                                     */}
      {/* ========================================================================= */}
      {activeTab === 'fines' && (
        <div className="space-y-6">
          {/* Outstanding Fines Table */}
          <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Outstanding Fines & Overdue Penalties</h3>
                <p className="text-xs text-slate-500 mt-0.5">Pay outstanding fines using your library wallet or instant mock payment gateway</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs align-middle">
                <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                  <tr>
                    <th className="px-4 py-3">Book Title</th>
                    <th className="px-4 py-3">Total Fine</th>
                    <th className="px-4 py-3">Amount Paid</th>
                    <th className="px-4 py-3">Balance Due</th>
                    <th className="px-4 py-3">Loan Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {finesData.fines.length === 0 ? (
                    <tr><td colSpan={6} className="py-10 text-center text-slate-400">🎉 No unpaid fines! You have a completely clean record.</td></tr>
                  ) : (
                    finesData.fines.map((f) => (
                      <tr key={f.circulationId}>
                        <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{f.title}</td>
                        <td className="px-4 py-3 font-mono">₹{parseFloat(f.fineAmount).toFixed(2)}</td>
                        <td className="px-4 py-3 font-mono text-emerald-600">₹{parseFloat(f.finePaid).toFixed(2)}</td>
                        <td className="px-4 py-3 font-mono font-bold text-rose-600">₹{parseFloat(f.unpaidAmount).toFixed(2)}</td>
                        <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 uppercase">{f.status}</span></td>
                        <td className="px-4 py-3 text-right">
                          {parseFloat(f.unpaidAmount) > 0 ? (
                            <button
                              onClick={() => setShowPayModal(f)}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1 inline-flex"
                            >
                              <DollarSign size={13} /> Pay ₹{parseFloat(f.unpaidAmount).toFixed(2)}
                            </button>
                          ) : (
                            <span className="text-emerald-600 font-bold text-[11px]">Paid in Full</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payment Receipts Ledger */}
          <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Payment Transaction History & Invoices</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs align-middle">
                <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                  <tr>
                    <th className="px-4 py-3">Receipt Number</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(finesData.payments || []).length === 0 ? (
                    <tr><td colSpan={6} className="py-6 text-center text-slate-400">No payment receipts recorded yet.</td></tr>
                  ) : (
                    finesData.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{p.receiptNumber}</td>
                        <td className="px-4 py-3 text-slate-500">{new Date(p.createdAt).toLocaleString()}</td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">₹{parseFloat(p.amount).toFixed(2)}</td>
                        <td className="px-4 py-3 capitalize font-semibold">{p.paymentMethod.replace('_', ' ')}</td>
                        <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">{p.status}</span></td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setSelectedReceipt(p)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center gap-1 inline-flex"
                          >
                            <Eye size={12} /> View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: DIGITAL ID PASS                                                    */}
      {/* ========================================================================= */}
      {activeTab === 'digital_pass' && (
        <div className="max-w-xl mx-auto space-y-6">
          <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white rounded-3xl p-8 shadow-2xl border border-white/10 relative overflow-hidden space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold tracking-widest uppercase text-cyan-200">LIBRARICORE Member Pass</p>
                <h3 className="text-xl font-black mt-1">{activeTenant?.name || 'Central Library'}</h3>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center font-bold text-lg">
                📚
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[10px] text-indigo-200 uppercase font-bold">Member Name</p>
                <p className="font-extrabold text-sm">{profile.name || user?.full_name}</p>
              </div>
              <div>
                <p className="text-[10px] text-indigo-200 uppercase font-bold">Membership Tier</p>
                <p className="font-extrabold text-sm">{profile.membershipPlan || 'Standard Scholar'}</p>
              </div>
              <div>
                <p className="text-[10px] text-indigo-200 uppercase font-bold">Card Number</p>
                <p className="font-mono font-bold text-cyan-300">{profile.cardNumber || 'LC-84920'}</p>
              </div>
              <div>
                <p className="text-[10px] text-indigo-200 uppercase font-bold">Valid Until</p>
                <p className="font-semibold">{profile.expiryDate ? new Date(profile.expiryDate).toLocaleDateString() : 'Annual Active'}</p>
              </div>
            </div>

            {/* Visual Barcode & QR code identifier */}
            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div className="space-y-1">
                <div className="font-mono text-sm tracking-widest text-center font-bold bg-white text-slate-900 py-1.5 px-4 rounded-lg">
                  ||| | | |||| | ||| ||| |
                </div>
                <p className="text-[9px] font-mono text-center text-cyan-200">{profile.cardBarcode || 'MEM-84920'}</p>
              </div>

              <div className="w-14 h-14 bg-white rounded-xl p-1.5 flex items-center justify-center shrink-0">
                <QrCode size={44} className="text-slate-900" />
              </div>
            </div>
          </div>

          <div className="flex justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-2 shadow-lg"
            >
              <Printer size={15} /> Print Physical Card
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: SUPPORT & DESK                                                     */}
      {/* ========================================================================= */}
      {activeTab === 'support' && (
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Member Helpdesk & Ticket Center</h3>
              <p className="text-xs text-slate-500 mt-0.5">Submit inquiries, report lost/damaged books, dispute fines, or recommend new catalog titles</p>
            </div>
            <button
              onClick={() => {
                resetTicketForm();
                setShowTicketModal(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1.5"
            >
              <HelpCircle size={14} /> New Support Ticket
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Ticket #</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Created Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {tickets.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400">No support tickets submitted yet.</td></tr>
                ) : (
                  tickets.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{t.ticketNumber}</td>
                      <td className="px-4 py-3 capitalize font-semibold">{t.category.replace('_', ' ')}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{t.subject}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(t.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          t.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleViewTicket(t)}
                          className="px-3 py-1 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                        >
                          View Thread
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 9: PROFILE & SECURITY                                                 */}
      {/* ========================================================================= */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Personal & Contact Details */}
          <div className="lg:col-span-2 bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
              Personal & Contact Information
            </h3>
            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-500">Full Name (Locked)</label>
                  <input type="text" disabled value={profile.name || ''} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 font-bold" />
                </div>
                <div>
                  <label className="block font-bold mb-1 text-slate-500">Email Address (Locked)</label>
                  <input type="email" disabled value={profile.email || ''} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 font-bold" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Phone Number</label>
                  <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Pincode / Postal Code</label>
                  <input type="text" value={profileForm.pincode} onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Street Address</label>
                <textarea rows={2} value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">City</label>
                  <input type="text" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
                </div>
                <div>
                  <label className="block font-bold mb-1">State / Region</label>
                  <input type="text" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button type="submit" disabled={isUpdatingProfile} className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 shadow-md">
                  {isUpdatingProfile ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </div>

          {/* Membership Metadata, Notification Preferences & Security */}
          <div className="space-y-6">
            {/* Membership Overview Card */}
            <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3 text-xs">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">
                Membership Summary
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Plan:</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{profile.membershipPlan || 'Standard Scholar'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Branch:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{profile.branchName || 'Main Campus'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Card ID:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{profile.cardNumber || 'LC-98214'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Max Allowed Books:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{profile.allowedBooks || 5}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Expiry Date:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{profile.expiryDate ? new Date(profile.expiryDate).toLocaleDateString() : 'Annual Active'}</span>
                </div>
              </div>
            </div>

            {/* Notification Preferences Card */}
            <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3 text-xs">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-1.5">
                <Bell size={15} className="text-indigo-600" /> Notification Channels
              </h3>
              <form onSubmit={handleSavePreferences} className="space-y-2.5">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.inAppEnabled}
                    onChange={(e) => setPreferences({ ...preferences, inAppEnabled: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>In-App Alerts (Due soon, Overdue, Reservations)</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.emailEnabled}
                    onChange={(e) => setPreferences({ ...preferences, emailEnabled: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Email Notifications & Invoices</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.whatsappEnabled}
                    onChange={(e) => setPreferences({ ...preferences, whatsappEnabled: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>WhatsApp Pickup & Return Reminders</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preferences.smsEnabled}
                    onChange={(e) => setPreferences({ ...preferences, smsEnabled: e.target.checked })}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>SMS Critical Alerts</span>
                </label>
                <button
                  type="submit"
                  disabled={isSavingPreferences}
                  className="w-full mt-2 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  {isSavingPreferences ? 'Saving...' : 'Save Preferences'}
                </button>
              </form>
            </div>

            {/* Password & Security Actions */}
            <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">
                Account Security
              </h3>
              <p className="text-xs text-slate-500">Protect your library account with strong password credentials.</p>
              <button
                onClick={() => {
                  resetPasswordForm();
                  setShowPasswordModal(true);
                }}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 flex items-center justify-center gap-1.5 transition"
              >
                <Lock size={14} /> Change Account Password
              </button>
              <button
                onClick={handleLogout}
                className="w-full py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center gap-1.5 transition"
              >
                <LogOut size={14} /> Sign Out of Member Account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Extracted Modals for SRP Separation */}
      <PayFineModal
        showPayModal={showPayModal}
        onClose={() => setShowPayModal(null)}
        payMethod={payMethod}
        setPayMethod={setPayMethod}
        walletBalance={metrics.walletBalance}
        onSubmit={handlePayFineSubmit}
      />

      <ReceiptInvoiceModal
        selectedReceipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />

      <CreateSupportTicketModal
        isOpen={showTicketModal}
        onClose={() => {
          setShowTicketModal(false);
          resetTicketForm();
        }}
        ticketForm={ticketForm}
        setTicketForm={setTicketForm}
        onSubmit={handleCreateTicket}
      />

      <TicketThreadModal
        selectedTicket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        ticketMessages={ticketMessages}
        replyText={replyText}
        setReplyText={setReplyText}
        onSendReply={handleSendTicketReply}
      />

      <ChangePasswordModal
        isOpen={showPasswordModal}
        onClose={() => {
          setShowPasswordModal(false);
          resetPasswordForm();
        }}
        passwordForm={passwordForm}
        setPasswordForm={setPasswordForm}
        onSubmit={handleChangePassword}
      />

      <SubmitReviewModal
        showReviewModal={showReviewModal}
        onClose={() => {
          setShowReviewModal(null);
          resetReviewForm();
        }}
        reviewForm={reviewForm}
        setReviewForm={setReviewForm}
        onSubmit={handleReviewSubmit}
      />
    </div>
  );
}
