'use client';

import { useState, useEffect } from 'react';
import {
  BookOpen, Layers, Barcode, UserCheck,
  ArrowRightLeft, RotateCcw, Cpu, Sparkles
} from 'lucide-react';

const pipelineNodes = [
  {
    id: 'catalog',
    icon: BookOpen,
    label: 'Book Cataloging',
    sub: 'ISBN Auto-Fill & Marc21/Dewey',
    code: '01',
    theme: {
      lightBg: 'bg-purple-100/80 text-purple-700 border-purple-200',
      darkBg: 'dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/50',
      dot: 'bg-purple-500'
    },
    module: 'modules/books',
    description: 'Scans ISBN to auto-fetch Google Books/OpenLibrary metadata, cover art, Dublin Core tags, and Dewey Decimal classification.'
  },
  {
    id: 'shelves',
    icon: Layers,
    label: 'Shelf Management',
    sub: '3D Bay Mapping & Capacity',
    code: '02',
    theme: {
      lightBg: 'bg-indigo-100/80 text-indigo-700 border-indigo-200',
      darkBg: 'dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/50',
      dot: 'bg-indigo-500'
    },
    module: 'modules/shelves',
    description: 'Designates physical rack coordinates, shelf capacity limits, and section routing for rapid staff retrieval.'
  },
  {
    id: 'copies-rfid',
    icon: Barcode,
    label: 'Copy Serializer & RFID',
    sub: 'Barcode QR & UHF Tag Sync',
    code: '03',
    theme: {
      lightBg: 'bg-sky-100/80 text-sky-700 border-sky-200',
      darkBg: 'dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/50',
      dot: 'bg-sky-500'
    },
    module: 'modules/book-copies',
    description: 'Generates unique serialized copy IDs (LIB-BK-004), dynamic Code-128 barcodes, and UHF RFID anti-theft gate pairing.'
  },
  {
    id: 'member',
    icon: UserCheck,
    label: 'Member Identity',
    sub: 'Digital Pass & Reading Graph',
    code: '04',
    theme: {
      lightBg: 'bg-emerald-100/80 text-emerald-700 border-emerald-200',
      darkBg: 'dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50',
      dot: 'bg-emerald-500'
    },
    module: 'modules/members',
    description: 'Maintains member borrowing quotas, reading history vectors, contactless QR digital cards, and trust score metrics.'
  },
  {
    id: 'circulation',
    icon: ArrowRightLeft,
    label: 'Smart Circulation',
    sub: '1-Sec Kiosk Self-Checkout',
    code: '05',
    theme: {
      lightBg: 'bg-cyan-100/80 text-cyan-700 border-cyan-200',
      darkBg: 'dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/50',
      dot: 'bg-cyan-500'
    },
    module: 'modules/circulation',
    description: 'Executes instantaneous multi-book batch checkout, enforces loan rules, and dispatches automated WhatsApp/Email receipts.'
  },
  {
    id: 'reservations',
    icon: RotateCcw,
    label: 'Drop-Box & Holds',
    sub: 'Smart Return & Queue Hold',
    code: '06',
    theme: {
      lightBg: 'bg-purple-100/80 text-purple-700 border-purple-200',
      darkBg: 'dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/50',
      dot: 'bg-purple-500'
    },
    module: 'modules/reservations',
    description: '24/7 intelligent return box reconciles loans, clears member liabilities, and triggers waitlist hold reservations.'
  },
  {
    id: 'ai-engine',
    icon: Cpu,
    label: 'Neural AI Core',
    sub: 'Vector Embeddings & Search',
    code: '07',
    theme: {
      lightBg: 'bg-indigo-100/80 text-indigo-700 border-indigo-200',
      darkBg: 'dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/50',
      dot: 'bg-indigo-500'
    },
    module: 'modules/ai-engine',
    description: 'Generates semantic high-dimensional vector embeddings on book collections, enabling AI search and personalized recommendations.'
  },
  {
    id: 'erp-analytics',
    icon: Sparkles,
    label: 'ERP & Multi-Branch',
    sub: 'Dead-Stock & Auto-PO Signal',
    code: '08',
    theme: {
      lightBg: 'bg-cyan-100/80 text-cyan-700 border-cyan-200',
      darkBg: 'dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/50',
      dot: 'bg-cyan-500'
    },
    module: 'modules/analytics',
    description: 'Computes dead-stock transfer recommendations between branches and generates automated ERP vendor purchase requisitions.'
  },
];

export default function ShelfToSignal() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 8);
    }, 2500);
    return () => clearInterval(timer);
  }, []);

  const currentNode = pipelineNodes[activeStep];
  const upperNodes = pipelineNodes.slice(0, 4);
  const lowerNodes = pipelineNodes.slice(4, 8);

  const renderCard = (node, index) => {
    const Icon = node.icon;
    const isActive = activeStep === index;
    return (
      <div
        key={node.id}
        onClick={() => setActiveStep(index)}
        className={`group relative p-3.5 sm:p-5 rounded-2xl border transition-all duration-300 cursor-pointer flex flex-col justify-between ${
          isActive
            ? 'border-purple-500 dark:border-cyan-400 bg-white dark:bg-[#111a35] shadow-xl shadow-purple-500/15 dark:shadow-cyan-500/20 scale-[1.02] sm:scale-[1.03] ring-1 ring-purple-500/30 dark:ring-cyan-400/30'
            : 'border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 hover:border-purple-400 dark:hover:border-cyan-400 hover:bg-white dark:hover:bg-[#111a35] shadow-sm hover:shadow-md'
        }`}
      >
        {/* Top code badge */}
        <div className="flex items-center justify-between mb-2 sm:mb-4">
          <span className={`text-[10px] sm:text-[11px] font-black px-2 py-0.5 sm:px-2.5 rounded-md border font-mono ${
            isActive 
              ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white border-transparent shadow-xs' 
              : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10'
          }`}>
            {node.code}
          </span>
          {isActive && (
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500 dark:bg-cyan-400"></span>
            </span>
          )}
        </div>

        {/* Icon Node with Dynamic Node Theme */}
        <div className="my-1.5 sm:my-2">
          <div className={`w-9 h-9 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center transition-all ${
            isActive 
              ? 'bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 text-white shadow-lg shadow-purple-500/30 scale-105' 
              : `${node.theme.lightBg} ${node.theme.darkBg} border group-hover:scale-105 shadow-xs`
          }`}>
            <Icon size={18} className="sm:hidden" strokeWidth={2.2} />
            <Icon size={22} className="hidden sm:block" strokeWidth={2.2} />
          </div>
        </div>

        {/* Title & Subtitle */}
        <div>
          <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-cyan-300 transition-colors leading-snug">
            {node.label}
          </h3>
          <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 line-clamp-1 font-medium">
            {node.sub}
          </p>
        </div>
      </div>
    );
  };

  return (
    <section className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 border-t border-b border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-[#070b18]/70 backdrop-blur-xl overflow-hidden transition-colors duration-200">
      {/* Background Decorative Grid & Light Streaks */}
      <div className="absolute inset-0 bg-[radial-gradient(#6366f115_1px,transparent_1px)] [background-size:28px_28px] opacity-70 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[800px] h-[300px] bg-purple-500/10 dark:bg-purple-600/15 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
            <Sparkles size={13} className="text-purple-600 dark:text-purple-400 animate-spin" style={{ animationDuration: '8s' }} />
            The Intelligence Pipeline
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
            From Shelf to <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Signal.</span>
          </h2>
          <p className="mt-3 sm:mt-4 text-xs sm:text-base text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
            Physical books. Digital intelligence. Powered by an autonomous AI neural backbone that transforms static library shelves into real-time operational signals.
          </p>
        </div>

        {/* Pipeline Flow Visualization */}
        <div className="relative max-w-5xl mx-auto">
          {/* Row 1: Physical Ingestion & Space Allocation (01-04) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 relative z-10">
            {upperNodes.map((node, index) => renderCard(node, index))}
          </div>

          {/* Connected Flow Turn Indicator */}
          <div className="my-4 hidden md:flex items-center justify-center relative py-2">
            <div className="h-[2px] w-full bg-gradient-to-r from-purple-500/30 via-cyan-500/50 to-purple-500/30 relative">
              <div 
                className="absolute top-1/2 -translate-y-1/2 h-3 w-12 bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full blur-[3px] transition-all duration-700"
                style={{ left: `${(activeStep / 7) * 90}%` }}
              />
            </div>
            <div className="absolute px-4 py-1 rounded-full bg-white dark:bg-[#0c1328] border border-slate-200 dark:border-white/10 text-[10px] font-black uppercase tracking-widest text-purple-700 dark:text-cyan-400 shadow-md">
              Continuous Intelligence Loop
            </div>
          </div>

          {/* Row 2: Digital Intelligence to High-Impact Signal (05-08) */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 relative z-10 mt-3 md:mt-0">
            {lowerNodes.map((node, index) => renderCard(node, index + 4))}
          </div>

          {/* Active Step Live Context Card */}
          <div className="mt-6 sm:mt-8 p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0c1328]/90 backdrop-blur-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 shadow-lg dark:shadow-none">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-700 dark:text-purple-300 shadow-sm shrink-0 mt-0.5 sm:mt-0">
                <Sparkles size={18} className="sm:hidden animate-pulse" />
                <Sparkles size={20} className="hidden sm:block animate-pulse" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-0.5">
                  <span>Stage {currentNode.code}</span>
                  <span>&bull;</span>
                  <span className="font-mono text-purple-700 dark:text-cyan-300 font-semibold">{currentNode.module}</span>
                </div>
                <div className="text-xs sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                  {currentNode.label}: <span className="text-purple-700 dark:text-cyan-300 font-semibold">{currentNode.sub}</span>
                </div>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed font-normal">
                  {currentNode.description}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-white/10 w-full sm:w-auto justify-between sm:justify-start">
              <span className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-mono">Status: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">ACTIVE (0.04s)</strong></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

