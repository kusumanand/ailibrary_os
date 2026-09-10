'use client';
import React, { useState } from 'react';
import { X, UploadCloud, Shield, Lock, FileText, Sparkles, BookOpen, Layers, CheckCircle2, AlertCircle } from 'lucide-react';

const STANDARD_FORMATS = [
  { value: 'pdf', label: 'PDF Document (.pdf)', category: 'E-Book / Document' },
  { value: 'epub', label: 'EPUB E-Book (.epub)', category: 'E-Book / Document' },
  { value: 'mobi', label: 'MOBI E-Book (.mobi)', category: 'E-Book / Document' },
  { value: 'docx', label: 'Word Document (.docx)', category: 'E-Book / Document' },
  { value: 'audio', label: 'Audio Publication / Audiobook (.mp3, .m4b)', category: 'Audio / Media' },
  { value: 'video', label: 'Video Resource / Lecture (.mp4, .mkv)', category: 'Video / Media' },
  { value: 'research_paper', label: 'Research Paper / Journal (.pdf)', category: 'Academic' },
  { value: 'dataset', label: 'Data Archive / Package (.zip, .csv)', category: 'Academic' },
  { value: 'interactive', label: 'Interactive HTML5 / SCORM Course', category: 'Interactive' },
  { value: 'other', label: 'Custom / Other Format...', category: 'Custom' }
];

const CATEGORIES = [
  'General',
  'Computer Science & IT',
  'Engineering & Technology',
  'Medical & Health Sciences',
  'Business & Management',
  'Natural Sciences',
  'Social Sciences',
  'Law & Public Policy',
  'Arts & Humanities',
  'Literature & Fiction'
];

/**
 * UploadDigitalBookModal Component
 * Single Responsibility: Modal form for uploading/creating digital publications and configuring DRM seats & formats.
 */
export default function UploadDigitalBookModal({
  isOpen,
  onClose,
  formData,
  setFormData,
  formError,
  isSubmitting,
  onSubmit
}) {
  const [isCustomFormat, setIsCustomFormat] = useState(false);
  const [customFormatVal, setCustomFormatVal] = useState('');
  const [activeTab, setActiveTab] = useState('metadata'); // 'metadata' | 'drm'

  if (!isOpen) return null;

  const handleFormatChange = (val) => {
    if (val === 'other') {
      setIsCustomFormat(true);
      setFormData({ ...formData, fileFormat: customFormatVal || 'custom' });
    } else {
      setIsCustomFormat(false);
      setFormData({ ...formData, fileFormat: val });
    }
  };

  const handleCustomFormatInput = (val) => {
    setCustomFormatVal(val);
    setFormData({ ...formData, fileFormat: val.trim().toLowerCase() || 'custom' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <BookOpen size={18} />
            </span>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Add Digital Publication</h3>
              <p className="text-[11px] text-slate-500">Configure publication metadata, digital format & DRM licensing</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex px-6 pt-3 border-b border-slate-100 dark:border-slate-800 gap-4 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={() => setActiveTab('metadata')}
            className={`pb-2.5 text-xs font-bold transition-all relative ${
              activeTab === 'metadata'
                ? 'text-purple-600 dark:text-purple-400'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            1. Publication & Format Info
            {activeTab === 'metadata' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('drm')}
            className={`pb-2.5 text-xs font-bold transition-all relative ${
              activeTab === 'drm'
                ? 'text-purple-600 dark:text-purple-400'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            2. DRM Rights & Concurrency
            {activeTab === 'drm' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
            )}
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="digital-upload-form" onSubmit={onSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs">
          {formError && (
            <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {activeTab === 'metadata' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Publication Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title || ''}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Author / Creator *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.author || ''}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Digital Asset Format *
                  </label>
                  <select
                    value={isCustomFormat ? 'other' : (formData.fileFormat || 'pdf')}
                    onChange={(e) => handleFormatChange(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {STANDARD_FORMATS.map(f => (
                      <option key={f.value} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                </div>

                {isCustomFormat && (
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Specify Custom Format Name / Extension *
                    </label>
                    <input
                      type="text"
                      required
                      value={customFormatVal}
                      onChange={(e) => handleCustomFormatInput(e.target.value)}
                      placeholder="e.g. cbz, djvu, flac, scorm"
                      className="w-full p-2.5 rounded-xl border border-purple-300 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/30 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-xs"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ISBN / DOI / Digital Identifier
                  </label>
                  <input
                    type="text"
                    value={formData.isbn || ''}
                    onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category || 'General'}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Digital Asset File URL or Storage Key
                  </label>
                  <input
                    type="text"
                    value={formData.fileUrl || ''}
                    onChange={(e) => setFormData({ ...formData, fileUrl: e.target.value })}
                    placeholder="https://storage.library.internal/assets/doc.pdf"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Description / Synopsis
                  </label>
                  <textarea
                    rows={3}
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'drm' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Max Concurrent Reader Seats *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    required
                    value={formData.maxSeats || 5}
                    onChange={(e) => setFormData({ ...formData, maxSeats: parseInt(e.target.value, 10) || 1 })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Number of patrons who can simultaneously read this asset.</p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Lease Duration (Hours) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="720"
                    required
                    value={formData.leaseHours || 24}
                    onChange={(e) => setFormData({ ...formData, leaseHours: parseInt(e.target.value, 10) || 1 })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Automatic session expiry & seat release timeout.</p>
                </div>
              </div>

              {/* DRM Security Controls Box */}
              <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-900/40 space-y-3">
                <div className="flex items-center gap-2 text-purple-900 dark:text-purple-200 font-bold">
                  <Shield size={16} className="text-purple-600" />
                  <span>DRM Security & Asset Protection Policies</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allowDownload || false}
                      onChange={(e) => setFormData({ ...formData, allowDownload: e.target.checked })}
                      className="rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Allow Download</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allowPrint || false}
                      onChange={(e) => setFormData({ ...formData, allowPrint: e.target.checked })}
                      className="rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Allow Printing</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allowCopy || false}
                      onChange={(e) => setFormData({ ...formData, allowCopy: e.target.checked })}
                      className="rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Allow Clipboard Copy</span>
                  </label>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  ⚡ Dynamic viewer watermarks (member ID, IP, and session timestamp) are automatically rendered on all reading views.
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <div className="flex items-center gap-2">
            {activeTab === 'drm' ? (
              <button
                type="button"
                onClick={() => setActiveTab('metadata')}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
              >
                ← Back to Metadata
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('drm')}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100"
              >
                Next: DRM Settings →
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="digital-upload-form"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 transition shadow-sm flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <span>Publishing Asset...</span>
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  <span>Create Digital Publication</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
