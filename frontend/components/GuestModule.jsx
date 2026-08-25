'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen, Search, Sparkles, LogIn, UserPlus, Calendar, Megaphone,
  MapPin, HelpCircle, Mail, Clock, CheckCircle2, ChevronRight, Filter,
  BookMarked, ArrowRight, X, Send, AlertCircle, RefreshCw, Flame,
  ShieldCheck, Layers, ExternalLink, MessageSquare, Phone
} from 'lucide-react';
import { api } from '../lib/api';

export default function GuestModule({ initialSubdomain = 'demo-basic' }) {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [libraryInfo, setLibraryInfo] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Catalog State
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedAvailability, setSelectedAvailability] = useState('All');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedSort, setSelectedSort] = useState('title');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, totalPages: 1, totalRecords: 0 });
  const [selectedBook, setSelectedBook] = useState(null);

  // AI State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const [nlQuery, setNlQuery] = useState('');
  const [nlResults, setNlResults] = useState(null);
  const [isNlLoading, setIsNlLoading] = useState(false);

  // Events & Announcements
  const [events, setEvents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  // Branches & Membership Plans
  const [branches, setBranches] = useState([]);
  const [plans, setPlans] = useState([]);
  const [faqs, setFaqs] = useState([]);

  // Contact Form
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactError, setContactError] = useState('');

  // Initial Load
  useEffect(() => {
    (async () => {
      setIsLoading(true);
      try {
        const [infoRes, dashRes, catRes, evRes, annRes, branchRes, planRes, faqRes] = await Promise.all([
          api.get(`/public/info?subdomain=${initialSubdomain}`).catch(() => null),
          api.get(`/public/dashboard?subdomain=${initialSubdomain}`).catch(() => null),
          api.get(`/public/categories?subdomain=${initialSubdomain}`).catch(() => []),
          api.get(`/public/events?subdomain=${initialSubdomain}`).catch(() => []),
          api.get(`/public/announcements?subdomain=${initialSubdomain}`).catch(() => []),
          api.get(`/public/branches?subdomain=${initialSubdomain}`).catch(() => []),
          api.get(`/public/membership-plans?subdomain=${initialSubdomain}`).catch(() => []),
          api.get(`/public/faqs?subdomain=${initialSubdomain}`).catch(() => [])
        ]);

        if (infoRes) setLibraryInfo(infoRes);
        if (dashRes) setDashboardData(dashRes);
        setCategories(catRes || []);
        setEvents(evRes || []);
        setAnnouncements(annRes || []);
        setBranches(branchRes || []);
        setPlans(planRes || []);
        setFaqs(faqRes || []);
      } catch (err) {
        setError('Failed to load library resources. Please refresh or try again.');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [initialSubdomain]);

  // Fetch Catalog Books
  const fetchCatalog = async (p = 1) => {
    try {
      let queryStr = `/public/books?subdomain=${initialSubdomain}&page=${p}&limit=12&sortBy=${selectedSort}`;
      if (catalogSearch) queryStr += `&q=${encodeURIComponent(catalogSearch)}`;
      if (selectedCategory && selectedCategory !== 'All') queryStr += `&category=${encodeURIComponent(selectedCategory)}`;
      if (selectedAvailability !== 'All') queryStr += `&availability=${selectedAvailability}`;
      if (selectedYear) queryStr += `&year=${selectedYear}`;

      const res = await api.get(queryStr);
      setBooks(res.data || []);
      setPagination(res.pagination || { page: 1, limit: 12, totalPages: 1, totalRecords: 0 });
      setPage(p);
    } catch (err) {
      console.error('Catalog fetch error:', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'catalog') {
      fetchCatalog(1);
    }
  }, [activeTab, catalogSearch, selectedCategory, selectedAvailability, selectedYear, selectedSort]);

  // Handle Book Selection (Detail View)
  const openBookDetails = async (bookId) => {
    try {
      const details = await api.get(`/public/books/${bookId}?subdomain=${initialSubdomain}`);
      setSelectedBook(details);
    } catch (err) {
      console.error('Error fetching book detail:', err);
    }
  };

  // Submit AI Assistant
  const handleAiAssistantSubmit = async (e) => {
    e?.preventDefault();
    if (!aiPrompt.trim()) return;
    setIsAiLoading(true);
    try {
      const res = await api.post(`/public/ai-assistant?subdomain=${initialSubdomain}`, { prompt: aiPrompt });
      setAiResponse(res);
    } catch (err) {
      setAiResponse({ answer: 'Sorry, the AI Assistant is temporarily unavailable. Please try again later.' });
    } finally {
      setIsAiLoading(false);
    }
  };

  // Submit AI Natural Language Search
  const handleNlSearch = async (e) => {
    e?.preventDefault();
    if (!nlQuery.trim()) return;
    setIsNlLoading(true);
    try {
      const res = await api.post(`/public/ai-search?subdomain=${initialSubdomain}`, { query: nlQuery });
      setNlResults(res);
    } catch (err) {
      console.error('AI search error:', err);
    } finally {
      setIsNlLoading(false);
    }
  };

  // Submit Contact Form
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactSubmitting(true);
    setContactSuccess('');
    setContactError('');
    try {
      const res = await api.post(`/public/contact?subdomain=${initialSubdomain}`, contactForm);
      setContactSuccess(res.message || 'Inquiry submitted successfully!');
      setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setContactError(err.message || 'Failed to submit inquiry.');
    } finally {
      setContactSubmitting(false);
    }
  };

  const navTabs = [
    { id: 'dashboard', label: 'Guest Dashboard', icon: BookOpen },
    { id: 'catalog', label: 'Public Catalog', icon: Search },
    { id: 'ai_assistant', label: 'AI Assistant', icon: Sparkles },
    { id: 'popular', label: 'Popular & New', icon: Flame },
    { id: 'events', label: 'Events & Notices', icon: Calendar },
    { id: 'branches', label: 'Branches', icon: MapPin },
    { id: 'membership', label: 'Membership Plans', icon: ShieldCheck },
    { id: 'contact', label: 'Help & Contact', icon: HelpCircle },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 animate-pulse mb-4">
          <Layers size={24} />
        </div>
        <div className="text-sm font-bold tracking-wide">Loading Library Portal...</div>
        <p className="text-xs text-slate-400 mt-1">Connecting to multi-tenant library catalog</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-slate-900 dark:text-white transition-colors duration-200 font-sans pb-16">

      {/* Top Navbar */}
      <header className="sticky top-0 z-40 h-18 border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#070c17]/90 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-8.5 h-8.5 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 shrink-0 transition-transform duration-200 hover:scale-105">
            <Layers size={18} />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight leading-none text-slate-900 dark:text-white">
              {libraryInfo?.libraryName || 'AI Library OS'}
            </div>
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
              <span>Public Discovery Catalog</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="font-mono uppercase text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                {libraryInfo?.tier || 'Basic'} Tier
              </span>
            </div>
          </div>
        </div>

        {/* Action CTAs */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => router.push('/login')}
            className="btn btn-secondary text-xs py-2 px-3.5 rounded-xl flex items-center gap-1.5 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <LogIn size={15} /> Sign In
          </button>
          <button
            onClick={() => router.push('/signup')}
            className="btn btn-primary text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 font-bold shadow-md shadow-indigo-600/30"
          >
            <UserPlus size={15} /> Become a Member
          </button>
        </div>
      </header>

      {/* Navigation Sub-Header */}
      <nav className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0b1120] px-4 sm:px-8 overflow-x-auto scrollbar-none sticky top-18 z-30">
        <div className="flex items-center gap-1 max-w-7xl mx-auto py-2">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/5'
                }`}
              >
                <Icon size={15} /> {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">

        {/* 1. GUEST DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-300">

            {/* Welcome Banner */}
            <div className="glass-card p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-indigo-900/50 via-slate-900/60 to-cyan-950/40 border border-indigo-500/30 relative overflow-hidden shadow-2xl">
              <div className="max-w-2xl relative z-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold mb-4 border border-indigo-400/20">
                  <Sparkles size={14} className="text-indigo-400" /> Welcome to {libraryInfo?.libraryName || 'Library Portal'}
                </div>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3 leading-tight">
                  Discover Knowledge. <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">AI Powered Catalog.</span>
                </h1>
                <p className="text-slate-300 text-sm leading-relaxed mb-6">
                  Explore thousands of public books, research papers, digital e-books, and community workshops. Use our natural language AI Assistant to discover recommendations.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => setActiveTab('catalog')}
                    className="btn btn-primary px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
                  >
                    Browse Catalog <ArrowRight size={15} />
                  </button>
                  <button
                    onClick={() => setActiveTab('ai_assistant')}
                    className="btn btn-secondary px-5 py-2.5 rounded-xl text-xs font-bold border-white/10 text-white hover:bg-white/10 flex items-center gap-2"
                  >
                    <Sparkles size={15} className="text-indigo-400" /> Ask AI Assistant
                  </button>
                </div>
              </div>
            </div>

            {/* Telemetry Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <BookOpen size={22} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.totalBooks || 0}</div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Public Books</div>
                </div>
              </div>

              <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.availableBooks || 0}</div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Available Copies</div>
                </div>
              </div>

              <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold">
                  <Calendar size={22} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.totalEvents || 0}</div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Public Events</div>
                </div>
              </div>

              <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                  <MapPin size={22} />
                </div>
                <div>
                  <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.totalBranches || 1}</div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Branch Locations</div>
                </div>
              </div>
            </div>

            {/* Two Column Section: New Arrivals & Opening Hours */}
            <div className="grid lg:grid-cols-3 gap-6">

              {/* New Arrivals Preview (2 cols) */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <Flame className="text-amber-500" size={18} /> New Catalog Arrivals
                  </h2>
                  <button
                    onClick={() => setActiveTab('catalog')}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    View All <ChevronRight size={14} />
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {(dashboardData?.newArrivals || []).slice(0, 4).map((book) => (
                    <div
                      key={book.id}
                      onClick={() => openBookDetails(book.id)}
                      className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-indigo-500/40 transition-all cursor-pointer group flex gap-4 items-start"
                    >
                      <div className="w-14 h-18 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-xl flex shrink-0 items-center justify-center text-indigo-500 group-hover:scale-105 transition-transform">
                        <BookOpen size={24} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-500 transition-colors">
                          {book.title}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">by {book.author}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-[10px] font-semibold bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md text-slate-600 dark:text-slate-400">
                            {book.category || 'General'}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">{book.publishYear}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Library Information & Hours Card */}
              <div className="glass-card p-6 rounded-3xl border border-slate-200 dark:border-white/10 space-y-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center font-bold">
                    <Clock size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold">Operating Hours</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Visitor Timings</p>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-white/5">
                    <span className="text-slate-500 dark:text-slate-400">Monday - Saturday</span>
                    <span className="font-bold">{libraryInfo?.openingHours?.weekdays}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-100 dark:border-white/5">
                    <span className="text-slate-500 dark:text-slate-400">Sunday</span>
                    <span className="font-bold">{libraryInfo?.openingHours?.sunday}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500 dark:text-slate-400">Holidays</span>
                    <span className="font-semibold text-rose-500">{libraryInfo?.openingHours?.holidays}</span>
                  </div>
                </div>

                <hr className="border-slate-200 dark:border-white/10" />

                <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl text-xs space-y-2">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
                    <UserPlus size={15} /> Join {libraryInfo?.libraryName}
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                    Create your member account to hold physical books, access DRM digital publications, and track borrowings.
                  </p>
                  <button
                    onClick={() => router.push('/signup')}
                    className="w-full btn btn-primary py-2 rounded-xl text-xs font-bold mt-2"
                  >
                    Register Member Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. PUBLIC CATALOG MODULE */}
        {activeTab === 'catalog' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">Public Book Catalog</h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Search, filter, and inspect physical copy availability across all branches.
                </p>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-80">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    className="input-field pl-10 py-2 rounded-xl text-xs"
                    placeholder="Search title, author, ISBN..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Filter size={14} /> Filters:
              </span>

              {/* Category Filter */}
              <select
                className="input-field py-1.5 px-3 rounded-xl text-xs w-auto"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="All">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.category} value={cat.category}>
                    {cat.category} ({cat.count})
                  </option>
                ))}
              </select>

              {/* Availability Filter */}
              <select
                className="input-field py-1.5 px-3 rounded-xl text-xs w-auto"
                value={selectedAvailability}
                onChange={(e) => setSelectedAvailability(e.target.value)}
              >
                <option value="All">All Availability</option>
                <option value="available">Available Now</option>
                <option value="unavailable">Issued / Out</option>
              </select>

              {/* Sort By */}
              <select
                className="input-field py-1.5 px-3 rounded-xl text-xs w-auto ml-auto"
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
              >
                <option value="title">Sort by Title</option>
                <option value="author">Sort by Author</option>
                <option value="year">Sort by Year</option>
                <option value="created">Sort by Date Added</option>
              </select>
            </div>

            {/* Book Cards Grid */}
            {books.length === 0 ? (
              <div className="glass-card p-12 rounded-3xl text-center border border-slate-200 dark:border-white/10 space-y-3">
                <BookMarked size={40} className="mx-auto text-slate-400" />
                <h3 className="text-base font-bold">No public books found</h3>
                <p className="text-xs text-slate-500">Try clearing or adjusting your search filters.</p>
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {books.map((book) => (
                  <div
                    key={book.id}
                    onClick={() => openBookDetails(book.id)}
                    className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                  >
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                          <BookOpen size={20} />
                        </div>
                        <span className="font-mono text-[10px] text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10">
                          {book.isbn}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold leading-snug group-hover:text-indigo-500 transition-colors line-clamp-2">
                        {book.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">by {book.author}</p>

                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-white/5 font-semibold text-slate-600 dark:text-slate-400">
                          {book.category || 'General'}
                        </span>
                        {book.publishYear && (
                          <span className="bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-white/5 text-slate-500">
                            {book.publishYear}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
                      <span className={`badge ${parseInt(book.availableCopies || 0, 10) > 0 ? 'badge-basic' : 'badge-warning'}`}>
                        <CheckCircle2 size={12} /> {book.availableCopies || 0} Available
                      </span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
                        Details <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 pt-4">
                <button
                  disabled={page <= 1}
                  onClick={() => fetchCatalog(page - 1)}
                  className="btn btn-secondary text-xs px-3 py-1.5 rounded-xl disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs font-semibold px-3 text-slate-500">
                  Page {page} of {pagination.totalPages}
                </span>
                <button
                  disabled={page >= pagination.totalPages}
                  onClick={() => fetchCatalog(page + 1)}
                  className="btn btn-secondary text-xs px-3 py-1.5 rounded-xl disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}

        {/* 3. AI ASSISTANT & NATURAL LANGUAGE SEARCH */}
        {activeTab === 'ai_assistant' && (
          <div className="space-y-8 animate-in fade-in duration-300">

            {/* Section Header */}
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <Sparkles className="text-indigo-500" size={24} /> AI Library Assistant & Natural Discovery
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Ask questions about library hours, events, member plans, or search using conversational natural language.
              </p>
            </div>

            {/* Q&A Assistant Card */}
            <div className="glass-card p-6 sm:p-8 rounded-3xl border border-indigo-500/20 space-y-6">
              <h3 className="text-base font-bold flex items-center gap-2">
                <MessageSquare size={18} className="text-indigo-400" /> Ask AI Guest Assistant
              </h3>

              <form onSubmit={handleAiAssistantSubmit} className="flex gap-2">
                <input
                  type="text"
                  className="input-field rounded-xl text-xs py-3 px-4 flex-1"
                  placeholder='Try asking: "What are the library opening hours?", "How to become a member?", or "Show beginner Python books"'
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={isAiLoading}
                  className="btn btn-primary px-5 py-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0"
                >
                  {isAiLoading ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />} Ask AI
                </button>
              </form>

              {aiResponse && (
                <div className="p-5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 space-y-3">
                  <div className="text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    {aiResponse.answer}
                  </div>
                  {aiResponse.suggestedActions?.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-indigo-500/10">
                      {aiResponse.suggestedActions.map((act, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            if (act.tab) setActiveTab(act.tab);
                            if (act.url) router.push(act.url);
                          }}
                          className="btn btn-secondary text-[11px] py-1 px-3 rounded-lg font-semibold flex items-center gap-1"
                        >
                          {act.label} <ChevronRight size={12} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Natural Language Catalog Search Card */}
            <div className="glass-card p-6 sm:p-8 rounded-3xl border border-cyan-500/20 space-y-6">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Search size={18} className="text-cyan-400" /> Natural Language Catalog Query
              </h3>

              <form onSubmit={handleNlSearch} className="flex gap-2">
                <input
                  type="text"
                  className="input-field rounded-xl text-xs py-3 px-4 flex-1"
                  placeholder='e.g. "Find beginner-friendly AI books published after 2022"'
                  value={nlQuery}
                  onChange={(e) => setNlQuery(e.target.value)}
                />
                <button
                  type="submit"
                  disabled={isNlLoading}
                  className="btn btn-secondary px-5 py-3 rounded-xl text-xs font-bold border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 flex items-center gap-1.5 shrink-0"
                >
                  {isNlLoading ? <RefreshCw size={15} className="animate-spin" /> : <Sparkles size={15} />} Natural Search
                </button>
              </form>

              {nlResults && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-200 leading-relaxed">
                    <span className="font-bold">AI Search Rationale: </span> {nlResults.explanation}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {nlResults.results?.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => openBookDetails(b.id)}
                        className="glass-card p-4 rounded-xl border border-slate-200 dark:border-white/10 hover:border-cyan-500/40 cursor-pointer space-y-2"
                      >
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{b.title}</h4>
                        <p className="text-[11px] text-slate-400">by {b.author}</p>
                        <span className="text-[10px] badge badge-basic">{b.category}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. POPULAR & NEW ARRIVALS */}
        {activeTab === 'popular' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <Flame className="text-amber-500" size={24} /> Popular & Trending Resources
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Explore the most read, highly borrowed, and newly cataloged books in our library network.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {(dashboardData?.newArrivals || []).map((book) => (
                <div
                  key={book.id}
                  onClick={() => openBookDetails(book.id)}
                  className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div>
                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold mb-4 group-hover:scale-105 transition-transform">
                      <BookOpen size={22} />
                    </div>
                    <h3 className="text-sm font-bold group-hover:text-indigo-500 transition-colors leading-snug">{book.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">by {book.author}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-3 line-clamp-3 leading-relaxed">
                      {book.description || 'No public description available.'}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
                    <span className="badge badge-basic">{book.category || 'General'}</span>
                    <span className="font-bold text-indigo-500 hover:underline">View Book</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. EVENTS & ANNOUNCEMENTS */}
        {activeTab === 'events' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <Calendar className="text-cyan-500" size={24} /> Events, Workshops & Announcements
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Stay updated with community seminars, reading clubs, and official library schedule notices.
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">

              {/* Events Column */}
              <div className="space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2 text-indigo-400">
                  <Calendar size={18} /> Upcoming Workshops & Programs
                </h2>
                {events.length === 0 ? (
                  <p className="text-xs text-slate-500 glass-card p-6 rounded-2xl">No upcoming public events scheduled.</p>
                ) : (
                  events.map((ev) => (
                    <div key={ev.id} className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-white/10 space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 px-2.5 py-1 rounded-md">
                          {ev.category}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1">
                          <Clock size={12} /> {ev.eventTime}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ev.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ev.description}</p>
                      <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex flex-wrap items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center gap-1"><MapPin size={13} /> {ev.location}</span>
                        <span className="font-semibold text-slate-400">Organized by {ev.organizer}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Announcements Column */}
              <div className="space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2 text-amber-400">
                  <Megaphone size={18} /> Public Notice Board
                </h2>
                {announcements.length === 0 ? (
                  <p className="text-xs text-slate-500 glass-card p-6 rounded-2xl">No active announcements.</p>
                ) : (
                  announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className={`glass-card p-6 rounded-2xl border ${
                        ann.isImportant ? 'border-amber-500/30 bg-amber-500/5' : 'border-slate-200 dark:border-white/10'
                      } space-y-2`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 px-2.5 py-0.5 rounded-md">
                          {ann.category}
                        </span>
                        {ann.isImportant && (
                          <span className="text-[10px] font-bold text-amber-500 flex items-center gap-1">
                            <AlertCircle size={12} /> Important Notice
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold">{ann.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ann.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* 6. BRANCH DIRECTORY */}
        {activeTab === 'branches' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <MapPin className="text-indigo-500" size={24} /> Library Branch Directory
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Find branch locations, contact numbers, and physical access rules across our library system.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {branches.map((br) => (
                <div key={br.id} className="glass-card p-6 rounded-3xl border border-slate-200 dark:border-white/10 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
                    <MapPin size={22} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold">{br.name}</h3>
                    <span className="text-[10px] font-mono font-semibold bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded text-slate-400">
                      Code: {br.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2">
                    <MapPin size={14} className="shrink-0 mt-0.5 text-indigo-400" /> {br.address || 'Central City Campus'}
                  </p>
                  {br.contactPhone && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 font-mono">
                      <Phone size={14} className="shrink-0 text-indigo-400" /> {br.contactPhone}
                    </p>
                  )}
                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 text-[11px] text-slate-500 flex justify-between">
                    <span>Facilities: Reading Room, WiFi</span>
                    <span className="text-emerald-400 font-semibold">Active</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. MEMBERSHIP PLANS */}
        {activeTab === 'membership' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h1 className="text-3xl font-extrabold tracking-tight">Choose Your Membership Plan</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unlock higher borrowing limits, digital DRM reader access, and AI research recommendations.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
              {plans.map((p, idx) => (
                <div
                  key={p.id}
                  className={`glass-card p-8 rounded-3xl border flex flex-col justify-between relative ${
                    idx === 1
                      ? 'border-indigo-500/50 bg-gradient-to-b from-indigo-950/40 to-slate-900/60 shadow-xl scale-105'
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  {idx === 1 && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-bold uppercase tracking-wider bg-indigo-600 text-white px-3 py-0.5 rounded-full shadow-md">
                      Most Popular
                    </span>
                  )}
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{p.name}</h3>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">${p.monthlyFee}</span>
                      <span className="text-xs text-slate-500">/ month</span>
                    </div>

                    <ul className="mt-6 space-y-3 text-xs text-slate-600 dark:text-slate-300">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                        <span>Up to <strong>{p.maxBooksAllowed}</strong> concurrent physical books</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                        <span>Borrow period: <strong>{p.maxBorrowDays} days</strong></span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                        <span>Overdue fine rate: <strong>${p.finePerDay}/day</strong></span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                        <span>DRM Digital Library Access</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    onClick={() => router.push('/signup')}
                    className={`mt-8 w-full btn ${idx === 1 ? 'btn-primary' : 'btn-secondary'} py-2.5 rounded-xl text-xs font-bold`}
                  >
                    Select Plan & Register
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. HELP & CONTACT INQUIRY */}
        {activeTab === 'contact' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
                <HelpCircle className="text-indigo-500" size={24} /> Help Center & Contact Library
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Find quick answers to common questions or submit a direct inquiry to our library administration.
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">

              {/* FAQ Accordion Column */}
              <div className="space-y-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
                {faqs.map((f) => (
                  <div key={f.id} className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      <span>{f.category}</span>
                    </div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">{f.question}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.answer}</p>
                  </div>
                ))}
              </div>

              {/* Contact Form Column */}
              <div className="glass-card p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-white/10 space-y-5">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail size={18} className="text-indigo-500" /> Send an Inquiry
                </h2>

                {contactSuccess && (
                  <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
                    {contactSuccess}
                  </div>
                )}

                {contactError && (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold">
                    {contactError}
                  </div>
                )}

                <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      className="input-field py-2 rounded-xl"
                      placeholder="e.g. Jane Doe"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        className="input-field py-2 rounded-xl"
                        placeholder="jane@example.com"
                        value={contactForm.email}
                        onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        className="input-field py-2 rounded-xl"
                        placeholder="+1 (555) 000-0000"
                        value={contactForm.phone}
                        onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Subject *</label>
                    <input
                      type="text"
                      required
                      className="input-field py-2 rounded-xl"
                      placeholder="e.g. Membership Inquiry / Book Request"
                      value={contactForm.subject}
                      onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">Message *</label>
                    <textarea
                      required
                      rows={4}
                      className="input-field py-2 rounded-xl"
                      placeholder="How can our library team assist you?"
                      value={contactForm.message}
                      onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="w-full btn btn-primary py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                  >
                    {contactSubmitting ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />} Submit Inquiry
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Book Detail Modal Drawer */}
      {selectedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-card max-w-xl w-full rounded-3xl border border-slate-200 dark:border-white/10 p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedBook(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-xl bg-slate-100 dark:bg-white/5"
            >
              <X size={18} />
            </button>

            <div className="flex gap-4 items-start">
              <div className="w-16 h-20 bg-indigo-500/10 text-indigo-500 rounded-2xl flex items-center justify-center shrink-0">
                <BookOpen size={30} />
              </div>
              <div>
                <h2 className="text-lg font-extrabold leading-snug">{selectedBook.title}</h2>
                <p className="text-xs text-slate-400 font-semibold mt-1">by {selectedBook.author}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                  <span className="badge badge-basic">{selectedBook.category || 'General'}</span>
                  <span className="font-mono text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded">
                    ISBN: {selectedBook.isbn}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="font-bold text-slate-500">Description</h4>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedBook.description || 'No extended description available for this public title.'}
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <h4 className="font-bold text-slate-500">Branch Copies Availability</h4>
              {selectedBook.branchCopies?.length === 0 ? (
                <p className="text-slate-400">No physical copies currently registered.</p>
              ) : (
                <div className="space-y-1.5">
                  {selectedBook.branchCopies?.map((cp, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 text-xs">
                      <span>{cp.branchName}</span>
                      <span className={`badge ${cp.status === 'available' ? 'badge-basic' : 'badge-warning'}`}>
                        {cp.status} ({cp.count})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
              <span className="text-xs text-slate-400">Log in to place a hold or reserve</span>
              <button
                onClick={() => router.push('/login')}
                className="btn btn-primary px-4 py-2 rounded-xl text-xs font-bold"
              >
                Sign In to Reserve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
