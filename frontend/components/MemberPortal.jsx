'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  CreditCard,
  QrCode,
  Search,
  CheckCircle2,
  AlertTriangle,
  X,
  FileText,
  IndianRupee,
  User,
  Heart,
  BookMarked,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { api, clearAuth } from '../lib/api';
import KpiCard from './ui/KpiCard';

// Extracted SRP Modals
import PayFineModal from './member-portal/PayFineModal';
import ReceiptInvoiceModal from './member-portal/ReceiptInvoiceModal';
import ChangePasswordModal from './member-portal/ChangePasswordModal';
import SubmitReviewModal from './member-portal/SubmitReviewModal';

// Extracted SRP Tab Components
import MemberOverviewTab from './member-portal/MemberOverviewTab';
import MemberLoansTab from './member-portal/MemberLoansTab';
import MemberHoldsTab from './member-portal/MemberHoldsTab';
import MemberWishlistTab from './member-portal/MemberWishlistTab';
import MemberHistoryTab from './member-portal/MemberHistoryTab';
import MemberFinesTab from './member-portal/MemberFinesTab';
import MemberDigitalPassTab from './member-portal/MemberDigitalPassTab';
import MemberProfileTab from './member-portal/MemberProfileTab';

export default function MemberPortal({
  activeTenant,
  user,
  initialTab = 'overview',
  profilePassOnly = false,
  onNavigate = () => {}
}) {
  const [activeTab, setActiveTab] = useState(
    profilePassOnly
      ? (initialTab === 'profile' ? 'profile' : 'digital_pass')
      : initialTab
  );
  const [dashboardData, setDashboardData] = useState(null);
  const [loans, setLoans] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [finesData, setFinesData] = useState({ fines: [], payments: [] });
  const [readingHistory, setReadingHistory] = useState({ data: [], pagination: {} });
  const [preferences, setPreferences] = useState({
    inAppEnabled: true,
    emailEnabled: true,
    pushEnabled: true
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  // Modals
  const [showPayModal, setShowPayModal] = useState(null);
  const [payMethod, setPayMethod] = useState('online_wallet');
  const [selectedReceipt, setSelectedReceipt] = useState(null);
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
      if (profilePassOnly) {
        setActiveTab(initialTab === 'profile' ? 'profile' : 'digital_pass');
      } else {
        setActiveTab(initialTab);
      }
    }
  }, [initialTab, profilePassOnly]);

  const loadPortalData = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [dashRes, loansRes, wishRes, finesRes, historyRes, prefRes] = await Promise.all([
        api.get('/member/dashboard').catch((err) => { throw err; }),
        api.get('/member/loans').catch(() => []),
        api.get('/member/wishlist').catch(() => []),
        api.get('/member/fines').catch(() => ({ fines: [], payments: [] })),
        api.get('/member/reading-history').catch(() => ({ data: [], pagination: {} })),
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
      if (prefRes) {
        setPreferences({
          inAppEnabled: prefRes.inAppEnabled ?? true,
          emailEnabled: prefRes.emailEnabled ?? true,
          pushEnabled: prefRes.pushEnabled ?? true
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

  const [renewingLoanId, setRenewingLoanId] = useState(null);

  // Actions
  const handleRenewBook = async (loanId) => {
    setActionMessage('');
    setActionError('');
    setRenewingLoanId(loanId);
    try {
      const res = await api.post(`/member/loans/${loanId}/renew`);
      setActionMessage(res.message || 'Book renewed successfully!');
      await loadPortalData();
    } catch (err) {
      setActionError(err.message || 'Renewal failed. Limit reached or title is reserved.');
    } finally {
      setRenewingLoanId(null);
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

  const resetPasswordForm = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const resetReviewForm = () => {
    setReviewForm({ rating: 5, reviewTitle: '', reviewText: '' });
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
        {!profilePassOnly && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
            ))}
          </div>
        )}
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
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition shadow-md flex items-center gap-2 mx-auto cursor-pointer"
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

  // Dedicated View for "My Profile & Digital Pass"
  if (profilePassOnly) {
    return (
      <div className="space-y-6">
        {/* Toast Alert Feedback */}
        {actionMessage && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} /> {actionMessage}
            </div>
            <button onClick={() => setActionMessage('')} className="text-emerald-500 hover:text-emerald-700 cursor-pointer"><X size={14} /></button>
          </div>
        )}

        {actionError && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle size={16} /> {actionError}
            </div>
            <button onClick={() => setActionError('')} className="text-rose-500 hover:text-rose-700 cursor-pointer"><X size={14} /></button>
          </div>
        )}

        {/* Profile & Pass Hero Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-indigo-700 via-indigo-800 to-slate-900 border border-indigo-500/30 p-5 rounded-2xl shadow-lg text-white">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                <QrCode size={22} className="text-cyan-300" /> My Profile & Digital Pass
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/20 border border-white/30 text-white backdrop-blur-md">
                {profile.membershipPlan || 'Standard Member'}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${profile.isActive ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/30' : 'bg-rose-500/30 text-rose-200'}`}>
                {profile.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-xs text-slate-200">
              Card ID: <span className="font-mono font-bold text-cyan-300">{profile.cardNumber || 'LC-98214'}</span> &nbsp;|&nbsp; Branch: <span className="font-semibold text-white">{profile.branchName || 'Main Campus'}</span> &nbsp;|&nbsp; Borrow Limit: <span className="font-bold text-cyan-200">{profile.allowedBooks || 5} Books</span>
            </p>
          </div>

          {/* Sub-tabs Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 shrink-0">
            <button
              onClick={() => setActiveTab('digital_pass')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'digital_pass'
                  ? 'bg-white text-indigo-900 shadow-sm'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <QrCode size={14} /> Digital Library Pass
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'profile'
                  ? 'bg-white text-indigo-900 shadow-sm'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              <User size={14} /> Profile & Security
            </button>
          </div>
        </div>

        {/* Tab Renderers */}
        {activeTab === 'digital_pass' && (
          <MemberDigitalPassTab
            activeTenant={activeTenant}
            profile={profile}
            user={user}
          />
        )}

        {activeTab === 'profile' && (
          <MemberProfileTab
            profile={profile}
            profileForm={profileForm}
            setProfileForm={setProfileForm}
            handleSaveProfile={handleSaveProfile}
            isUpdatingProfile={isUpdatingProfile}
            preferences={preferences}
            setPreferences={setPreferences}
            handleSavePreferences={handleSavePreferences}
            isSavingPreferences={isSavingPreferences}
            resetPasswordForm={resetPasswordForm}
            setShowPasswordModal={setShowPasswordModal}
            handleLogout={handleLogout}
          />
        )}

        {/* Password Modal */}
        {showPasswordModal && (
          <ChangePasswordModal
            passwordForm={passwordForm}
            setPasswordForm={setPasswordForm}
            onSubmit={handleChangePassword}
            onClose={() => setShowPasswordModal(false)}
          />
        )}
      </div>
    );
  }

  const handleTabNavigation = (tabId) => {
    const tabToModule = {
      overview: 'dashboard',
      loans: 'circulation',
      reservations: 'reservations',
      wishlist: 'wishlist',
      reading_history: 'reading_history',
      fines: 'fines',
      digital_pass: 'digital_pass',
      profile: 'profile',
      books: 'books',
      digital_library: 'digital_library',
      notifications: 'notifications'
    };

    setActiveTab(tabId);
    if (onNavigate) {
      onNavigate(tabToModule[tabId] || tabId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert Feedback */}
      {actionMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} /> {actionMessage}
          </div>
          <button onClick={() => setActionMessage('')} className="text-emerald-500 hover:text-emerald-700 cursor-pointer"><X size={14} /></button>
        </div>
      )}

      {actionError && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} /> {actionError}
          </div>
          <button onClick={() => setActionError('')} className="text-rose-500 hover:text-rose-700 cursor-pointer"><X size={14} /></button>
        </div>
      )}

      {/* Overview Hub View */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Hero Banner */}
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
                onClick={() => handleTabNavigation('books')}
                className="px-3.5 py-2 bg-white text-indigo-900 hover:bg-slate-100 text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <Search size={13} /> Search Catalog
              </button>
              <button
                onClick={() => handleTabNavigation('digital_pass')}
                className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-semibold rounded-lg flex items-center gap-1.5 backdrop-blur-md transition cursor-pointer"
              >
                <QrCode size={13} /> View Digital Pass
              </button>
            </div>
          </div>

          {/* KPI Metric Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div onClick={() => handleTabNavigation('loans')} className="cursor-pointer">
              <KpiCard
                label="Active Loans"
                value={metrics.totalBorrowed}
                subtitle="Items currently on loan"
                icon={BookOpen}
                color="text-indigo-500"
              />
            </div>
            <div onClick={() => handleTabNavigation('loans')} className="cursor-pointer">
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
            </div>
            <div onClick={() => handleTabNavigation('loans')} className="cursor-pointer">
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
            </div>
            <div onClick={() => handleTabNavigation('reservations')} className="cursor-pointer">
              <KpiCard
                label="Active Holds"
                value={metrics.activeReservations}
                subtitle="Queue reservations"
                icon={BookMarked}
                color="text-purple-500"
              />
            </div>
            <div onClick={() => handleTabNavigation('fines')} className="cursor-pointer">
              <KpiCard
                label="Unpaid Fines"
                value={`₹${metrics.unpaidFines.toFixed(2)}`}
                subtitle="Outstanding balance"
                highlight={Boolean(metrics.unpaidFines > 0)}
                icon={IndianRupee}
                color="text-rose-500"
              />
            </div>
            <div onClick={() => handleTabNavigation('fines')} className="cursor-pointer">
              <KpiCard
                label="Wallet Balance"
                value={`₹${metrics.walletBalance.toFixed(2)}`}
                subtitle="Preloaded credit"
                icon={CreditCard}
                color="text-emerald-500"
              />
            </div>
          </div>

          {/* Quick Actions Bar */}
          <div className="bg-white dark:bg-[#111a30] p-3 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">
              Quick Actions
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
              <button
                onClick={() => handleTabNavigation('books')}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center cursor-pointer"
              >
                <Search size={14} className="text-indigo-500" /> Search Catalog
              </button>
              <button
                onClick={() => handleTabNavigation('loans')}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center cursor-pointer"
              >
                <BookOpen size={14} className="text-indigo-500" /> My Borrowings
              </button>
              <button
                onClick={() => handleTabNavigation('reservations')}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center cursor-pointer"
              >
                <Clock size={14} className="text-purple-500" /> Reserve a Book
              </button>
              <button
                onClick={() => handleTabNavigation('digital_library')}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center cursor-pointer"
              >
                <FileText size={14} className="text-cyan-500" /> Digital Library
              </button>
              <button
                onClick={() => handleTabNavigation('fines')}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold border border-slate-200 dark:border-slate-800 transition flex items-center gap-2 justify-center cursor-pointer"
              >
                <IndianRupee size={14} className="text-rose-500" /> View Fines
              </button>
            </div>
          </div>

          <MemberOverviewTab
            dashboardData={dashboardData}
            recentDigitalReads={recentDigitalReads}
            loans={loans}
            metrics={metrics}
            recommendations={recommendations}
            wishlist={wishlist}
            setActiveTab={handleTabNavigation}
            onNavigate={handleTabNavigation}
            handleRenewBook={handleRenewBook}
            renewingLoanId={renewingLoanId}
            handleToggleWishlist={handleToggleWishlist}
          />
        </div>
      )}

      {/* Tab Renderers */}
      {activeTab === 'loans' && (
        <MemberLoansTab
          loans={loans}
          onNavigate={handleTabNavigation}
          handleRenewBook={handleRenewBook}
          renewingLoanId={renewingLoanId}
        />
      )}

      {activeTab === 'reservations' && (
        <MemberHoldsTab
          reservations={dashboardData?.reservations || []}
          onNavigate={handleTabNavigation}
          handleCancelReservation={handleCancelReservation}
        />
      )}

      {activeTab === 'wishlist' && (
        <MemberWishlistTab
          wishlist={wishlist}
          onNavigate={handleTabNavigation}
          handleRemoveWishlist={handleRemoveWishlist}
        />
      )}

      {activeTab === 'reading_history' && (
        <MemberHistoryTab
          readingHistory={readingHistory}
          setShowReviewModal={setShowReviewModal}
          setReviewForm={setReviewForm}
        />
      )}

      {activeTab === 'fines' && (
        <MemberFinesTab
          finesData={finesData}
          setShowPayModal={setShowPayModal}
          setSelectedReceipt={setSelectedReceipt}
        />
      )}

      {activeTab === 'digital_pass' && (
        <MemberDigitalPassTab
          activeTenant={activeTenant}
          profile={profile}
          user={user}
        />
      )}

      {activeTab === 'profile' && (
        <MemberProfileTab
          profile={profile}
          profileForm={profileForm}
          setProfileForm={setProfileForm}
          handleSaveProfile={handleSaveProfile}
          isUpdatingProfile={isUpdatingProfile}
          preferences={preferences}
          setPreferences={setPreferences}
          handleSavePreferences={handleSavePreferences}
          isSavingPreferences={isSavingPreferences}
          resetPasswordForm={resetPasswordForm}
          setShowPasswordModal={setShowPasswordModal}
          handleLogout={handleLogout}
        />
      )}

      {/* Modals */}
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
