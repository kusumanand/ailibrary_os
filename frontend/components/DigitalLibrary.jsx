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
  Sparkles
} from 'lucide-react';
import { digitalApi } from '../services/digitalApi';
import { useBranch } from '../context/BranchContext';
import DrmReaderModal from './digital/DrmReaderModal';
import UploadDigitalBookModal from './digital/UploadDigitalBookModal';
import AddLicenseModal from './digital/AddLicenseModal';
import KpiCard from './ui/KpiCard';

/**
 * DigitalLibrary Component
 * Single Responsibility: Orchestrates digital assets catalog view, license inventory table, and DRM session activation.
 */
export default function DigitalLibrary({ activeTenant, books = [], user }) {
  const { activeBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('catalog');

  const [stats, setStats] = useState({
    totalDigitalBooks: 0,
    totalSeats: 0,
    activeSeatsInUse: 0,
    activeSessions: 0,
    activeReadersCount: 0
  });

  const [digitalList, setDigitalList] = useState([]);
  const [licenses, setLicenses] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');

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
    title: '', author: '', isbn: '', category: 'General', description: '', fileUrl: '', fileFormat: 'pdf', maxSeats: 5, leaseHours: 24, allowDownload: false, allowPrint: false, allowCopy: false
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

  // Fetch Active DRM Licenses
  const loadLicenses = async () => {
    try {
      const licRes = await digitalApi.getLicenses().catch(() => []);
      setLicenses(Array.isArray(licRes) ? licRes : []);
    } catch (err) {
      console.error('Failed loading licenses:', err);
    }
  };

  useEffect(() => {
    loadStats();
    loadDigitalBooks();
    loadLicenses();
  }, [searchQuery, activeBranchId]);

  // Handle Starting a DRM Reader Session
  const handleStartReaderSession = async (digitalBook) => {
    try {
      setError('');
      const res = await digitalApi.createSession(digitalBook.id);

      if (res && res.session) {
        setActiveSession(res.session);
        setReadingBook(digitalBook);
        setCurrentPage(1);
        setWatermarkText(res.session.watermarkText || `${user?.email || 'Authorized Member'} • ${new Date().toLocaleDateString()}`);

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
      digitalApi.heartbeatSession(activeSession.id, { currentPage }).catch((err) => {
        console.warn('Heartbeat expired or revoked:', err);
        handleEndReaderSession();
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [activeSession, currentPage]);

  const handleEndReaderSession = async () => {
    if (activeSession) {
      await digitalApi.endSession(activeSession.id).catch(() => null);
    }
    setActiveSession(null);
    setReadingBook(null);
    loadStats();
    loadDigitalBooks();
  };

  const handlePageChange = async (newPage) => {
    setCurrentPage(newPage);
    if (activeSession) {
      await digitalApi.heartbeatSession(activeSession.id, { currentPage: newPage }).catch(() => null);
    }
  };

  // Add Digital Book Submit
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);
    try {
      await digitalApi.createBook(formData);
      setShowAddModal(false);
      setFormData({
        title: '', author: '', isbn: '', category: 'General', description: '', fileUrl: '', fileFormat: 'pdf', maxSeats: 5, leaseHours: 24, allowDownload: false, allowPrint: false, allowCopy: false
      });
      loadDigitalBooks();
      loadStats();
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
      setLicenseForm({ digitalBookId: '', totalSeats: 5 });
      loadLicenses();
      loadStats();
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
            Enterprise Digital Rights Management, seat-based concurrent licensing, dynamic watermarking & in-browser secure reader.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => { loadStats(); loadDigitalBooks(); loadLicenses(); }}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-all"
            title="Refresh Digital Catalog"
          >
            <RefreshCw size={15} />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary text-xs rounded-lg flex items-center gap-1.5"
          >
            <Plus size={14} /> Add Digital Book
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs font-semibold flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="p-1 hover:bg-rose-500/20 rounded-lg"><X size={14} /></button>
        </div>
      )}

      {/* Telemetry Metric Cards */}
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
          subtitle="DRM Leases Online"
          trend="Live"
          icon={Eye}
          color="text-emerald-500"
        />
        <KpiCard
          label="DRM Policy"
          value="Enforced"
          subtitle="Watermarking & Seat Guard"
          badge="Protected"
          badgeColor="text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
          icon={Lock}
          color="text-amber-500"
        />
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`pb-3 text-xs font-bold transition-all relative ${
            activeTab === 'catalog'
              ? 'text-purple-600 dark:text-purple-400'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          Protected Digital Catalog
          {activeTab === 'catalog' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('licenses')}
          className={`pb-3 text-xs font-bold transition-all relative ${
            activeTab === 'licenses'
              ? 'text-purple-600 dark:text-purple-400'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          DRM License Allocation ({licenses.length})
          {activeTab === 'licenses' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
          )}
        </button>
      </div>

      {/* TAB 1: Digital Publications Catalog */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search digital books by title, author, category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#111a30] text-xs focus:outline-none focus:border-purple-500 shadow-sm"
              />
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-400 font-bold">
                Loading digital catalog resources...
              </div>
            ) : digitalList.length === 0 ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-400">
                No digital publication assets found. Click "Add Digital Book" to get started.
              </div>
            ) : (
              digitalList.map((bk) => {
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
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {bk.author}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                          {bk.fileFormat || 'PDF'}
                        </span>
                      </div>

                      <div className="space-y-2 mt-4 text-xs text-slate-600 dark:text-slate-400">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400">Category:</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{bk.category || 'General'}</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400">Seats Capacity:</span>
                          <span className="font-bold text-indigo-600 dark:text-indigo-400">{bk.activeSeats || 0} / {bk.totalSeats || bk.maxSeats} In-Use</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400">Lease Duration:</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{bk.leaseHours || 24} Hours</span>
                        </div>

                        {/* DRM Flags */}
                        <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px]">
                          <span className={`px-2 py-0.5 rounded font-bold ${bk.allowDownload ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>Download {bk.allowDownload ? '✓' : '✕'}</span>
                          <span className={`px-2 py-0.5 rounded font-bold ${bk.allowPrint ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>Print {bk.allowPrint ? '✓' : '✕'}</span>
                          <span className={`px-2 py-0.5 rounded font-bold ${bk.watermarkEnabled ? 'bg-purple-50 text-purple-600' : 'bg-slate-100 text-slate-400'}`}>Watermark ✓</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleStartReaderSession(bk)}
                      disabled={availableSeats <= 0}
                      className="mt-4 w-full py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Eye size={15} /> {availableSeats > 0 ? 'Open Secure DRM Reader' : 'All Licenses In-Use'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Active DRM Licenses */}
      {activeTab === 'licenses' && (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Allocated Digital Publication Licenses</h3>
            <button onClick={() => setShowLicenseModal(true)} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5">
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
                  {licenses.map(lic => (
                    <tr key={lic.id}>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{lic.bookTitle}</td>
                      <td className="px-4 py-3 font-mono text-purple-600 font-bold">{lic.licenseCode}</td>
                      <td className="px-4 py-3 font-bold text-indigo-600">{lic.activeSeats || 0} / {lic.totalSeats} In-Use</td>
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

      {/* SECURE DRM READER CANVAS MODAL */}
      <DrmReaderModal
        readingBook={readingBook}
        activeSession={activeSession}
        currentPage={currentPage}
        zoomLevel={zoomLevel}
        contentSnippet={contentSnippet}
        watermarkText={watermarkText}
        user={user}
        onPageChange={handlePageChange}
        onZoomChange={setZoomLevel}
        onClose={handleEndReaderSession}
      />

      {/* Add Digital Book Modal */}
      <UploadDigitalBookModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        formData={formData}
        setFormData={setFormData}
        formError={formError}
        isSubmitting={isSubmitting}
        onSubmit={handleAddSubmit}
      />

      {/* Allocate License Modal */}
      <AddLicenseModal
        isOpen={showLicenseModal}
        onClose={() => setShowLicenseModal(false)}
        digitalList={digitalList}
        licenseForm={licenseForm}
        setLicenseForm={setLicenseForm}
        formError={formError}
        isSubmitting={isSubmitting}
        onSubmit={handleLicenseSubmit}
      />
    </div>
  );
}
