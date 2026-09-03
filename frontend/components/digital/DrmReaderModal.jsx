'use client';
import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * DrmReaderModal Component
 * Single Responsibility: Secure DRM reader canvas with zoom, page navigation, and dynamic session watermarking.
 */
export default function DrmReaderModal({
  readingBook,
  activeSession,
  currentPage,
  zoomLevel,
  contentSnippet,
  watermarkText,
  user,
  onPageChange,
  onZoomChange,
  onClose
}) {
  if (!readingBook || !activeSession) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex flex-col">
      {/* Reader Topbar */}
      <div className="p-4 bg-slate-900 border-b border-white/10 flex items-center justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center font-bold text-xs">
            DRM
          </div>
          <div>
            <h3 className="font-extrabold text-sm">{readingBook.title}</h3>
            <p className="text-[10px] text-slate-400 font-mono">
              TOKEN: {activeSession.token?.slice(-8)} • Lease Active
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-bold">
          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
            <button
              onClick={() => onPageChange(Math.max(1, currentPage - 1))}
              className="hover:text-purple-400"
            >
              <ChevronLeft size={16} />
            </button>
            <span>Page {currentPage} of 320</span>
            <button
              onClick={() => onPageChange(currentPage + 1)}
              className="hover:text-purple-400"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
            <button onClick={() => onZoomChange(Math.max(50, zoomLevel - 10))}>-</button>
            <span>{zoomLevel}%</span>
            <button onClick={() => onZoomChange(Math.min(200, zoomLevel + 10))}>+</button>
          </div>

          <button onClick={onClose} className="p-2 text-rose-400 hover:text-rose-300">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Protected Content Viewing Container */}
      <div className="flex-1 bg-[#0a0f1d] relative flex items-center justify-center p-6 overflow-hidden select-none">
        {/* Dynamic Translucent DRM Watermark */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-10 rotate-[-25deg]">
          <div className="text-center font-mono font-black text-white text-sm uppercase tracking-widest leading-loose">
            {watermarkText}
          </div>
        </div>

        {/* Reader Content Page Surface */}
        <div
          className="bg-white text-slate-900 p-8 rounded-2xl max-w-3xl w-full shadow-2xl space-y-4 relative z-0 border border-white/10"
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
        >
          <div className="flex justify-between items-center border-b border-slate-100 pb-3 text-xs font-bold text-purple-600">
            <span>{readingBook.title} — Page {currentPage}</span>
            <span className="font-mono text-[10px] text-slate-400">AES-256 ENCRYPTED STREAM</span>
          </div>

          <div className="text-sm leading-relaxed space-y-3 font-serif py-4">
            <p className="font-bold text-slate-900 text-base">
              Chapter {currentPage}: System Architecture & Cryptographic Isolation
            </p>
            <p className="text-slate-700">
              {contentSnippet || 'Loading protected DRM publication stream data from secure backend vault...'}
            </p>
            <p className="text-slate-600 text-xs">
              In modern multi-tenant enterprise architectures, digital rights enforcement requires cryptographic session binding, concurrent seat licensing verification, dynamic session watermarking, and server-side heartbeat validation to prevent unauthorized copying.
            </p>
          </div>

          <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-[10px] text-slate-400">
            <span>Licensed to {user?.email || 'Authorized Member'}</span>
            <span>AI Library OS Digital DRM Engine</span>
          </div>
        </div>
      </div>
    </div>
  );
}
