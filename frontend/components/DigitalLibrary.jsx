'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  ShieldCheck,
  Plus,
  Eye,
  Lock,
  KeyRound,
  X,
  RefreshCw
} from 'lucide-react';
import { digitalApi } from '../services/digitalApi';
import { useBranch } from '../context/BranchContext';
import DrmReaderModal from './digital/DrmReaderModal';
import UploadDigitalBookModal from './digital/UploadDigitalBookModal';
import AddLicenseModal from './digital/AddLicenseModal';
import DigitalCatalogTab from './digital/DigitalCatalogTab';
import DigitalShelfTab from './digital/DigitalShelfTab';
import DigitalLicensesTab from './digital/DigitalLicensesTab';
import DigitalSessionsTab from './digital/DigitalSessionsTab';
import KpiCard from './ui/KpiCard';

/**
 * DigitalLibrary Component
 * Single Responsibility: Orchestrates digital catalog, My Digital Library shelf, license allocations, active reader session telemetry, and DRM session activation.
 */
export default function DigitalLibrary({ activeTenant, books = [], user, activeRole }) {
  const { activeBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'my-shelf' | 'licenses' | 'active-sessions'
  const [currentUser, setCurrentUser] = useState(user || null);

  useEffect(() => {
    if (user) {
      setCurrentUser(user);
    } else if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('user');
        if (stored) setCurrentUser(JSON.parse(stored));
      } catch (e) {
        console.error('Failed reading user from localStorage', e);
      }
    }
  }, [user]);

  const effectiveRole = (activeRole || currentUser?.role || user?.role || '').toLowerCase();
  const isStaff = ['super_admin', 'tenant_admin', 'librarian', 'assistant_librarian'].includes(effectiveRole);

  const [stats, setStats] = useState({
    totalDigitalBooks: 0,
    totalSeats: 0,
    activeSeatsInUse: 0,
    activeSessions: 0,
    activeReadersCount: 0
  });

  const [digitalList, setDigitalList] = useState([]);
  const [myShelfList, setMyShelfList] = useState([]);
  const [licenses, setLicenses] = useState([]);
  const [activeSessionsList, setActiveSessionsList] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');

  // DRM Reader State
  const [activeSession, setActiveSession] = useState(null);
  const [readingBook, setReadingBook] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [contentSnippet, setContentSnippet] = useState('');
  const [watermarkText, setWatermarkText] = useState('');

  // Modals & Forms
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'General',
    description: '',
    fileUrl: '',
    storageKey: '',
    fileFormat: 'pdf',
    maxSeats: 5,
    leaseHours: 24,
    allowDownload: false,
    allowPrint: false,
    allowCopy: false
  });
  const [licenseForm, setLicenseForm] = useState({ digitalBookId: '', totalSeats: 5 });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch Dashboard Stats
  const loadStats = useCallback(async () => {
    try {
      const statsData = await digitalApi.getDashboard().catch(() => null);
      if (statsData) setStats(statsData);
    } catch (err) {
      console.error('Failed loading digital dashboard stats:', err);
    }
  }, []);

  // Fetch Digital Catalog List
  const loadDigitalBooks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = {};
      if (searchQuery) params.search = searchQuery;

      const res = await digitalApi.getBooks(params);
      if (Array.isArray(res)) setDigitalList(res);
      else if (res && res.data) setDigitalList(res.data);
      else setDigitalList([]);
    } catch (err) {
      console.error('Failed fetching digital books:', err);
      setError('Could not load digital publication assets.');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery]);

  // Fetch My Digital Shelf
  const loadMyShelf = useCallback(async () => {
    try {
      const res = await digitalApi.getMyLibrary().catch(() => []);
      setMyShelfList(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('Failed loading my digital library shelf:', err);
    }
  }, []);

  // Fetch Active DRM Licenses
  const loadLicenses = useCallback(async () => {
    try {
      const licRes = await digitalApi.getLicenses().catch(() => []);
      setLicenses(Array.isArray(licRes) ? licRes : []);
    } catch (err) {
      console.error('Failed loading licenses:', err);
    }
  }, []);

  // Fetch Active Reader Sessions (Staff)
  const loadActiveSessions = useCallback(async () => {
    if (!isStaff) return;
    try {
      const sessRes = await digitalApi.getActiveSessions().catch(() => []);
      setActiveSessionsList(Array.isArray(sessRes) ? sessRes : []);
    } catch (err) {
      console.error('Failed loading active reader sessions:', err);
    }
  }, [isStaff]);

  const refreshAll = useCallback(() => {
    loadStats();
    loadDigitalBooks();
    loadMyShelf();
    loadLicenses();
    if (isStaff) loadActiveSessions();
  }, [loadStats, loadDigitalBooks, loadMyShelf, loadLicenses, isStaff, loadActiveSessions]);

  useEffect(() => {
    refreshAll();
  }, [searchQuery, activeBranchId, refreshAll]);

  const handleEndReaderSession = useCallback(async () => {
    if (activeSession) {
      await digitalApi.endSession(activeSession.id).catch(() => null);
    }
    setActiveSession(null);
    setReadingBook(null);
    refreshAll();
  }, [activeSession, refreshAll]);

  // Handle Starting a DRM Reader Session
  const handleStartReaderSession = async (digitalBook, resumePage = null) => {
    try {
      setError('');
      const res = await digitalApi.createSession(digitalBook.id);

      if (res && res.session) {
        setActiveSession(res.session);
        setReadingBook(digitalBook);
        const startPage = resumePage || res.session.currentPage || 1;
        setCurrentPage(startPage);
        setWatermarkText(
          res.session.watermarkText ||
            `${currentUser?.email || user?.email || 'Authorized Member'} • ${new Date().toLocaleDateString()}`
        );

        const contentRes = await digitalApi.getSessionContent(res.session.id).catch(() => null);
        if (contentRes && contentRes.contentSnippet) {
          setContentSnippet(contentRes.contentSnippet);
        }
      }
    } catch (err) {
      console.error('Failed initiating DRM reader session:', err);
      setError(err?.response?.data?.error || err.message || 'All concurrent seats are in use for this publication.');
    }
  };

  // Handle Heartbeat Ping
  useEffect(() => {
    if (!activeSession) return;
    const interval = setInterval(() => {
      const readingPercent = Math.round((currentPage / 320) * 100);
      digitalApi.heartbeatSession(activeSession.id, { currentPage, readingPercent }).catch((err) => {
        console.warn('Heartbeat expired or revoked:', err);
        handleEndReaderSession();
      });
    }, 45000);
    return () => clearInterval(interval);
  }, [activeSession, currentPage, handleEndReaderSession]);

  const handlePageChange = async (newPage) => {
    setCurrentPage(newPage);
    if (activeSession) {
      const readingPercent = Math.round((newPage / 320) * 100);
      await digitalApi.heartbeatSession(activeSession.id, { currentPage: newPage, readingPercent }).catch(() => null);
    }
  };

  // Revoke Active Reader Session (Staff)
  const handleRevokeSession = async (sessionId) => {
    try {
      await digitalApi.revokeSession(sessionId);
      setSuccessMessage('Reading session revoked and license seat recycled.');
      setTimeout(() => setSuccessMessage(''), 4000);
      loadActiveSessions();
      loadStats();
      loadLicenses();
    } catch (err) {
      setError(err?.response?.data?.error || 'Failed revoking reader session.');
    }
  };

  // Download Book Handler
  const handleDownloadBook = async (book) => {
    try {
      const res = await digitalApi.downloadBook(book.id);
      if (res?.fileUrl) {
        window.open(res.fileUrl, '_blank');
      }
    } catch (err) {
      setError(err?.response?.data?.error || 'Download is disabled for this DRM protected document.');
    }
  };

  const resetFormData = () => {
    setFormData({
      title: '',
      author: '',
      isbn: '',
      category: 'General',
      description: '',
      fileUrl: '',
      storageKey: '',
      fileFormat: 'pdf',
      maxSeats: 5,
      leaseHours: 24,
      allowDownload: false,
      allowPrint: false,
      allowCopy: false
    });
    setFormError('');
  };

  const resetLicenseForm = () => {
    setLicenseForm({ digitalBookId: '', totalSeats: 5 });
    setFormError('');
  };

  // Add Digital Book Submit
  const handleAddSubmit = async (e) => {
    if (e) e.preventDefault();
    setFormError('');

    if (!formData.title || !formData.title.trim()) {
      setFormError('Publication Title is required.');
      return;
    }
    if (!formData.author || !formData.author.trim()) {
      setFormError('Author / Creator is required.');
      return;
    }
    const hasAsset = Boolean(formData.fileUrl?.trim() || formData.storageKey?.trim());
    if (!hasAsset) {
      setFormError('Digital Asset is required: Please provide either a File URL or a Storage Key.');
      return;
    }
    const seats = parseInt(formData.maxSeats, 10);
    if (isNaN(seats) || seats < 1 || seats > 1000) {
      setFormError('DRM Settings error: Max Concurrent Reader Seats must be between 1 and 1000.');
      return;
    }
    const hours = parseInt(formData.leaseHours, 10);
    if (isNaN(hours) || hours < 1 || hours > 720) {
      setFormError('DRM Settings error: Lease Duration must be between 1 and 720 hours.');
      return;
    }

    setIsSubmitting(true);
    try {
      await digitalApi.createBook(formData);
      setShowAddModal(false);
      resetFormData();
      refreshAll();
      setSuccessMessage('Digital publication asset added successfully.');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setFormError(err?.response?.data?.error || 'Failed adding digital publication.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Edit Digital Book Modal
  const handleOpenEdit = (book) => {
    setEditingBook(book);
    setFormData({
      title: book.title || '',
      author: book.author || '',
      isbn: book.isbn || '',
      category: book.category || 'General',
      description: book.description || '',
      fileUrl: book.fileUrl || '',
      storageKey: '',
      fileFormat: book.fileFormat || 'pdf',
      maxSeats: book.maxSeats || book.totalSeats || 5,
      leaseHours: book.leaseHours || 24,
      allowDownload: Boolean(book.allowDownload),
      allowPrint: Boolean(book.allowPrint),
      allowCopy: Boolean(book.allowCopy)
    });
    setFormError('');
    setShowEditModal(true);
  };

  // Edit Digital Book Submit
  const handleEditSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!editingBook) return;
    setFormError('');

    if (!formData.title || !formData.title.trim()) {
      setFormError('Publication Title is required.');
      return;
    }
    if (!formData.author || !formData.author.trim()) {
      setFormError('Author / Creator is required.');
      return;
    }
    const hasAsset = Boolean(formData.fileUrl?.trim() || formData.storageKey?.trim());
    if (!hasAsset) {
      setFormError('Digital Asset is required: Please provide either a File URL or a Storage Key.');
      return;
    }
    const seats = parseInt(formData.maxSeats, 10);
    if (isNaN(seats) || seats < 1 || seats > 1000) {
      setFormError('DRM Settings error: Max Concurrent Reader Seats must be between 1 and 1000.');
      return;
    }
    const hours = parseInt(formData.leaseHours, 10);
    if (isNaN(hours) || hours < 1 || hours > 720) {
      setFormError('DRM Settings error: Lease Duration must be between 1 and 720 hours.');
      return;
    }

    setIsSubmitting(true);
    try {
      await digitalApi.updateBook(editingBook.id, formData);
      setShowEditModal(false);
      setEditingBook(null);
      resetFormData();
      refreshAll();
      setSuccessMessage('Digital publication updated successfully.');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setFormError(err?.response?.data?.error || err.message || 'Failed updating digital publication.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Digital Book
  const handleDeleteBook = async (book) => {
    if (!book) return;
    const confirmed = window.confirm(
      `Are you sure you want to delete "${book.title}"?\n\nThis will permanently remove the publication asset and revoke active licenses.`
    );
    if (!confirmed) return;

    try {
      setError('');
      await digitalApi.deleteBook(book.id);
      setSuccessMessage(`"${book.title}" was deleted from the DRM catalog.`);
      setTimeout(() => setSuccessMessage(''), 4000);
      refreshAll();
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Failed to delete publication.');
    }
  };

  // Add License Submit
  const handleLicenseSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await digitalApi.createLicense(licenseForm);
      setShowLicenseModal(false);
      resetLicenseForm();
      refreshAll();
      setSuccessMessage('Digital license seats allocated successfully.');
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setFormError(err?.response?.data?.error || 'Failed allocating license.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Metrics Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-purple-900/10 via-indigo-900/10 to-transparent p-4 sm:p-5 rounded-xl border border-purple-500/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-purple-600/20 text-purple-600 dark:text-purple-400">
              <ShieldCheck size={20} />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Digital Library & DRM Engine
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Digital rights management, seat-based concurrent licensing, personal shelf, annotations, and secure in-browser reader.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={refreshAll}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-all"
            title="Refresh Digital Catalog"
          >
            <RefreshCw size={15} />
          </button>
          {isStaff && (
            <button
              onClick={() => {
                resetFormData();
                setShowAddModal(true);
              }}
              className="btn btn-primary text-xs rounded-lg flex items-center gap-1.5"
            >
              <Plus size={14} /> Add Digital Publication
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs font-semibold flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="p-1 hover:bg-rose-500/20 rounded-lg">
            <X size={14} />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-xs font-semibold flex items-center justify-between">
          <span>{successMessage}</span>
          <button onClick={() => setSuccessMessage('')} className="p-1 hover:bg-emerald-500/20 rounded-lg">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <KpiCard
          label="Publications"
          value={stats.totalDigitalBooks || digitalList.length || 0}
          subtitle="E-Books & Media Assets"
          icon={FileText}
          color="text-purple-500"
        />
        <KpiCard
          label="License Seats"
          value={stats.totalSeats || 0}
          subtitle={`${stats.activeSeatsInUse || 0} Currently In-Use`}
          badge={`${stats.activeSeatsInUse || 0} Active`}
          badgeColor="text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/20"
          icon={KeyRound}
          color="text-indigo-500"
        />
        <KpiCard
          label="Active Readers"
          value={stats.activeSessions || stats.activeReadersCount || 0}
          subtitle="Active reading sessions"
          trend="Live"
          icon={Eye}
          color="text-emerald-500"
        />
        <KpiCard
          label="DRM Policy"
          value="Enforced"
          subtitle="Watermarking & seat limits active"
          badge="Protected"
          badgeColor="text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
          icon={Lock}
          color="text-amber-500"
        />
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`pb-3 text-xs font-bold transition-all relative shrink-0 ${
            activeTab === 'catalog' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Protected Digital Catalog
          {activeTab === 'catalog' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('my-shelf')}
          className={`pb-3 text-xs font-bold transition-all relative shrink-0 ${
            activeTab === 'my-shelf' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          My Digital Library / Continue Reading ({myShelfList.length})
          {activeTab === 'my-shelf' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>

        {isStaff && (
          <button
            onClick={() => setActiveTab('licenses')}
            className={`pb-3 text-xs font-bold transition-all relative shrink-0 ${
              activeTab === 'licenses' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            License Allocation ({licenses.length})
            {activeTab === 'licenses' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
            )}
          </button>
        )}

        {isStaff && (
          <button
            onClick={() => {
              setActiveTab('active-sessions');
              loadActiveSessions();
            }}
            className={`pb-3 text-xs font-bold transition-all relative shrink-0 ${
              activeTab === 'active-sessions' ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            Live Reader Sessions ({activeSessionsList.length})
            {activeTab === 'active-sessions' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
            )}
          </button>
        )}
      </div>

      {/* TAB 1: Digital Publications Catalog */}
      {activeTab === 'catalog' && (
        <DigitalCatalogTab
          digitalList={digitalList}
          isLoading={isLoading}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedFormat={selectedFormat}
          setSelectedFormat={setSelectedFormat}
          handleStartReaderSession={handleStartReaderSession}
          handleDownloadBook={handleDownloadBook}
          onEditBook={handleOpenEdit}
          onDeleteBook={handleDeleteBook}
          isStaff={isStaff}
        />
      )}

      {/* TAB 2: My Digital Library / Continue Reading */}
      {activeTab === 'my-shelf' && (
        <DigitalShelfTab
          myShelfList={myShelfList}
          loadMyShelf={loadMyShelf}
          setActiveTab={setActiveTab}
          handleStartReaderSession={handleStartReaderSession}
        />
      )}

      {/* TAB 3: Active DRM Licenses */}
      {isStaff && activeTab === 'licenses' && (
        <DigitalLicensesTab
          licenses={licenses}
          resetLicenseForm={resetLicenseForm}
          setShowLicenseModal={setShowLicenseModal}
        />
      )}

      {/* TAB 4: Active Reader Sessions Telemetry (Staff) */}
      {isStaff && activeTab === 'active-sessions' && (
        <DigitalSessionsTab
          activeSessionsList={activeSessionsList}
          loadActiveSessions={loadActiveSessions}
          handleRevokeSession={handleRevokeSession}
        />
      )}

      {/* SECURE DRM READER CANVAS MODAL */}
      <DrmReaderModal
        readingBook={readingBook}
        activeSession={activeSession}
        currentPage={currentPage}
        zoomLevel={zoomLevel}
        contentSnippet={contentSnippet}
        watermarkText={watermarkText}
        user={currentUser || user}
        onPageChange={handlePageChange}
        onZoomChange={setZoomLevel}
        onClose={handleEndReaderSession}
      />

      {/* Add Digital Book Modal */}
      {isStaff && (
        <UploadDigitalBookModal
          isOpen={showAddModal}
          isEdit={false}
          onClose={() => {
            setShowAddModal(false);
            resetFormData();
          }}
          formData={formData}
          setFormData={setFormData}
          formError={formError}
          setFormError={setFormError}
          isSubmitting={isSubmitting}
          onSubmit={handleAddSubmit}
        />
      )}

      {/* Edit Digital Book Modal */}
      {isStaff && (
        <UploadDigitalBookModal
          isOpen={showEditModal}
          isEdit={true}
          onClose={() => {
            setShowEditModal(false);
            setEditingBook(null);
            resetFormData();
          }}
          formData={formData}
          setFormData={setFormData}
          formError={formError}
          setFormError={setFormError}
          isSubmitting={isSubmitting}
          onSubmit={handleEditSubmit}
        />
      )}

      {/* Allocate License Modal */}
      {isStaff && (
        <AddLicenseModal
          isOpen={showLicenseModal}
          onClose={() => {
            setShowLicenseModal(false);
            resetLicenseForm();
          }}
          digitalList={digitalList}
          licenseForm={licenseForm}
          setLicenseForm={setLicenseForm}
          formError={formError}
          isSubmitting={isSubmitting}
          onSubmit={handleLicenseSubmit}
        />
      )}
    </div>
  );
}
