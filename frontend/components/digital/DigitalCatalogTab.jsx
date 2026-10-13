'use client';
import React from 'react';
import { Search, Eye, Download, Pencil, Trash2 } from 'lucide-react';

export default function DigitalCatalogTab({
  digitalList = [],
  isLoading,
  searchQuery,
  setSearchQuery,
  selectedFormat,
  setSelectedFormat,
  handleStartReaderSession,
  handleDownloadBook,
  onEditBook,
  onDeleteBook,
  isStaff
}) {
  const filteredList = digitalList.filter(
    (bk) => !selectedFormat || (bk.fileFormat || '').toLowerCase() === selectedFormat.toLowerCase()
  );

  return (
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
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-5 shadow-sm space-y-4">
              <div className="space-y-2">
                <div className="h-5 w-4/5 rounded-lg skeleton-shimmer" />
                <div className="h-3.5 w-1/2 rounded-md skeleton-shimmer" />
              </div>
              <div className="h-16 rounded-xl skeleton-shimmer" />
              <div className="flex justify-between items-center pt-2">
                <div className="h-6 w-20 rounded-full skeleton-shimmer" />
                <div className="h-8 w-24 rounded-xl skeleton-shimmer" />
              </div>
            </div>
          ))
        ) : filteredList.length === 0 ? (
          <div className="col-span-full py-12 text-center text-xs text-slate-400">
            {isStaff
              ? 'No digital publication assets found matching criteria. Click "Add Digital Publication" to add one.'
              : 'No digital publication assets found.'}
          </div>
        ) : (
          filteredList.map((bk) => {
            const availableSeats = (bk.totalSeats || bk.maxSeats || 5) - (bk.activeSeats || 0);
            return (
              <div
                key={bk.id}
                className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex justify-between items-start gap-2 min-w-0">
                    <div className="space-y-1 min-w-0 flex-1">
                      <h4
                        className="font-extrabold text-sm text-slate-900 dark:text-white truncate block"
                        title={bk.title}
                      >
                        {bk.title}
                      </h4>
                      <p
                        className="text-xs text-slate-500 dark:text-slate-400 truncate break-all block"
                        title={bk.author}
                      >
                        {bk.author}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                        {bk.fileFormat || 'PDF'}
                      </span>

                      {isStaff && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onEditBook) onEditBook(bk);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-slate-200 dark:border-slate-800 transition"
                            title="Edit Publication"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onDeleteBook) onDeleteBook(bk);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-800 transition"
                            title="Delete Publication"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 mt-4 text-xs text-slate-600 dark:text-slate-400 min-w-0">
                    <div className="flex justify-between items-center text-[11px] min-w-0 gap-2">
                      <span className="text-slate-400 shrink-0">Category:</span>
                      <span
                        className="font-semibold text-slate-800 dark:text-slate-200 truncate"
                        title={bk.category || 'General'}
                      >
                        {bk.category || 'General'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400 shrink-0">Seats Capacity:</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        {bk.activeSeats || 0} / {bk.totalSeats || bk.maxSeats} In-Use
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-400 shrink-0">Lease Duration:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {bk.leaseHours || 24} Hours
                      </span>
                    </div>

                    {/* DRM Policy Badges */}
                    <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px]">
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
  );
}
