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
import GuestPortalDashboard from './guests/portal/GuestPortalDashboard';
import GuestPortalCatalog from './guests/portal/GuestPortalCatalog';
import GuestPortalAiAssistant from './guests/portal/GuestPortalAiAssistant';
import GuestPortalPopular from './guests/portal/GuestPortalPopular';
import GuestPortalEvents from './guests/portal/GuestPortalEvents';
import GuestPortalBranches from './guests/portal/GuestPortalBranches';
import GuestPortalMembership from './guests/portal/GuestPortalMembership';
import GuestPortalContact from './guests/portal/GuestPortalContact';
import GuestPortalBookModal from './guests/portal/GuestPortalBookModal';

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

        {/* 1. GUEST DASHBOARD (Extracted for strict SRP) */}
        {activeTab === 'dashboard' && (
          <GuestPortalDashboard
            libraryInfo={libraryInfo}
            dashboardData={dashboardData}
            onNavigateTab={setActiveTab}
            onOpenBookDetails={openBookDetails}
            onNavigateSignup={() => router.push('/signup')}
          />
        )}

        {/* 2. PUBLIC CATALOG MODULE (Extracted for strict SRP) */}
        {activeTab === 'catalog' && (
          <GuestPortalCatalog
            books={books}
            categories={categories}
            catalogSearch={catalogSearch}
            setCatalogSearch={setCatalogSearch}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            selectedAvailability={selectedAvailability}
            setSelectedAvailability={setSelectedAvailability}
            selectedSort={selectedSort}
            setSelectedSort={setSelectedSort}
            pagination={pagination}
            page={page}
            fetchCatalog={fetchCatalog}
            openBookDetails={openBookDetails}
          />
        )}

        {/* 3. AI ASSISTANT & NATURAL LANGUAGE SEARCH (Extracted for strict SRP) */}
        {activeTab === 'ai_assistant' && (
          <GuestPortalAiAssistant
            aiPrompt={aiPrompt}
            setAiPrompt={setAiPrompt}
            isAiLoading={isAiLoading}
            aiResponse={aiResponse}
            onAiAssistantSubmit={handleAiAssistantSubmit}
            onNavigateTab={setActiveTab}
            onNavigateUrl={(url) => router.push(url)}
            nlQuery={nlQuery}
            setNlQuery={setNlQuery}
            isNlLoading={isNlLoading}
            nlResults={nlResults}
            onNlSearch={handleNlSearch}
            openBookDetails={openBookDetails}
          />
        )}

        {/* 4. POPULAR & NEW ARRIVALS (Extracted for strict SRP) */}
        {activeTab === 'popular' && (
          <GuestPortalPopular
            dashboardData={dashboardData}
            openBookDetails={openBookDetails}
          />
        )}

        {/* 5. EVENTS & ANNOUNCEMENTS (Extracted for strict SRP) */}
        {activeTab === 'events' && (
          <GuestPortalEvents
            events={events}
            announcements={announcements}
          />
        )}

        {/* 6. BRANCH DIRECTORY (Extracted for strict SRP) */}
        {activeTab === 'branches' && (
          <GuestPortalBranches branches={branches} />
        )}

        {/* 7. MEMBERSHIP PLANS (Extracted for strict SRP) */}
        {activeTab === 'membership' && (
          <GuestPortalMembership
            plans={plans}
            onNavigateSignup={() => router.push('/signup')}
          />
        )}

        {/* 8. HELP & CONTACT INQUIRY (Extracted for strict SRP) */}
        {activeTab === 'contact' && (
          <GuestPortalContact
            faqs={faqs}
            contactSuccess={contactSuccess}
            contactError={contactError}
            contactForm={contactForm}
            setContactForm={setContactForm}
            contactSubmitting={contactSubmitting}
            onContactSubmit={handleContactSubmit}
          />
        )}
      </main>

      {/* Book Detail Modal Drawer (Extracted for strict SRP) */}
      <GuestPortalBookModal
        selectedBook={selectedBook}
        onClose={() => setSelectedBook(null)}
        onNavigateLogin={() => router.push('/login')}
      />
    </div>
  );
}
