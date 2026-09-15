'use client';
import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  Plus,
  Search,
  Eye,
  Lock,
  Clock,
  KeyRound,
  Download,
  Printer,
  X,
  RefreshCw,
  Sparkles,
  BookOpen,
  CheckCircle2,
  Users,
  Trash2,
  Bookmark,
  Edit3
} from 'lucide-react';
import { digitalApi } from '../services/digitalApi';
import { useBranch } from '../context/BranchContext';
import DrmReaderModal from './digital/DrmReaderModal';
import UploadDigitalBookModal from './digital/UploadDigitalBookModal';
import AddLicenseModal from './digital/AddLicenseModal';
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
  const loadStats = async () => {
    try {
      const statsData = await digitalApi.getDashboard().catch(() => null);
      if (statsData) setStats(statsData);
    } catch (err) {
      console.error('Failed loading digital dashboard stats:', err);
    }
  };

  // Fetch Digital Catalog List
  const loadDigitalBooks = async () => {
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
  };

  // Fetch My Digital Shelf
  const loadMyShelf = async () => {
    try {
      const res = await digitalApi.getMyLibrary().catch(() => []);
      setMyShelfList(Array.isArray(res) ? res : []);
    } catch (err) {
      console.warn('Failed loading my digital library shelf:', err);
    }
  };

  // Fetch Active DRM Licenses
  const loadLicenses = async () => {
    try {
      const licRes = await digitalApi.getLicenses().catch(() => []);
      setLicenses(Array.isArray(licRes) ? licRes : []);
    } catch (err) {
      console.error('Failed loading licenses:', err);
    }
  };

  // Fetch Active Reader Sessions (Staff)
  const loadActiveSessions = async () => {
    if (!isStaff) return;
    try {
      const sessRes = await digitalApi.getActiveSessions().catch(() => []);
      setActiveSessionsList(Array.isArray(sessRes) ? sessRes : []);
    } catch (err) {
      console.error('Failed loading active reader sessions:', err);
    }
  };

  const refreshAll = () => {
    loadStats();
    loadDigitalBooks();
    loadMyShelf();
    loadLicenses();
    if (isStaff) loadActiveSessions();
  };

  useEffect(() => {
    refreshAll();
  }, [searchQuery, activeBranchId]);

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
  }, [activeSession, currentPage]);

  const handleEndReaderSession = async () => {
    if (activeSession) {
      await digitalApi.endSession(activeSession.id).catch(() => null);
    }
    setActiveSession(null);
    setReadingBook(null);
    refreshAll();
  };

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
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search digital publications by title, author, category, ISBN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#111a30] text-xs focus:outline-none focus:border-purple-500 shadow-sm"
              />
            </div>

            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="px-3 py-2.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#111a30] text-xs focus:outline-none focus:border-purple-500 text-slate-800 dark:text-slate-200 shrink-0 font-medium"
            >
              <option value="">All Asset Formats</option>
              <option value="pdf">PDF Document</option>
              <option value="epub">EPUB E-Book</option>
              <option value="mobi">MOBI E-Book</option>
              <option value="docx">Word Document</option>
              <option value="audio">Audio Publication</option>
              <option value="video">Video Resource</option>
              <option value="research_paper">Research Paper</option>
              <option value="dataset">Data Archive</option>
              <option value="interactive">Interactive / Course</option>
            </select>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-400 font-bold">
                Loading digital catalog resources...
              </div>
            ) : digitalList.filter((bk) => !selectedFormat || (bk.fileFormat || '').toLowerCase() === selectedFormat.toLowerCase()).length === 0 ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-400">
                {isStaff
                  ? 'No digital publication assets found matching criteria. Click "Add Digital Publication" to add one.'
                  : 'No digital publication assets found.'}
              </div>
            ) : (
              digitalList
                .filter((bk) => !selectedFormat || (bk.fileFormat || '').toLowerCase() === selectedFormat.toLowerCase())
                .map((bk) => {
                  const availableSeats = (bk.totalSeats || bk.maxSeats || 5) - (bk.activeSeats || 0);
                  return (
                    <div
                      key={bk.id}
                      className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <div className="space-y-1 flex-1 pr-2">
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1">
                              {bk.title}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{bk.author}</p>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                            {bk.fileFormat || 'PDF'}
                          </span>
                        </div>

                        <div className="space-y-2 mt-4 text-xs text-slate-600 dark:text-slate-400">
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400">Category:</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {bk.category || 'General'}
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400">Seats Capacity:</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {bk.activeSeats || 0} / {bk.totalSeats || bk.maxSeats} In-Use
                            </span>
                          </div>
                          <div className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-400">Lease Duration:</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {bk.leaseHours || 24} Hours
                            </span>
                          </div>

                          {/* DRM Policy Badges */}
                          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px]">
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                bk.allowDownload ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              Download {bk.allowDownload ? '✓' : '✕'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                bk.allowPrint ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              Print {bk.allowPrint ? '✓' : '✕'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                bk.watermarkEnabled ? 'bg-purple-50 text-purple-600' : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              Watermark ✓
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 mt-4">
                        <button
                          onClick={() => handleStartReaderSession(bk)}
                          disabled={availableSeats <= 0}
                          className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <Eye size={15} /> {availableSeats > 0 ? 'Open Secure DRM Reader' : 'All Licenses In-Use'}
                        </button>

                        {bk.allowDownload && (
                          <button
                            onClick={() => handleDownloadBook(bk)}
                            className="w-full py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5"
                          >
                            <Download size={13} /> Authorized Download
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: My Digital Library / Continue Reading */}
      {activeTab === 'my-shelf' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-600/10 via-indigo-600/10 to-transparent border border-purple-500/20 flex items-center justify-between">
            <div className="space-y-0.5">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen size={16} className="text-purple-400" /> Continue Reading Shelf
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pick up right where you left off with synchronized bookmarks, annotations, and reading progress.
              </p>
            </div>
            <button onClick={loadMyShelf} className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400">
              <RefreshCw size={14} />
            </button>
          </div>

          {myShelfList.length === 0 ? (
            <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-12 text-center space-y-3">
              <BookOpen size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
              <h4 className="font-bold text-sm text-slate-900 dark:text-white">Your Digital Shelf is Empty</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Open any publication from the Protected Digital Catalog to start reading and tracking your progress.
              </p>
              <button
                onClick={() => setActiveTab('catalog')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myShelfList.map((item) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-5 shadow-sm space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-0.5 flex-1 pr-2">
                        <h4 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-500">{item.author}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
                        {item.fileFormat || 'PDF'}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-[11px] font-bold">
                        <span className="text-slate-500">Page {item.lastPage} of {item.totalPages}</span>
                        <span className="text-purple-600 font-mono">{item.readingPercent}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full rounded-full transition-all"
                          style={{ width: `${Math.min(100, item.readingPercent)}%` }}
                        />
                      </div>
                    </div>

                    {/* Annotation Tags */}
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Bookmark size={12} className="text-purple-400" /> {item.bookmarksCount || 0} Bookmarks
                      </span>
                      <span className="flex items-center gap-1">
                        <Edit3 size={12} className="text-indigo-400" /> {item.notesCount || 0} Notes
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartReaderSession(item, item.lastPage)}
                    className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2"
                  >
                    <BookOpen size={15} /> Resume Reading (Page {item.lastPage})
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Active DRM Licenses */}
      {isStaff && activeTab === 'licenses' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
              Allocated Digital Publication Licenses
            </h3>
            <button
              onClick={() => {
                resetLicenseForm();
                setShowLicenseModal(true);
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
            >
              <KeyRound size={13} /> Allocate Seats
            </button>
          </div>

          {licenses.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No digital licenses allocated.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs align-middle">
                <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Digital Publication</th>
                    <th className="px-4 py-3">License Key Code</th>
                    <th className="px-4 py-3">Seat Utilization</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Valid Until</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {licenses.map((lic) => (
                    <tr key={lic.id}>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{lic.bookTitle}</td>
                      <td className="px-4 py-3 font-mono text-purple-600 font-bold">{lic.licenseCode}</td>
                      <td className="px-4 py-3 font-bold text-indigo-600">
                        {lic.activeSeats || 0} / {lic.totalSeats} In-Use
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">
                          {lic.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{new Date(lic.expiresAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Active Reader Sessions Telemetry (Staff) */}
      {isStaff && activeTab === 'active-sessions' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
                Live Active Reader Sessions
              </h3>
              <p className="text-xs text-slate-500">
                Real-time active DRM reader tokens and device leases. Revoking immediately releases the concurrent seat.
              </p>
            </div>
            <button onClick={loadActiveSessions} className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800">
              <RefreshCw size={14} />
            </button>
          </div>

          {activeSessionsList.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No active DRM reader sessions currently open.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs align-middle">
                <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Publication</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Token</th>
                    <th className="px-4 py-3">Position</th>
                    <th className="px-4 py-3">Lease Expiry</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeSessionsList.map((sess) => (
                    <tr key={sess.id}>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{sess.bookTitle}</td>
                      <td className="px-4 py-3">
                        <span className="font-bold block">{sess.userName || 'Member'}</span>
                        <span className="text-[10px] text-slate-400">{sess.userEmail}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-purple-600 font-bold">
                        {sess.token.slice(-10)}
                      </td>
                      <td className="px-4 py-3 font-semibold">Page {sess.currentPage} ({sess.readingPercent || 0}%)</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(sess.expiresAt).toLocaleTimeString()}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleRevokeSession(sess.id)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-all"
                        >
                          Revoke Lease
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
