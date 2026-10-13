'use client';
import React, { useState, useEffect } from 'react';
import { X, Shield, BookOpen, CheckCircle2, AlertCircle, Cloud, Link2, Key, HelpCircle } from 'lucide-react';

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
 * Single Responsibility: Multi-step modal for uploading/creating digital publications with enforced Digital Asset source & DRM licensing validation.
 */
export default function UploadDigitalBookModal({
  isOpen,
  onClose,
  formData,
  setFormData,
  formError,
  setFormError,
  isSubmitting,
  onSubmit,
  isEdit = false
}) {
  const [isCustomFormat, setIsCustomFormat] = useState(false);
  const [customFormatVal, setCustomFormatVal] = useState('');
  const [activeTab, setActiveTab] = useState('metadata'); // 'metadata' | 'drm'
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab('metadata');
      setLocalError('');
      if (formData?.fileFormat && !STANDARD_FORMATS.some(f => f.value === formData.fileFormat)) {
        setIsCustomFormat(true);
        setCustomFormatVal(formData.fileFormat);
      } else {
        setIsCustomFormat(false);
        setCustomFormatVal('');
      }
    }
  }, [isOpen, formData?.fileFormat]);

  if (!isOpen) return null;

  const displayError = formError || localError;

  const updateField = (field, value) => {
    setFormData({ ...formData, [field]: value });
    if (localError) setLocalError('');
    if (setFormError) setFormError('');
  };

  const handleFormatChange = (val) => {
    if (val === 'other') {
      setIsCustomFormat(true);
      updateField('fileFormat', customFormatVal || 'custom');
    } else {
      setIsCustomFormat(false);
      updateField('fileFormat', val);
    }
  };

  const handleCustomFormatInput = (val) => {
    setCustomFormatVal(val);
    updateField('fileFormat', val.trim().toLowerCase() || 'custom');
  };

  const hasDigitalAsset = Boolean(formData?.fileUrl?.trim() || formData?.storageKey?.trim());

  // Step 1 Validation
  const validateStep1 = () => {
    if (!formData.title || !formData.title.trim()) {
      const err = 'Publication Title is required.';
      setLocalError(err);
      if (setFormError) setFormError(err);
      return false;
    }
    if (!formData.author || !formData.author.trim()) {
      const err = 'Author / Creator is required.';
      setLocalError(err);
      if (setFormError) setFormError(err);
      return false;
    }
    if (isCustomFormat && !customFormatVal.trim()) {
      const err = 'Please specify the custom format name or extension.';
      setLocalError(err);
      if (setFormError) setFormError(err);
      return false;
    }
    if (!hasDigitalAsset) {
      const err = 'Digital Asset is required: Please provide either a File URL or a Storage Key before proceeding to DRM Settings.';
      setLocalError(err);
      if (setFormError) setFormError(err);
      return false;
    }
    setLocalError('');
    if (setFormError) setFormError('');
    return true;
  };

  // Step 2 Validation
  const validateStep2 = () => {
    const seats = parseInt(formData.maxSeats, 10);
    if (isNaN(seats) || seats < 1 || seats > 1000) {
      const err = 'DRM Settings: Max Concurrent Reader Seats must be between 1 and 1000.';
      setLocalError(err);
      if (setFormError) setFormError(err);
      return false;
    }
    const hours = parseInt(formData.leaseHours, 10);
    if (isNaN(hours) || hours < 1 || hours > 720) {
      const err = 'DRM Settings: Lease Duration must be between 1 and 720 hours.';
      setLocalError(err);
      if (setFormError) setFormError(err);
      return false;
    }
    return true;
  };

  const handleProceedToDrm = (e) => {
    if (e) e.preventDefault();
    if (validateStep1()) {
      setActiveTab('drm');
    }
  };

  const handleTabClick = (tab) => {
    if (tab === 'drm') {
      if (validateStep1()) {
        setActiveTab('drm');
      }
    } else {
      setActiveTab('metadata');
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();

    // 1. Digital Asset Validation
    if (!validateStep1()) {
      setActiveTab('metadata');
      return;
    }

    // 2. DRM Settings Completion Requirement
    if (activeTab !== 'drm') {
      const err = 'Next – DRM Settings must be completed before Create Digital Publication is allowed.';
      setLocalError(err);
      if (setFormError) setFormError(err);
      setActiveTab('drm');
      return;
    }

    if (!validateStep2()) {
      return;
    }

    setLocalError('');
    if (setFormError) setFormError('');
    onSubmit(e);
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
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                {isEdit ? 'Edit Digital Publication & DRM' : 'Add Digital Publication'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {isEdit
                  ? 'Update publication metadata, digital asset source & DRM licensing policies'
                  : 'Configure publication metadata, digital asset source & DRM licensing'}
              </p>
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

        {/* Multi-Step Wizard Tabs Navigation */}
        <div className="flex px-6 pt-3 border-b border-slate-100 dark:border-slate-800 gap-4 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={() => handleTabClick('metadata')}
            className={`pb-2.5 text-xs font-bold transition-all relative flex items-center gap-1.5 ${
              activeTab === 'metadata'
                ? 'text-purple-600 dark:text-purple-400'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
              activeTab === 'metadata'
                ? 'bg-purple-600 text-white'
                : hasDigitalAsset
                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
            }`}>
              1
            </span>
            <span>1. Publication & Digital Asset</span>
            {activeTab === 'metadata' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleTabClick('drm')}
            className={`pb-2.5 text-xs font-bold transition-all relative flex items-center gap-1.5 ${
              activeTab === 'drm'
                ? 'text-purple-600 dark:text-purple-400'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
              activeTab === 'drm'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
            }`}>
              2
            </span>
            <span>2. Next – DRM Settings</span>
            {activeTab === 'drm' && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-purple-600 rounded-full" />
            )}
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="digital-upload-form"
          onSubmit={handleFormSubmit}
          autoComplete="off"
          className="p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0 text-xs"
        >
          {displayError && (
            <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-start gap-2 shadow-sm">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div className="flex-1">
                <span>{displayError}</span>
              </div>
            </div>
          )}

          {/* STEP 1: Metadata & Digital Asset */}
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
                    placeholder="e.g. Modern Operating Systems & Distributed Architecture"
                    value={formData.title || ''}
                    onChange={(e) => updateField('title', e.target.value)}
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
                    placeholder="e.g. Andrew S. Tanenbaum"
                    value={formData.author || ''}
                    onChange={(e) => updateField('author', e.target.value)}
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
                    placeholder="978-0133591620"
                    value={formData.isbn || ''}
                    onChange={(e) => updateField('isbn', e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category || 'General'}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {/* MANDATORY DIGITAL ASSET SECTION: File URL or Storage Key */}
                <div className="sm:col-span-2 p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                        <Cloud size={15} />
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white text-xs">
                        Digital Asset Source <span className="text-purple-600 dark:text-purple-400">*</span>
                      </span>
                    </div>

                    {hasDigitalAsset ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                        <CheckCircle2 size={11} /> Asset Configured
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1">
                        <AlertCircle size={11} /> File URL or Storage Key Required
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {/* Option A: Direct File URL */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                        <Link2 size={12} className="text-slate-400" />
                        <span>Direct File URL</span>
                      </label>
                      <input
                        type="text"
                        value={formData.fileUrl || ''}
                        onChange={(e) => updateField('fileUrl', e.target.value)}
                        placeholder="https://storage.library.internal/assets/document.pdf"
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-xs"
                      />
                    </div>

                    {/* Divider */}
                    <div className="relative flex py-1 items-center">
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                      <span className="flex-shrink mx-3 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded">
                        OR
                      </span>
                      <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                    </div>

                    {/* Option B: Cloud Storage Key */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1.5">
                        <Key size={12} className="text-slate-400" />
                        <span>Cloud Storage Key / S3 Object Key</span>
                      </label>
                      <input
                        type="text"
                        value={formData.storageKey || ''}
                        onChange={(e) => updateField('storageKey', e.target.value)}
                        placeholder="s3://library-vault/publications/arch-2026.pdf"
                        className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-xs"
                      />
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <HelpCircle size={12} className="shrink-0 text-slate-400" />
                    <span>Provide at least one asset source (File URL or Storage Key) to unlock DRM settings and publication.</span>
                  </p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Description / Synopsis
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Brief overview or synopsis of the digital resource..."
                    value={formData.description || ''}
                    onChange={(e) => updateField('description', e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: DRM Rights & Concurrency Settings */}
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
                    max="1000"
                    required
                    value={formData.maxSeats || 5}
                    onChange={(e) => updateField('maxSeats', parseInt(e.target.value, 10) || 1)}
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
                    onChange={(e) => updateField('leaseHours', parseInt(e.target.value, 10) || 1)}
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
                      onChange={(e) => updateField('allowDownload', e.target.checked)}
                      className="rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Allow Download</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allowPrint || false}
                      onChange={(e) => updateField('allowPrint', e.target.checked)}
                      className="rounded text-purple-600 focus:ring-purple-500 h-4 w-4"
                    />
                    <span className="font-semibold text-slate-800 dark:text-slate-200">Allow Printing</span>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.allowCopy || false}
                      onChange={(e) => updateField('allowCopy', e.target.checked)}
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
          <div>
            {activeTab === 'drm' ? (
              <button
                type="button"
                onClick={() => setActiveTab('metadata')}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition"
              >
                ← Back to Digital Asset
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === 'metadata' ? (
              <button
                type="button"
                onClick={handleProceedToDrm}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition shadow-sm flex items-center gap-1.5"
              >
                <span>Next: DRM Settings →</span>
              </button>
            ) : (
              <>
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
                    <span>{isEdit ? 'Saving Changes...' : 'Publishing Asset...'}</span>
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      <span>{isEdit ? 'Save Changes' : 'Create Digital Publication'}</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

