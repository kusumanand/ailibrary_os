'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  BookOpen, Sparkles, Building2, Cpu, ShieldCheck,
  Play, ArrowRight, Sun, Moon, Menu, X,
  Facebook, Instagram, Youtube, Linkedin, Phone, Mail,
  Zap, CheckCircle2, ScanLine, Brain, Users, BarChart3,
  Shield, Check, Search, Radio, ChevronRight
} from 'lucide-react';

// Specialized Custom Landing Subcomponents
import HeroScene from '../components/landing/HeroScene';
import ShelfToSignal from '../components/landing/ShelfToSignal';
import ConnectedEcosystem from '../components/landing/ConnectedEcosystem';
import LibraryAtAGlance from '../components/landing/LibraryAtAGlance';
import AIBrainHologram from '../components/landing/AIBrainHologram';
import DayInsideLibrary from '../components/landing/DayInsideLibrary';
import BranchAndRoles from '../components/landing/BranchAndRoles';
import SecurityAndAnalytics from '../components/landing/SecurityAndAnalytics';
import PricingAndTestimonials from '../components/landing/PricingAndTestimonials';
import FutureCtaBanner from '../components/landing/FutureCtaBanner';

export default function LibraricoreLanding() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  // Interactive Modals for Floating Cards and Buttons
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [insightsModalOpen, setInsightsModalOpen] = useState(false);
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [memberModalOpen, setMemberModalOpen] = useState(false);

  useEffect(() => {
    // Default to dark mode to match reference aesthetic
    const saved = localStorage.getItem('ai-library-theme');
    if (saved === 'light') {
      setDarkMode(false);
      document.documentElement.classList.remove('dark');
    } else {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('ai-library-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('ai-library-theme', 'light');
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 dark:bg-[#060813] font-sans text-slate-900 dark:text-slate-100 selection:bg-purple-500/30 transition-colors duration-200">

      {/* Dynamic Ambient Background Glows - Refined & Subtle */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-25 dark:opacity-20">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px]" />
        <div className="absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[180px]" />
      </div>

      {/* ================= STICKY UNIFIED NAVBAR ================= */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#070b18]/85 backdrop-blur-2xl transition-colors duration-200 shadow-xs dark:shadow-none">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-3.5 py-2.5 sm:px-6 sm:py-3.5 lg:px-8">

          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3 group min-w-0">
            <div className="relative flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 p-[1.5px] shadow-lg shadow-purple-500/25 group-hover:shadow-purple-500/40 transition-all duration-300 shrink-0">
              <div className="flex h-full w-full items-center justify-center rounded-[10px] sm:rounded-[14px] bg-white dark:bg-[#080d1e]">
                <BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600 dark:text-cyan-400" />
              </div>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white truncate">
                LIBRARI<span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">CORE</span>
              </span>
              <span className="text-[8.5px] sm:text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-slate-400 font-bold -mt-0.5 sm:-mt-1">
                Autonomous Core
              </span>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center gap-8 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <a href="#platform" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Platform</a>
            <a href="#solutions" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Solutions</a>
            <a href="#ai-engine" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">AI Engine</a>
            <a href="#resources" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Resources</a>
            <a href="#pricing" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Pricing</a>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:text-purple-600 dark:hover:text-cyan-400 hover:border-purple-400/50 transition-all cursor-pointer shadow-xs"
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors uppercase tracking-wider"
            >
              Login
            </Link>

            <Link
              href="/signup"
              className="hidden xs:inline-flex sm:inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 px-3 sm:px-5 py-1.5 sm:py-2.5 text-[11px] sm:text-xs font-black uppercase tracking-wider text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 whitespace-nowrap"
            >
              <span>Explore</span>
              <ArrowRight size={13} className="hidden sm:inline" />
            </Link>

            {/* Mobile Hamburger Toggle */}
            <button
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 md:hidden text-slate-800 dark:text-white cursor-pointer"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {/* Mobile Dropdown Nav */}
        {menuOpen && (
          <div className="border-t border-slate-200 dark:border-white/10 px-5 py-4 md:hidden bg-white/95 dark:bg-[#070b18]/95 backdrop-blur-2xl animate-in slide-in-from-top duration-200 shadow-2xl">
            <div className="flex flex-col gap-3.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <a href="#platform" onClick={() => setMenuOpen(false)} className="py-1 hover:text-purple-600 dark:hover:text-cyan-400">Platform</a>
              <a href="#solutions" onClick={() => setMenuOpen(false)} className="py-1 hover:text-purple-600 dark:hover:text-cyan-400">Solutions</a>
              <a href="#ai-engine" onClick={() => setMenuOpen(false)} className="py-1 hover:text-purple-600 dark:hover:text-cyan-400">AI Engine</a>
              <a href="#resources" onClick={() => setMenuOpen(false)} className="py-1 hover:text-purple-600 dark:hover:text-cyan-400">Resources</a>
              <a href="#pricing" onClick={() => setMenuOpen(false)} className="py-1 hover:text-purple-600 dark:hover:text-cyan-400">Pricing</a>
              <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-col gap-2.5">
                <Link href="/login" onClick={() => setMenuOpen(false)} className="text-center py-2 text-slate-900 dark:text-white font-bold rounded-xl bg-slate-100 dark:bg-white/5">
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 py-3 text-xs font-black uppercase tracking-wider text-white shadow-md"
                >
                  Explore Platform
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ================= HERO SECTION (DUAL THEME: LIGHT & DARK MODE VIEWPORT) ================= */}
      <section id="top" className="relative z-10 w-full min-h-[calc(100vh-65px)] lg:h-[calc(100vh-65px)] lg:max-h-[960px] flex items-center justify-center overflow-hidden border-b border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#060a17] py-8 sm:py-12 lg:py-0 transition-colors duration-200">

        {/* Atmospheric Library Backdrop */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <img
            src="/hero-library-clean-bg.jpg"
            alt="Library OS Atmosphere"
            className="w-full h-full object-cover object-center opacity-45 dark:opacity-60 pointer-events-none select-none transition-opacity duration-300"
          />
          {/* Subtle Contrast & Ambient Gradients */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-50/80 via-slate-50/55 to-slate-50/75 dark:from-[#060a17]/85 dark:via-[#060a17]/65 dark:to-[#060a17]/80 pointer-events-none transition-colors duration-200" />
          <div className="absolute inset-0 bg-radial from-transparent via-transparent to-slate-50/60 dark:to-[#060a17]/80 pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(#6366f115_1px,transparent_1px)] [background-size:24px_24px] opacity-30 pointer-events-none" />
        </div>

        {/* Responsive 2-Column Content Container */}
        <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-2 lg:-translate-y-4 xl:-translate-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">

            {/* ================= LEFT COLUMN: TYPOGRAPHY, FEATURE PILLS & CTAS ================= */}
            <div className="lg:col-span-6 xl:col-span-6 flex flex-col items-start text-left z-20 max-w-xl lg:max-w-[530px]">

              {/* 1. Pill Badge */}
              <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 bg-white/90 dark:bg-[#0e122b]/90 border border-purple-500/30 dark:border-purple-500/40 shadow-sm dark:shadow-[0_0_12px_rgba(168,85,247,0.3)] backdrop-blur-md mb-2 cursor-default group hover:border-purple-400 transition-colors">
                <BookOpen size={12} className="text-purple-600 dark:text-purple-400" />
                <span className="text-[10.5px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-wide">
                  Smarter Libraries &nbsp;•&nbsp; Brighter Futures
                </span>
              </div>

              {/* 2. Main Headline (Serif Typography matching reference) */}
              <h1 className="text-2xl sm:text-3xl lg:text-[35px] xl:text-[40px] font-serif font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                AI Powered
                <span className="bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 dark:from-[#38bdf8] dark:via-[#818cf8] dark:to-[#c084fc] bg-clip-text text-transparent block mt-0.5">
                  Library Management System
                </span>
              </h1>

              {/* 3. Subtitle Description */}
              <p className="mt-2 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed font-normal max-w-lg">
                A modern, intelligent and efficient library system to manage books, members, circulation and more — all in one place.
              </p>

              {/* 4. 4 Feature Pills in a Clean Row */}
              <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 w-full max-w-xl">

                {/* Feature 1: Digital Catalog */}
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-xl bg-white/90 dark:bg-[#0b1228]/85 border border-slate-200 dark:border-blue-500/25 backdrop-blur-md hover:border-cyan-500 hover:bg-white dark:hover:bg-[#0f1836]/95 transition-all duration-200 group cursor-default shadow-xs dark:shadow-none min-w-0">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-400/30 flex items-center justify-center text-blue-600 dark:text-cyan-400 group-hover:scale-105 transition-transform shrink-0">
                    <BookOpen size={12} />
                  </div>
                  <div className="flex flex-col leading-tight min-w-0">
                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-200 transition-colors truncate">Digital</span>
                    <span className="text-[8.5px] sm:text-[9px] font-medium text-slate-500 dark:text-slate-300 truncate">Catalog</span>
                  </div>
                </div>

                {/* Feature 2: Member Management */}
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-xl bg-white/90 dark:bg-[#0b1228]/85 border border-slate-200 dark:border-purple-500/25 backdrop-blur-md hover:border-purple-500 hover:bg-white dark:hover:bg-[#0f1836]/95 transition-all duration-200 group cursor-default shadow-xs dark:shadow-none min-w-0">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-purple-50 dark:bg-purple-500/15 border border-purple-200 dark:border-purple-400/30 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:scale-105 transition-transform shrink-0">
                    <Users size={12} />
                  </div>
                  <div className="flex flex-col leading-tight min-w-0">
                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-200 transition-colors truncate">Member</span>
                    <span className="text-[8.5px] sm:text-[9px] font-medium text-slate-500 dark:text-slate-300 truncate">Management</span>
                  </div>
                </div>

                {/* Feature 3: Smart Analytics */}
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-xl bg-white/90 dark:bg-[#0b1228]/85 border border-slate-200 dark:border-indigo-500/25 backdrop-blur-md hover:border-indigo-500 hover:bg-white dark:hover:bg-[#0f1836]/95 transition-all duration-200 group cursor-default shadow-xs dark:shadow-none min-w-0">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-400/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform shrink-0">
                    <BarChart3 size={12} />
                  </div>
                  <div className="flex flex-col leading-tight min-w-0">
                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-200 transition-colors truncate">Smart</span>
                    <span className="text-[8.5px] sm:text-[9px] font-medium text-slate-500 dark:text-slate-300 truncate">Analytics</span>
                  </div>
                </div>

                {/* Feature 4: Secure & Reliable */}
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-xl bg-white/90 dark:bg-[#0b1228]/85 border border-slate-200 dark:border-cyan-500/25 backdrop-blur-md hover:border-emerald-500 hover:bg-white dark:hover:bg-[#0f1836]/95 transition-all duration-200 group cursor-default shadow-xs dark:shadow-none min-w-0">
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-50 dark:bg-cyan-500/15 border border-emerald-200 dark:border-cyan-400/30 flex items-center justify-center text-emerald-600 dark:text-cyan-400 group-hover:scale-105 transition-transform shrink-0">
                    <ShieldCheck size={12} />
                  </div>
                  <div className="flex flex-col leading-tight min-w-0">
                    <span className="text-[10px] sm:text-[11px] font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-200 transition-colors truncate">Secure</span>
                    <span className="text-[8.5px] sm:text-[9px] font-medium text-slate-500 dark:text-slate-300 truncate">Reliable</span>
                  </div>
                </div>

              </div>

              {/* 5. Action CTAs */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:gap-3 w-full sm:w-auto">

                {/* Primary Button */}
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#8b5cf6] via-[#6366f1] to-[#3b82f6] px-5 sm:px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-[0_4px_18px_rgba(139,92,246,0.35)] hover:shadow-[0_6px_22px_rgba(59,130,246,0.5)] hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 tracking-wide flex-1 sm:flex-initial"
                >
                  <span>Explore Platform</span>
                  <ArrowRight size={14} />
                </Link>

                {/* Secondary Button */}
                <button
                  onClick={() => setDemoModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white dark:bg-[#0b1026]/90 hover:bg-slate-50 dark:hover:bg-[#12193b]/95 border border-slate-300 dark:border-white/20 hover:border-purple-400 dark:hover:border-cyan-400/60 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-white backdrop-blur-xl shadow-sm dark:shadow-lg hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer flex-1 sm:flex-initial"
                >
                  <div className="w-4 h-4 rounded-full bg-slate-900 dark:bg-white flex items-center justify-center text-white dark:text-slate-900">
                    <Play size={8} className="fill-current translate-x-0.5" />
                  </div>
                  <span>Watch Demo</span>
                </button>

              </div>

            </div>

            {/* ================= RIGHT COLUMN: 3D WORKSPACE (LAPTOP & FLOATING CARDS) ================= */}
            <div className="lg:col-span-6 xl:col-span-6 w-full flex items-center justify-center relative z-20">
              <HeroScene
                onOpenScan={() => setScanModalOpen(true)}
                onOpenInsights={() => setInsightsModalOpen(true)}
                onOpenBook={() => setBookModalOpen(true)}
                onOpenMember={() => setMemberModalOpen(true)}
              />
            </div>

          </div>

        </div>

      </section>

      {/* ================= 1. PIPELINE: FROM SHELF TO SIGNAL ================= */}
      <div id="solutions">
        <ShelfToSignal />
      </div>

      {/* ================= 2. ECOSYSTEM: ONE LIBRARY. EVERYTHING CONNECTED. ================= */}
      <div id="platform">
        <ConnectedEcosystem />
      </div>

      {/* ================= 3. SHOWCASE: YOUR LIBRARY, AT A GLANCE ================= */}
      <div id="resources">
        <LibraryAtAGlance />
      </div>

      {/* ================= 4. AI BRAIN: YOUR LIBRARY HAS AN AI BRAIN ================= */}
      <div id="ai-engine">
        <AIBrainHologram />
      </div>

      {/* ================= 5. LIFECYCLE: A DAY INSIDE YOUR LIBRARY ================= */}
      <DayInsideLibrary />

      {/* ================= 6. BRANCH & ROLES: ONE SYSTEM EVERY BRANCH ================= */}
      <BranchAndRoles />

      {/* ================= 7. SECURITY & ANALYTICS ================= */}
      <SecurityAndAnalytics />

      {/* ================= 8. TESTIMONIALS & PRICING ================= */}
      <PricingAndTestimonials />

      {/* ================= 9. FUTURE CTA BANNER ================= */}
      <FutureCtaBanner />

      {/* ================= FOOTER ================= */}
      <footer className="relative z-10 border-t border-slate-200/80 dark:border-white/10 bg-slate-50 dark:bg-[#050811] px-4 sm:px-6 lg:px-8 py-12 sm:py-16 transition-colors duration-200">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 sm:gap-10 sm:grid-cols-2 lg:grid-cols-5">

            {/* Brand column */}
            <div className="sm:col-span-2 lg:col-span-2">
              <Link href="/" className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-cyan-400 flex items-center justify-center text-white shadow-md shadow-purple-500/20">
                  <BookOpen size={18} strokeWidth={2.5} />
                </div>
                <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
                  LIBRARI<span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:to-cyan-400 bg-clip-text text-transparent">CORE</span>
                </span>
              </Link>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm font-medium">
                The next-generation autonomous library management operating system. Empowering academic universities, public institutions, and corporate research wings.
              </p>

              {/* Social icons */}
              <div className="mt-5 flex items-center gap-2">
                <a href="https://www.facebook.com/share/1Je74orhyi/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"><Facebook size={15} /></a>
                <a href="https://www.instagram.com/dezoryn_technology?stkn=MTFhajFiMzJkN296Yw==" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"><Instagram size={15} /></a>
                <a href="https://youtube.com/@dezoryntechnology2025?si=LHbr-xj6aKVBFYKG" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"><Youtube size={15} /></a>
                <a href="https://www.linkedin.com/company/dezoryn-technologies-pvt-ltd/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="p-2 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"><Linkedin size={15} /></a>
              </div>
            </div>

            {/* Navigation Links */}
            <div>
              <h4 className="mb-3 sm:mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Platform</h4>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li><a href="#platform" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">Unified Core</a></li>
                <li><a href="#solutions" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">Shelf to Signal</a></li>
                <li><a href="#ai-engine" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">AI Knowledge Engine</a></li>
                <li><a href="/public-library" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">Public OPAC Portal</a></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-3 sm:mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Solutions</h4>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li><a href="#platform" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">University Campuses</a></li>
                <li><a href="#platform" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">Public Library Networks</a></li>
                <li><a href="#platform" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">Corporate Archives</a></li>
                <li><a href="#pricing" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors font-medium">Pricing &amp; Plans</a></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-3 sm:mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Direct Contact</h4>
              <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
                <li className="flex items-center gap-2">
                  <Phone size={14} className="text-purple-600 dark:text-cyan-400 shrink-0" />
                  <span>+1 (800) 555-LIBRA</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail size={14} className="text-purple-600 dark:text-cyan-400 shrink-0" />
                  <span className="truncate">Dezoryntechnology@gmail.com</span>
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Bar */}
          <div className="mt-10 sm:mt-14 relative pt-6 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
            <span>&copy; 2026 LIBRARICORE. All rights reserved.</span>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
              <a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Terms of Service</a>
              <a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Security Overview</a>
            </div>
          </div>

          {/* Powered by Branding Line */}
          <div className="mt-5 pt-4 border-t border-slate-200/60 dark:border-white/5 flex items-center justify-center text-center">
            <p className="text-[11px] sm:text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
              Powered by <span className="font-semibold text-slate-700 dark:text-slate-200">Dezoryn Technology™</span>
            </p>
          </div>
        </div>
      </footer>

      {/* ================= 1. INTERACTIVE AI DEMO MODAL ================= */}
      {demoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-h-[90vh] overflow-y-auto max-w-3xl rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0c1328] p-5 sm:p-8 shadow-2xl">
            <button
              onClick={() => setDemoModalOpen(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer z-10"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-cyan-500/20 text-purple-700 dark:text-cyan-400">
                <Play size={15} className="fill-purple-700 dark:fill-cyan-400" />
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">LIBRARICORE Interactive Walkthrough</h3>
            </div>

            <div className="relative aspect-video min-h-[220px] rounded-2xl bg-slate-100 dark:bg-[#060b18] border border-slate-200 dark:border-white/10 flex flex-col items-center justify-center p-4 sm:p-6 text-center overflow-hidden">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-400 flex items-center justify-center text-white mb-3 sm:mb-4 shadow-xl shadow-purple-500/30 animate-pulse">
                <Sparkles size={22} className="sm:hidden" />
                <Sparkles size={28} className="hidden sm:block" />
              </div>
              <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white mb-1.5 sm:mb-2">Live Multi-Branch Neural Simulator</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mb-4 sm:mb-6 leading-relaxed">
                Watch how LIBRARICORE synchronizes RFID gates, catalog taxonomy, real-time circulation, and predictive acquisitions across branches.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 w-full sm:w-auto">
                <Link
                  href="/signup"
                  onClick={() => setDemoModalOpen(false)}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-500/25 text-center"
                >
                  Start Free Trial
                </Link>
                <Link
                  href="/login"
                  onClick={() => setDemoModalOpen(false)}
                  className="px-5 py-2.5 rounded-full bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-white font-bold text-xs uppercase tracking-wider transition-colors border border-slate-300 dark:border-white/10 text-center"
                >
                  Enter Sandbox
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. SCAN BOOK MODAL ================= */}
      {scanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-h-[90vh] overflow-y-auto max-w-md sm:max-w-lg rounded-2xl sm:rounded-3xl border border-blue-500/30 bg-white dark:bg-[#0c1328] p-5 sm:p-8 shadow-2xl">
            <button
              onClick={() => setScanModalOpen(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer z-10"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <div className="p-2.5 rounded-xl sm:rounded-2xl bg-blue-50 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-400/40 text-blue-600 dark:text-cyan-300">
                <ScanLine size={20} className="sm:hidden" />
                <ScanLine size={22} className="hidden sm:block" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">Instant RFID &amp; Barcode Scanner</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Quick issue, return &amp; shelf validation</p>
              </div>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-[#060b18] border border-slate-200 dark:border-white/10 mb-5 sm:mb-6">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-200 dark:border-white/10">
                <span className="text-[11px] sm:text-xs font-bold text-blue-700 dark:text-cyan-300 font-mono">SCANNER LIVE: UHF 915 MHz</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9.5px] sm:text-[10px] font-bold">READY</span>
              </div>
              <div className="space-y-1.5 sm:space-y-2 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-white/5">
                  <span className="text-slate-500 dark:text-slate-400">Detected Tag:</span>
                  <span className="font-mono text-blue-600 dark:text-cyan-200 font-semibold">RFID-8842-US</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-200/60 dark:border-white/5">
                  <span className="text-slate-500 dark:text-slate-400">Item Title:</span>
                  <span className="font-bold text-slate-900 dark:text-white">The Great Gatsby</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500 dark:text-slate-400">Shelf Location:</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">Aisle 3 &bull; Shelf B4</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <Link
                href="/login"
                className="flex-1 py-3 text-center rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95"
              >
                Scan in Dashboard
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. AI INSIGHTS MODAL ================= */}
      {insightsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-h-[90vh] overflow-y-auto max-w-md sm:max-w-lg rounded-2xl sm:rounded-3xl border border-purple-500/30 bg-white dark:bg-[#0c1328] p-5 sm:p-8 shadow-2xl">
            <button
              onClick={() => setInsightsModalOpen(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer z-10"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-4 sm:mb-6">
              <div className="p-2.5 rounded-xl sm:rounded-2xl bg-purple-50 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-400/40 text-purple-600 dark:text-purple-300">
                <Brain size={20} className="sm:hidden" />
                <Brain size={22} className="hidden sm:block" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">AI Predictive Insights Engine</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Intelligent acquisition &amp; circulation analytics</p>
              </div>
            </div>

            <div className="space-y-2.5 sm:space-y-3 mb-5 sm:mb-6">
              <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-[#060b18] border border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between text-xs font-bold text-purple-700 dark:text-purple-300 mb-1">
                  <span>Circulation Surge Forecast</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">+28% this week</span>
                </div>
                <p className="text-[10.5px] sm:text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                  AI detected high demand in Computer Science &amp; Modern Literature categories.
                </p>
              </div>

              <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-[#060b18] border border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between text-xs font-bold text-blue-700 dark:text-cyan-300 mb-1">
                  <span>Automated Re-shelving Alert</span>
                  <span className="text-blue-600 dark:text-cyan-400 font-semibold">12 items</span>
                </div>
                <p className="text-[10.5px] sm:text-[11px] text-slate-600 dark:text-slate-400 font-medium leading-relaxed">
                  RFID sensors detected 12 books return queue ready for smart routing.
                </p>
              </div>
            </div>

            <Link
              href="/login"
              className="block w-full py-3 text-center rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95"
            >
              Open AI Engine
            </Link>
          </div>
        </div>
      )}

      {/* ================= 4. THE GREAT GATSBY MODAL ================= */}
      {bookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-h-[90vh] overflow-y-auto max-w-md rounded-2xl sm:rounded-3xl border border-cyan-500/30 bg-white dark:bg-[#0c1328] p-5 sm:p-8 shadow-2xl">
            <button
              onClick={() => setBookModalOpen(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer z-10"
            >
              <X size={18} />
            </button>

            <div className="flex gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div className="w-16 h-24 sm:w-20 sm:h-28 rounded-xl bg-gradient-to-b from-[#1b2a4a] to-[#0d162a] border border-amber-300/40 p-1.5 sm:p-2 flex flex-col justify-between shadow-xl shrink-0">
                <div className="text-[8px] sm:text-[9px] font-serif font-black text-amber-200 tracking-tighter text-center">THE GREAT<br />GATSBY</div>
                <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border border-amber-300/50 mx-auto flex items-center justify-center">
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-amber-400/60 rounded-full" />
                </div>
                <div className="text-[6.5px] sm:text-[7px] text-slate-400 text-center font-bold">F. Scott Fitzgerald</div>
              </div>

              <div className="flex flex-col justify-between min-w-0">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">The Great Gatsby</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">By F. Scott Fitzgerald</p>
                  <span className="inline-block mt-1.5 sm:mt-2 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30 text-[9.5px] sm:text-[10px] font-bold">
                    Available for Checkout
                  </span>
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-slate-600 dark:text-slate-300 font-mono mt-1">
                  <span>ISBN: 978-0743273565</span>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#060b18] border border-slate-200 dark:border-white/10 mb-5 sm:mb-6 text-xs space-y-1.5">
              <div className="flex justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-500 dark:text-slate-400">Location:</span>
                <span className="font-semibold text-slate-900 dark:text-white">Main &bull; Floor 2 &bull; Sec L</span>
              </div>
              <div className="flex justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-500 dark:text-slate-400">Copies:</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">4 Available / 5 Total</span>
              </div>
            </div>

            <Link
              href="/signup"
              className="block w-full py-3 text-center rounded-full bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95"
            >
              Reserve This Book
            </Link>
          </div>
        </div>
      )}

      {/* ================= 5. MEMBER JOHN DOE MODAL ================= */}
      {memberModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-h-[90vh] overflow-y-auto max-w-md rounded-2xl sm:rounded-3xl border border-blue-500/30 bg-white dark:bg-[#0c1328] p-5 sm:p-8 shadow-2xl">
            <button
              onClick={() => setMemberModalOpen(false)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer z-10"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 sm:gap-3.5 mb-4 sm:mb-6">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-50 dark:bg-blue-600/30 border border-blue-200 dark:border-blue-400/40 flex items-center justify-center text-blue-600 dark:text-cyan-300 shrink-0">
                <Users size={20} className="sm:hidden" />
                <Users size={24} className="hidden sm:block" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">John Doe</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">ID: #MEM-1049 &bull; Faculty</p>
                <span className="inline-block mt-1 px-2 py-0.2 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[8.5px] sm:text-[9px] font-bold">
                  Active &bull; Good Standing
                </span>
              </div>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-slate-50 dark:bg-[#060b18] border border-slate-200 dark:border-white/10 mb-5 sm:mb-6 space-y-1.5 sm:space-y-2 text-xs">
              <div className="flex justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-500 dark:text-slate-400">Active Borrowed:</span>
                <span className="font-bold text-slate-900 dark:text-white">2 Books</span>
              </div>
              <div className="flex justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-500 dark:text-slate-400">Overdue Fines:</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">₹0.00</span>
              </div>
              <div className="flex justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-500 dark:text-slate-400">Valid Until:</span>
                <span className="font-bold text-blue-700 dark:text-cyan-300">Dec 31, 2026</span>
              </div>
            </div>

            <Link
              href="/login"
              className="block w-full py-3 text-center rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-xs uppercase tracking-wider shadow-lg hover:opacity-95"
            >
              View Member Profile
            </Link>
          </div>
        </div>
      )}

    </div>
  );
}

