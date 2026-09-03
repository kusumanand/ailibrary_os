'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import {
  ArrowRight, BookOpen, Users, ArrowLeftRight, Search, BarChart3, BellRing,
  Star, ChevronDown, ChevronLeft, ChevronRight, Menu, X, Sun, Moon,
  Facebook, Instagram, Twitter, Linkedin, Phone, Mail, Check, Sparkles, Layers, ShieldCheck
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/* Data Structures & Content derived from UI Design Photos            */
/* ------------------------------------------------------------------ */

const capabilities = [
  {
    icon: BookOpen,
    title: 'Book Management',
    text: 'Catalog, classify and update your entire collection with rich metadata, editions and copy tracking.'
  },
  {
    icon: Users,
    title: 'Member Management',
    text: 'Onboard members, manage profiles and permissions, and track borrowing history in one place.'
  },
  {
    icon: ArrowLeftRight,
    title: 'Issue & Return Tracking',
    text: 'Automated checkouts, renewals and returns, with real-time status across every branch.'
  },
  {
    icon: Search,
    title: 'Smart Book Search',
    text: 'Instant, typo-tolerant search across titles, authors, genres and call numbers.'
  },
  {
    icon: BarChart3,
    title: 'Library Analytics',
    text: 'Circulation trends, member engagement and inventory health, visualized clearly.'
  },
  {
    icon: BellRing,
    title: 'Due Date Notifications',
    text: 'Timely reminders for members and staff, before books are ever overdue.'
  },
];

const stats = [
  { icon: BookOpen, value: '12K+', label: 'Book in Catalog' },
  { icon: Users, value: '2.2K+', label: 'Active Member' },
  { icon: ArrowLeftRight, value: '50K+', label: 'Books Issued' },
  { icon: Star, value: '98%', label: 'Member Satisfaction' },
];

const testimonials = [
  {
    name: 'Dr. Elena Rostova',
    initials: 'ER',
    gradient: 'from-purple-600 to-indigo-600',
    role: 'Library Director, State University',
    rating: 5,
    text: '“AI Library OS completely modernized our 14-branch academic network. The real-time circulation tracking and autonomous dead-stock analytics cut our book turnaround time by 65%. Highly recommended for campus libraries.”'
  },
  {
    name: 'Marcus Vance',
    initials: 'MV',
    gradient: 'from-blue-600 to-cyan-600',
    role: 'Chief Information Officer, Metro Public Library',
    rating: 5,
    text: '“The barcode and RFID kiosk workflow eliminated 90% of front-desk queues during peak hours. Member self-service checkout and automated WhatsApp overdue alerts have boosted on-time returns to an unprecedented 98%.”'
  },
  {
    name: 'Sarah Jenkins, MLIS',
    initials: 'SJ',
    gradient: 'from-pink-600 to-rose-600',
    role: 'Head of Circulation & Access, Oakridge Academy',
    rating: 5,
    text: '“Guest visitor registration with QR pass generation turned our visitor security from a manual paper logbook into a 5-second digital check-in. The RBAC permissions for assistant librarians are crystal clear and rock solid.”'
  },
  {
    name: 'David K. Chen',
    initials: 'DC',
    gradient: 'from-emerald-600 to-teal-600',
    role: 'Senior Archivist & Curator, Heritage Digital Foundation',
    rating: 5,
    text: '“Managing our rare manuscript catalog alongside DRM digital assets in one unified platform is incredible. The AI semantic search categorizes thousands of research papers effortlessly.”'
  },
  {
    name: 'Priya Sharma',
    initials: 'PS',
    gradient: 'from-amber-600 to-orange-600',
    role: 'Procurement & Resource Manager, City Central Library',
    rating: 5,
    text: '“The integrated ERP vendor procurement module with fiscal budget tracking saved our team hundreds of hours during annual budget audits. Purchase orders to book-shelf delivery is now completely automated.”'
  }
];

const plans = [
  {
    name: 'Standard',
    price: '999',
    popular: false,
    desc: 'Experience the excellence of our services with a handful of small projects.',
    guarantee: 'Pause or cancel anytime. 7 days money-back guarantee',
    features: [
      'One request at a time',
      'Two weeks design sprint',
      'Unlimited requests & revisions',
      'Up to 1 meeting per week',
      'Dev ready Figma files',
      'Unlimited Stock Photos'
    ],
  },
  {
    name: 'Premium',
    price: '2,999',
    popular: true,
    desc: 'Ideal for burgeoning startups seeking continuous design assistance.',
    guarantee: 'Pause or cancel anytime. 7 days money-back guarantee',
    features: [
      'One request at a time',
      '3-5 business days delivery',
      'Unlimited requests & revisions',
      'Up to 1 meeting per week',
      'Dev ready Figma files',
      'Unlimited Stock Photos'
    ],
  },
  {
    name: 'Premium +',
    price: '3,499',
    popular: false,
    desc: 'Ideal choice for agencies that are committed to providing top-notch service to their clients.',
    guarantee: 'Pause or cancel anytime. 7 days money-back guarantee',
    features: [
      'Two request at a time',
      '3-5 business days delivery',
      'Unlimited requests & revisions',
      'Flexible weekly meetings',
      'Dev ready Figma files',
      'Unlimited Stock Photos'
    ],
  },
];

const faqs = [
  {
    q: 'What is a Library Management System?',
    a: 'A digital platform to manage books, members, issue/return records, reservations, fines, and library activities from one place.'
  },
  {
    q: 'Who can use this Library Management System?',
    a: 'Schools, colleges, corporate libraries and public/community libraries of any size can use it to run day-to-day operations seamlessly.'
  },
  {
    q: 'Can I manage books and book categories?',
    a: 'Yes! You can catalog books, create custom categories/genres, track multiple physical copies, assign call numbers, and manage metadata effortlessly.'
  },
  {
    q: 'Can members search for books?',
    a: 'Yes, members get access to a fast, typo-tolerant search interface across titles, authors, categories, ISBNs, and availability status.'
  },
  {
    q: 'Can I track book issue and return records?',
    a: 'Every checkout, renewal, and return is logged automatically with real-time status, borrower history, and branch-wide inventory updates.'
  },
  {
    q: 'Does the system support book reservations?',
    a: 'Yes — members can place a hold on currently checked-out titles and get instant automated notifications the moment a copy is returned.'
  },
  {
    q: 'Can I manage library members?',
    a: 'Onboard members, manage profile tiers and borrowing permissions, track active loans, and view full borrowing logs in one unified portal.'
  },
  {
    q: 'Does it calculate late-return fines automatically?',
    a: 'Fines accrue automatically based on your configured daily rate and grace period, with itemized fee statements and payment history.'
  },
  {
    q: 'Can I send due-date reminders?',
    a: 'Automated reminders can be scheduled via Email and SMS before due dates arrive, reducing overdue returns by over 80%.'
  },
  {
    q: 'Can I generate library reports?',
    a: 'Circulation trends, member engagement statistics, inventory health reports, and fine statements are available on-demand or scheduled.'
  },
];

/* ------------------------------------------------------------------ */
/* Reusable Sub-Components                                             */
/* ------------------------------------------------------------------ */

function SectionEyebrow({ children }) {
  return (
    <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 dark:border-indigo-400/30 bg-indigo-500/10 dark:bg-indigo-400/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300 shadow-sm">
      <Sparkles size={13} className="text-purple-500 dark:text-purple-400 animate-pulse" />
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main Page Component                                                */
/* ------------------------------------------------------------------ */

export default function LibraNexLanding() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0); // Q1 expanded by default as shown in photo 3
  const [testiIndex, setTestiIndex] = useState(0);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    // Check initial theme state on mount
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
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

  const nextTesti = () => setTestiIndex((i) => (i + 1) % testimonials.length);
  const prevTesti = () => setTestiIndex((i) => (i - 1 + testimonials.length) % testimonials.length);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-100 dark:bg-[#070b18] font-sans text-slate-900 dark:text-white selection:bg-purple-500/30 transition-colors duration-200">

      {/* Dynamic Purple/Indigo Ambient Glow (Matches Signup & Login Page) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-purple-600/15 dark:bg-purple-600/20 rounded-full blur-[140px]" />
        <div className="absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-indigo-600/15 dark:bg-indigo-600/20 rounded-full blur-[140px]" />
        <div className="absolute top-[35%] left-[50%] -translate-x-1/2 w-[700px] h-[700px] bg-amber-500/10 dark:bg-amber-500/08 rounded-full blur-[160px]" />
      </div>

      {/* ---------------- Header Navigation ---------------- */}
      <header className="sticky top-0 z-50 border-b border-slate-200 dark:border-[#26304a] bg-white/90 dark:bg-[#070b18]/85 backdrop-blur-xl transition-colors duration-200">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">

          {/* Brand Logo matching Login/Signup styling */}
          <Link href="/" className="flex items-center gap-3 group" aria-label="Libra Nex Home">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform">
              <BookOpen size={20} strokeWidth={2.5} />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight block text-slate-900 dark:text-white">
                Libra AI
              </span>
              <span className="text-[10px] text-purple-600 dark:text-purple-300 font-bold uppercase tracking-wider block -mt-1">
                AI Library OS
              </span>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="hidden items-center gap-7 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 md:flex">
            <a href="#top" className="transition-colors hover:text-purple-600 dark:hover:text-cyan-400">Home</a>
            <a href="#features" className="transition-colors hover:text-purple-600 dark:hover:text-cyan-400">Features</a>
            <a href="#about" className="transition-colors hover:text-purple-600 dark:hover:text-cyan-400">About</a>
            <a href="#contact" className="transition-colors hover:text-purple-600 dark:hover:text-cyan-400">contact</a>
            <a href="#testimonials" className="transition-colors hover:text-purple-600 dark:hover:text-cyan-400">Testimonials</a>
            <a href="#faqs" className="transition-colors hover:text-purple-600 dark:hover:text-cyan-400">FAQ&apos;s</a>
          </div>

          {/* Actions & Theme Toggle */}
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-5 md:flex">
              <Link
                href="/login"
                className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 transition-colors hover:text-purple-600 dark:hover:text-cyan-400"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-600/25 hover:shadow-purple-600/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
              >
                Get Started
              </Link>
            </div>

            {/* Round Theme Toggle Button placed AFTER Get Started (matching signup page style) */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10 backdrop-blur-md transition-all cursor-pointer flex items-center justify-center shadow-md"
            >
              {darkMode ? <Sun size={20} className="text-cyan-400" /> : <Moon size={20} className="text-indigo-600" />}
            </button>

            {/* Mobile menu trigger */}
            <button
              className="rounded-xl border border-slate-200 dark:border-[#26304a] p-2 text-slate-700 dark:text-slate-300 md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>

        {/* Mobile Dropdown Nav */}
        {menuOpen && (
          <div className="border-t border-slate-200 dark:border-[#26304a] px-6 py-5 md:hidden bg-white dark:bg-[#070b18] animate-in slide-in-from-top duration-200">
            <div className="flex flex-col gap-4 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              <a href="#top" onClick={() => setMenuOpen(false)}>Home</a>
              <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
              <a href="#books" onClick={() => setMenuOpen(false)}>Books</a>
              <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
              <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
              <a href="#testimonials" onClick={() => setMenuOpen(false)}>Testimonials</a>
              <a href="#faqs" onClick={() => setMenuOpen(false)}>FAQ&apos;s</a>
              <div className="pt-3 border-t border-slate-200 dark:border-[#26304a] flex flex-col gap-3">
                <Link href="/login" onClick={() => setMenuOpen(false)} className="text-center py-2 text-slate-800 dark:text-white font-bold">
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 py-3 text-xs font-bold text-white shadow-md"
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ---------------- Hero Section (Photo 1 Content with Project Theme) ---------------- */}
      <section id="top" className="relative z-10 mx-auto max-w-7xl px-6 pb-16 pt-4 lg:px-8 lg:pt-6">
        <div className="grid items-center gap-12 lg:grid-cols-12">

          {/* Left Column: Hero Content */}
          <div className="lg:col-span-6">
            <SectionEyebrow>DIGITAL LIBRARY PLATFORM</SectionEyebrow>

            <h1 className="mt-3 text-4xl font-black leading-[1.12] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-[56px]">
              Your Library.<br />
              <span className="bg-gradient-to-r from-purple-600 via-violet-500 to-indigo-600 dark:from-purple-400 dark:via-violet-300 dark:to-cyan-300 bg-clip-text text-transparent">
                Smarter
              </span>, Simpler,<br />
              Connected.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Manage books, members, borrowing, returns and library operations from one powerful platform — built for institutions that expect more.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-purple-600/30 hover:shadow-2xl hover:shadow-purple-600/40 hover:-translate-y-0.5 transition-all duration-200"
              >
                Explore Library
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-[#26304a] bg-white/80 dark:bg-[#111a30]/80 px-6 py-3.5 text-sm font-bold text-slate-800 dark:text-white backdrop-blur-md hover:border-purple-500/50 hover:bg-slate-200 dark:hover:bg-[#151f38] transition-colors"
              >
                View Features <ArrowRight size={16} className="text-purple-600 dark:text-purple-400" />
              </a>
            </div>

            {/* Quick Hero Stat Boxes */}
            <div className="mt-12 grid grid-cols-3 gap-3 max-w-md">
              <div className="rounded-2xl border border-slate-200 dark:border-[#26304a] bg-white/90 dark:bg-[#111a30]/90 p-3.5 text-left backdrop-blur-md shadow-sm">
                <div className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">12,540+</div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Book Available</div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#26304a] bg-white/90 dark:bg-[#111a30]/90 p-3.5 text-left backdrop-blur-md shadow-sm">
                <div className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">2,540+</div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Active Member</div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-[#26304a] bg-white/90 dark:bg-[#111a30]/90 p-3.5 text-left backdrop-blur-md shadow-sm">
                <div className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">98%</div>
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">Availability Rate</div>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual Container showing Full Dashboard (Filling Top Space) */}
          <div className="lg:col-span-6 relative flex justify-center items-center">
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-[#26304a] bg-white/5 dark:bg-white/[0.03] backdrop-blur-md shadow-2xl group w-full max-w-2xl lg:max-w-3xl mx-auto">
              {/* High-res image filling container top space */}
              <div className="relative aspect-[16/9.5] w-full overflow-hidden">
                <Image
                  src="/landing-hero.png"
                  alt="Libra Nex Library Platform Showcase"
                  fill
                  priority
                  className="object-cover object-top group-hover:scale-105 transition-transform duration-700"
                />
              </div>

              {/* Floating Top Right Live Update Badge */}
              <div className="absolute top-5 right-5 z-20 flex items-center gap-3 rounded-2xl border border-white/20 bg-[#070b18]/85 backdrop-blur-xl px-4 py-2.5 text-white shadow-2xl">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <div className="text-right">
                  <span className="text-[10px] font-semibold tracking-wider text-slate-300 block uppercase">+ Live Update</span>
                  <span className="text-xs font-bold text-cyan-400">40,000+ Book Issued</span>
                </div>
              </div>

              {/* Floating Bottom Left Satisfaction Badge */}
              <div className="absolute bottom-5 left-5 z-20 flex items-center gap-3.5 rounded-2xl border border-white/20 bg-[#070b18]/85 backdrop-blur-xl px-4 py-3 text-white shadow-2xl">
                <div className="text-2xl font-black text-cyan-400 tracking-tight">98%</div>
                <div className="text-[11px] leading-tight text-slate-300">
                  <span className="font-bold text-white block">rating</span>
                  Member Satisfaction
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ---------------- Capabilities Section (Photo 1) ---------------- */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="text-left mb-12">
          <SectionEyebrow>CAPABILITIES</SectionEyebrow>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Everything your library needs
          </h2>
          <p className="mt-3 max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-400">
            A complete operating system for the modern library — from a single catalogued title to institution-wide analytics.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {capabilities.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="group rounded-3xl border border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] p-8 shadow-sm dark:shadow-none hover:border-purple-500/40 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
            >
              <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <Icon size={22} strokeWidth={2} />
              </div>
              <h3 className="mb-2 text-lg font-extrabold text-slate-900 dark:text-white">{title}</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Stat Strip Bar (Photo 2) ---------------- */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-20 lg:px-8">
        <div className="rounded-3xl border border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] p-8 shadow-xl">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#26304a]">
            {stats.map(({ icon: Icon, value, label }, idx) => (
              <div key={label} className={`flex flex-col items-center justify-center text-center ${idx !== 0 ? 'pt-6 sm:pt-0' : ''}`}>
                <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-300">
                  <Icon size={18} />
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{value}</div>
                <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Testimonials Section (Photo 2) ---------------- */}
      <section id="testimonials" className="relative z-10 mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="text-left mb-12">
          <SectionEyebrow>TESTIMONIALS</SectionEyebrow>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            What Our Customers Say
          </h2>
          <p className="mt-3 max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Browse thousands of curated titles across every discipline, with live availability.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            testimonials[testiIndex % testimonials.length],
            testimonials[(testiIndex + 1) % testimonials.length],
            testimonials[(testiIndex + 2) % testimonials.length]
          ].map((t, idx) => (
            <div
              key={`${t.name}-${idx}`}
              className={`relative rounded-3xl border p-8 text-center transition-all duration-300 flex flex-col justify-between ${idx === 0
                ? 'border-purple-500 bg-white dark:bg-[#111a30] shadow-2xl shadow-purple-500/15 scale-[1.02]'
                : 'border-slate-200 dark:border-[#26304a] bg-white/70 dark:bg-[#111a30]/70 opacity-95 hover:opacity-100 hover:border-purple-400/50'
                }`}
            >
              <div>
                {/* Monogram Initials Badge */}
                <div className={`relative mx-auto mb-5 h-14 w-14 rounded-2xl bg-gradient-to-br ${t.gradient} flex items-center justify-center text-white font-extrabold text-base shadow-lg shadow-purple-500/20`}>
                  {t.initials}
                </div>

                <p className="mb-6 text-xs leading-relaxed text-slate-600 dark:text-slate-300 italic">
                  {t.text}
                </p>
              </div>

              <div>
                <h4 className="text-base font-extrabold text-purple-600 dark:text-cyan-400">{t.name}</h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">{t.role}</p>

                <div className="flex justify-center gap-1 text-purple-500 dark:text-purple-400">
                  {Array.from({ length: t.rating }).map((_, s) => (
                    <Star key={s} size={14} fill="currentColor" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Carousel Navigation & Dots */}
        <div className="mt-10 flex flex-col items-center gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={prevTesti}
              aria-label="Previous Testimonial"
              className="grid h-12 w-12 place-items-center rounded-full border border-slate-300 dark:border-[#26304a] bg-white dark:bg-[#111a30] text-slate-700 dark:text-white shadow-md hover:border-purple-500 hover:text-purple-500 transition-colors cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>

            <div className="flex items-center gap-2">
              {testimonials.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  onClick={() => setTestiIndex(dotIdx)}
                  aria-label={`Go to slide ${dotIdx + 1}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    testiIndex % testimonials.length === dotIdx
                      ? 'w-8 bg-purple-600'
                      : 'w-2.5 bg-slate-300 dark:bg-slate-700 hover:bg-purple-400'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={nextTesti}
              aria-label="Next Testimonial"
              className="grid h-12 w-12 place-items-center rounded-full border border-slate-300 dark:border-[#26304a] bg-white dark:bg-[#111a30] text-slate-700 dark:text-white shadow-md hover:border-purple-500 hover:text-purple-500 transition-colors cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </section>

      {/* ---------------- Subscription / Plans & Pricing (Photo 3) ---------------- */}
      <section id="pricing" className="relative z-10 mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="text-left mb-14">
          <SectionEyebrow>SUBSCRIPTION</SectionEyebrow>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Plans & Pricing
          </h2>
          <p className="mt-3 max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-400">
            No shady charges, no unexpected shocks! Stick to one flat fee, month after month. no money surprises here!
          </p>
        </div>

        <div className="grid items-stretch gap-8 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col justify-between rounded-3xl border p-8 transition-all duration-300 ${plan.popular
                ? 'border-indigo-500 bg-white dark:bg-[#111a30] shadow-2xl shadow-indigo-500/15 md:-translate-y-2'
                : 'border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30]/80'
                }`}
            >
              {plan.popular && (
                <div className="absolute top-6 right-6 rounded-full bg-indigo-600 px-3 py-1 text-[10px] font-black tracking-wider text-white uppercase shadow-md">
                  POPULAR
                </div>
              )}

              <div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white">{plan.name}</h3>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400 min-h-[40px]">
                  {plan.desc}
                </p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">${plan.price}</span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/mo</span>
                </div>

                <p className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 pb-6 border-b border-slate-200 dark:border-[#26304a]">
                  {plan.guarantee}
                </p>

                <ul className="my-6 space-y-3">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-3 text-xs text-slate-700 dark:text-slate-300 font-medium">
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center text-emerald-500 font-bold">✓</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/signup"
                className={`mt-4 block w-full rounded-xl py-3.5 text-center text-xs font-bold uppercase tracking-wider transition-all duration-200 ${plan.popular
                  ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 text-white shadow-lg shadow-purple-600/30 hover:shadow-xl'
                  : 'bg-slate-100 dark:bg-[#151f38] text-slate-900 dark:text-white border border-slate-200 dark:border-[#26304a] hover:border-purple-500'
                  }`}
              >
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- FAQs Section (Photos 3 & 4) ---------------- */}
      <section id="faqs" className="relative z-10 mx-auto max-w-7xl px-6 py-20 lg:px-8">
        <div className="text-left mb-12">
          <SectionEyebrow>FAQs</SectionEyebrow>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-400">
            These questions might not be on everyone&apos;s FAQ list, but we&apos;ve got your back in case you were curious.
          </p>
        </div>

        <div className="mx-auto max-w-4xl divide-y divide-slate-200 dark:divide-[#26304a]">
          {faqs.map((f, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="py-5">
                <button
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between text-left group cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-4 text-sm font-semibold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-cyan-400 transition-colors sm:text-base">
                    <span className="font-extrabold text-purple-600 dark:text-cyan-400 shrink-0 text-sm">
                      Q{idx + 1}
                    </span>
                    <span>{f.q}</span>
                  </div>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-purple-600 dark:text-cyan-400' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div className="mt-3 pl-9 pr-4 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 animate-in fade-in slide-in-from-top-1 duration-200">
                    <p>{f.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------------- Footer Section (Photo 4) ---------------- */}
      <footer id="contact" className="relative z-10 border-t border-slate-200 dark:border-[#26304a] bg-slate-100 dark:bg-[#070b18] px-6 py-16 lg:px-8 transition-colors duration-200">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-5">

            {/* Brand column matching signup/login styling */}
            <div className="lg:col-span-1">
              <Link href="/" className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
                  <BookOpen size={18} strokeWidth={2.5} />
                </div>
                <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                  AI Libra OS
                </span>
              </Link>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                A premium digital library platform for institutions that value elegance, order and access to knowledge.
              </p>

              {/* Social icons */}
              <div className="mt-6 flex items-center gap-2">
                <a href="#" aria-label="Facebook" className="p-2 rounded-lg text-slate-500 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-200 dark:hover:bg-[#111a30] transition-colors"><Facebook size={16} /></a>
                <a href="#" aria-label="Instagram" className="p-2 rounded-lg text-slate-500 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-200 dark:hover:bg-[#111a30] transition-colors"><Instagram size={16} /></a>
                <a href="#" aria-label="Twitter" className="p-2 rounded-lg text-slate-500 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-200 dark:hover:bg-[#111a30] transition-colors"><Twitter size={16} /></a>
                <a href="#" aria-label="LinkedIn" className="p-2 rounded-lg text-slate-500 hover:text-purple-600 dark:hover:text-cyan-400 hover:bg-slate-200 dark:hover:bg-[#111a30] transition-colors"><Linkedin size={16} /></a>
              </div>
            </div>

            {/* Link Columns */}
            <div>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Product</h4>
              <ul className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                <li><a href="#features" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Features</a></li>
                <li><a href="#books" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Book Catalog</a></li>
                <li><a href="/public-library" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Member Portal</a></li>
                <li><a href="#pricing" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Pricing</a></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Resources</h4>
              <ul className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                <li><a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Help Center</a></li>
                <li><a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">API Reference</a></li>
                <li><a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Changelog</a></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Company</h4>
              <ul className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                <li><a href="#about" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">About</a></li>
                <li><a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Careers</a></li>
                <li><a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Press</a></li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Contact</h4>
              <ul className="space-y-3 text-xs text-slate-500 dark:text-slate-400">
                <li className="flex items-center gap-2">
                  <Phone size={14} className="text-purple-600 dark:text-cyan-400" />
                  <span>+123 456 7890</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail size={14} className="text-purple-600 dark:text-cyan-400" />
                  <span>support@mm.com</span>
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Footer Bar with Highlighted Gradient Divider */}
          <div className="mt-14 relative pt-6">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-cyan-400 dark:to-indigo-500 shadow-sm shadow-purple-500/30 rounded-full" />
            <div className="flex flex-col items-center justify-between gap-4 text-xs font-medium text-slate-600 dark:text-slate-400 sm:flex-row">
              <span>© 2026 Macat Megatrons. All rights reserved.</span>
              <div className="flex flex-wrap gap-6 text-xs">
                <a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Terms of Use</a>
                <a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Legal</a>
                <a href="#" className="hover:text-purple-600 dark:hover:text-cyan-400 transition-colors">Site Map</a>
              </div>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
}
