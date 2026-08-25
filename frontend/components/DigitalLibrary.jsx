'use client';
import React, { useState } from 'react';
import { ShieldCheck, Clock, Lock, Eye, ChevronLeft, ChevronRight, Maximize2, FileText } from 'lucide-react';

export default function DigitalLibrary({ activeTenant, books = [], user }) {
  const isPremium = activeTenant?.tier === 'premium';
  const digitalBooks = books.filter((b) => b.isDigital);
  const [readingBook, setReadingBook] = useState(digitalBooks[0] || null);
  const [currentPage, setCurrentPage] = useState(1);

  if (!isPremium) {
    return (
      <div className="glass-card p-12 text-center max-w-xl mx-auto my-12 bg-white dark:bg-[#0b1120] border border-amber-500/30">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-4">
          <Lock size={28} />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">DRM Digital Reader Locked</h2>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 mb-4 leading-relaxed">
          Encrypted e-book hosting with Digital Rights Management (DRM), watermarked PDF viewing, and token-bound leasing requires the <strong className="text-amber-600 dark:text-amber-400">Premium Plan</strong>.
        </p>
        <span className="badge badge-warning text-xs px-3 py-1">
          Current Tier: {(activeTenant?.tier || 'basic').toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">DRM Digital Reader Engine</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Encrypted e-books, time-bound leasing tokens, watermarking & print protection
          </p>
        </div>
        <span className="badge badge-premium">
          <ShieldCheck size={13} /> DRM AES-256 Active
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Book Selection Panel */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <FileText size={18} className="text-indigo-500" /> Digital Catalogue Index
            </h3>
            <div className="space-y-3">
              {digitalBooks.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No digital assets uploaded yet. Books tagged as digital appear here automatically.
                </div>
              ) : (
                digitalBooks.map((bk) => (
                  <div
                    key={bk.id}
                    onClick={() => { setReadingBook(bk); setCurrentPage(1); }}
                    className={`p-4 rounded-xl border cursor-pointer flex justify-between items-center transition-all ${
                      readingBook?.id === bk.id
                        ? 'bg-indigo-500/10 border-indigo-500 dark:bg-indigo-500/20'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 hover:border-indigo-500/40'
                    }`}
                  >
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">{bk.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">by {bk.author}</p>
                      <div className="text-[10px] text-indigo-600 dark:text-cyan-400 mt-1 font-mono">
                        Lease Token: TK-88210-24H
                      </div>
                    </div>
                    <button className="btn btn-secondary text-xs px-3 py-1.5 rounded-lg">
                      <Eye size={14} /> Inspect
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Reader Canvas Preview */}
        {readingBook && (
          <div className="glass-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{readingBook.title}</h3>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mt-0.5">
                    <Clock size={13} /> Lease Valid for 23h 59m
                  </div>
                </div>
                <span className="badge badge-premium text-[10px]">Copy/Print Guarded</span>
              </div>

              {/* Reader Surface */}
              <div className="bg-slate-900 rounded-2xl h-[340px] relative flex items-center justify-center p-6 overflow-hidden shadow-inner border border-white/10">
                <div className="absolute rotate-[-30deg] text-xs font-mono font-black text-white/5 pointer-events-none select-none text-center uppercase tracking-widest leading-loose">
                  DRM PROTECTED — {activeTenant?.name} — {user?.email || 'USER'}
                </div>

                <div className="bg-white text-slate-900 p-6 rounded-xl max-w-[88%] shadow-2xl space-y-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                    Chapter {currentPage}: System Architecture & Isolation
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">
                    High-availability distributed library systems rely on multi-tenant schema partitioning, consensus algorithms, and strict RBAC authorization controls...
                  </p>
                  <p className="text-[10px] text-slate-400 italic pt-2 border-t border-slate-100">
                    Simulated DRM e-reader preview — protected PDF viewer container.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-200 dark:border-white/10 mt-4">
              <div className="flex items-center gap-2">
                <button
                  className="btn btn-secondary text-xs p-2 rounded-xl"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Page {currentPage} of 320
                </span>
                <button
                  className="btn btn-secondary text-xs p-2 rounded-xl"
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <button className="btn btn-secondary text-xs px-3 py-2 rounded-xl">
                <Maximize2 size={14} /> Fullscreen
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
