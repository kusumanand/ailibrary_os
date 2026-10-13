'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  X,
  BookOpen,
  Bookmark,
  Edit3,
  Highlighter,
  Search,
  Sparkles,
  Maximize,
  Minimize,
  Sun,
  Moon,
  Coffee,
  Type,
  Trash2,
  Send,
  Loader2,
  Check,
  AlertTriangle,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  Video,
  Headphones,
  FileText
} from 'lucide-react';
import { digitalApi } from '../../services/digitalApi';

/**
 * DrmReaderModal Component
 * Single Responsibility: Secure multi-format DRM reader canvas (PDF, EPUB, DOCX, Audio, Video) with themes, annotations, in-book search, TOC, and AI Reading Assistant.
 */
export default function DrmReaderModal({
  readingBook,
  activeSession,
  currentPage = 1,
  zoomLevel = 100,
  contentSnippet = '',
  watermarkText = '',
  user,
  onPageChange,
  onZoomChange,
  onClose
}) {
  const [activeTab, setActiveTab] = useState(null); // 'toc' | 'search' | 'bookmarks' | 'notes' | 'ai' | null
  const [theme, setTheme] = useState('dark'); // 'dark' | 'light' | 'sepia'
  const [fontSize, setFontSize] = useState('base'); // 'sm' | 'base' | 'lg' | 'xl'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [distractionFree, setDistractionFree] = useState(false);
  const [fitMode, setFitMode] = useState('page'); // 'page' | 'width'
  const [pageInput, setPageInput] = useState(currentPage);

  // Audio / Video Player State for Audio/Video DRM Formats
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);
  const [audioProgress, setAudioProgress] = useState(15); // percent

  // In-Book Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Bookmarks State
  const [bookmarks, setBookmarks] = useState([]);
  const [bookmarkTitle, setBookmarkTitle] = useState('');
  const [isAddingBookmark, setIsAddingBookmark] = useState(false);

  // Notes State
  const [notes, setNotes] = useState([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Highlights State
  const [highlights, setHighlights] = useState([]);
  const [highlightText, setHighlightText] = useState('');
  const [highlightColor, setHighlightColor] = useState('yellow');

  // AI Assistant State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponses, setAiResponses] = useState([]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const containerRef = useRef(null);
  const totalPages = 320;
  const format = (readingBook?.fileFormat || 'pdf').toLowerCase();

  useEffect(() => {
    setPageInput(currentPage);
  }, [currentPage]);

  const loadBookmarks = useCallback(async () => {
    if (!readingBook?.id) return;
    try {
      const res = await digitalApi.getBookmarks(readingBook.id);
      if (Array.isArray(res)) setBookmarks(res);
    } catch (e) {
      console.warn('Failed loading bookmarks', e);
    }
  }, [readingBook?.id]);

  const loadNotes = useCallback(async () => {
    if (!readingBook?.id) return;
    try {
      const res = await digitalApi.getNotes(readingBook.id);
      if (Array.isArray(res)) setNotes(res);
    } catch (e) {
      console.warn('Failed loading notes', e);
    }
  }, [readingBook?.id]);

  const loadHighlights = useCallback(async () => {
    if (!readingBook?.id) return;
    try {
      const res = await digitalApi.getHighlights(readingBook.id);
      if (Array.isArray(res)) setHighlights(res);
    } catch (e) {
      console.warn('Failed loading highlights', e);
    }
  }, [readingBook?.id]);

  // Load Bookmarks & Notes on Modal Open
  useEffect(() => {
    if (!readingBook?.id) return;
    loadBookmarks();
    loadNotes();
    loadHighlights();
  }, [readingBook?.id, loadBookmarks, loadNotes, loadHighlights]);

  // Fullscreen Handler
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Prevent unauthorized print/copy shortcuts if DRM restricted
  useEffect(() => {
    const handleKeyDown = (e) => {
      const isRestricted = !readingBook?.allowPrint || !readingBook?.allowCopy;
      if (isRestricted && (e.ctrlKey || e.metaKey)) {
        if (e.key === 'p' || e.key === 's' || e.key === 'c') {
          e.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [readingBook]);

  // Search Handler
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await digitalApi.searchBook(readingBook.id, searchQuery);
      setSearchResults(res.results || []);
    } catch (err) {
      console.error('Search failed:', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Add Bookmark
  const handleAddBookmark = async () => {
    try {
      setIsAddingBookmark(true);
      const res = await digitalApi.createBookmark(readingBook.id, {
        pageNumber: currentPage,
        title: bookmarkTitle || `Page ${currentPage}`
      });
      if (res) {
        setBookmarks((prev) => [...prev, res]);
        setBookmarkTitle('');
      }
    } catch (err) {
      console.error('Failed saving bookmark:', err);
    } finally {
      setIsAddingBookmark(false);
    }
  };

  // Delete Bookmark
  const handleDeleteBookmark = async (bookmarkId) => {
    try {
      await digitalApi.deleteBookmark(readingBook.id, bookmarkId);
      setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
    } catch (err) {
      console.error('Failed deleting bookmark:', err);
    }
  };

  // Add Note
  const handleAddNote = async () => {
    if (!newNoteText.trim()) return;
    try {
      setIsSavingNote(true);
      const res = await digitalApi.createNote(readingBook.id, {
        pageNumber: currentPage,
        noteText: newNoteText
      });
      if (res) {
        setNotes((prev) => [...prev, res]);
        setNewNoteText('');
      }
    } catch (err) {
      console.error('Failed creating note:', err);
    } finally {
      setIsSavingNote(false);
    }
  };

  // Delete Note
  const handleDeleteNote = async (noteId) => {
    try {
      await digitalApi.deleteNote(readingBook.id, noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (err) {
      console.error('Failed deleting note:', err);
    }
  };

  // Add Highlight
  const handleAddHighlight = async () => {
    if (!highlightText.trim()) return;
    try {
      const res = await digitalApi.createHighlight(readingBook.id, {
        pageNumber: currentPage,
        highlightedText: highlightText,
        color: highlightColor
      });
      if (res) {
        setHighlights((prev) => [...prev, res]);
        setHighlightText('');
      }
    } catch (err) {
      console.error('Failed adding highlight:', err);
    }
  };

  // AI Assistant Action
  const handleAiAction = async (action, customPrompt = '') => {
    setIsAiLoading(true);
    try {
      const res = await digitalApi.aiAssist(activeSession.id, {
        action,
        prompt: customPrompt || aiPrompt,
        chapterNumber: currentPage
      });
      if (res && res.response) {
        setAiResponses((prev) => [
          ...prev,
          {
            type: action,
            title: action.replace('_', ' ').toUpperCase(),
            content: res.response,
            timestamp: new Date().toLocaleTimeString()
          }
        ]);
        setAiPrompt('');
      }
    } catch (err) {
      console.error('AI Assist error:', err);
      setAiResponses((prev) => [
        ...prev,
        {
          type: 'error',
          title: 'Session Revoked or Error',
          content: 'Unable to process AI request. Active session token may have expired or been revoked.',
          timestamp: new Date().toLocaleTimeString()
        }
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  if (!readingBook || !activeSession) return null;

  // Chapter table of contents items
  const tocChapters = [
    { page: 1, title: 'Introduction: Conceptual Architecture & Overview' },
    { page: 12, title: 'Chapter 1: Foundational Principles & Systems Theory' },
    { page: 34, title: 'Chapter 2: Cryptographic Tenant Isolation Patterns' },
    { page: 68, title: 'Chapter 3: Concurrent Seat Licensing & Lease Expiry' },
    { page: 110, title: 'Chapter 4: Dynamic Watermarking & Stream Delivery' },
    { page: 154, title: 'Chapter 5: AI Engine Integration & Semantic Synthesis' },
    { page: 202, title: 'Chapter 6: Telemetry, Heartbeats & Audit Logging' },
    { page: 250, title: 'Chapter 7: Enterprise Governance & Compliance' },
    { page: 298, title: 'Conclusion & Practical Operational Workflows' }
  ];

  // Theme Styles
  const themeStyles = {
    dark: {
      bg: 'bg-[#0a0f1d]',
      topbar: 'bg-slate-900 border-white/10 text-white',
      pageBg: 'bg-[#111a30] text-slate-100 border-white/10 shadow-2xl',
      sidebar: 'bg-slate-900 border-white/10 text-white'
    },
    light: {
      bg: 'bg-slate-100',
      topbar: 'bg-white border-slate-200 text-slate-900 shadow-sm',
      pageBg: 'bg-white text-slate-900 border-slate-200 shadow-xl',
      sidebar: 'bg-white border-slate-200 text-slate-900 shadow-lg'
    },
    sepia: {
      bg: 'bg-[#ede3d1]',
      topbar: 'bg-[#dfd4c0] border-[#cbbca3] text-[#4a3928]',
      pageBg: 'bg-[#f8f1e5] text-[#4a3928] border-[#dfd4c0] shadow-xl',
      sidebar: 'bg-[#f4ebd9] border-[#dfd4c0] text-[#4a3928]'
    }
  };

  const currentTheme = themeStyles[theme];

  const fontSizeClass = {
    sm: 'text-xs leading-relaxed',
    base: 'text-sm leading-relaxed',
    lg: 'text-base leading-relaxed',
    xl: 'text-lg leading-loose'
  }[fontSize];

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => !readingBook?.allowCopy && e.preventDefault()}
      className={`fixed inset-0 z-50 flex flex-col ${currentTheme.bg} select-none transition-colors duration-200`}
    >
      {/* Dynamic CSS Print Guard */}
      {!readingBook?.allowPrint && (
        <style dangerouslySetInnerHTML={{ __html: `@media print { body * { display: none !important; } body::after { content: "DRM PROTECTED DOCUMENT - PRINTING RESTRICTED BY LIBRARY SECURITY POLICY"; font-size: 24pt; font-weight: bold; color: red; display: block !important; padding: 2rem; } }` }} />
      )}

      {/* Reader Topbar */}
      {!distractionFree && (
        <div className={`p-3 border-b flex items-center justify-between ${currentTheme.topbar} transition-all`}>
          {/* Left: Book Information & Token Badge */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shrink-0 shadow-md">
              DRM
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-xs sm:text-sm truncate">{readingBook.title}</h3>
              <p className="text-[10px] opacity-70 font-mono truncate">
                {readingBook.author} • {format.toUpperCase()} • Lease Active
              </p>
            </div>
          </div>

          {/* Center: Navigation Controls (for Paginated/Text documents) */}
          {format !== 'audio' && (
            <div className="hidden md:flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-black/10 dark:bg-white/5 px-3 py-1 rounded-xl border border-black/10 dark:border-white/10 text-xs font-bold">
                <button
                  onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                  className="p-1 hover:text-purple-400 disabled:opacity-30"
                  title="Previous Page"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="px-1 text-[11px]">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage >= totalPages}
                  className="p-1 hover:text-purple-400 disabled:opacity-30"
                  title="Next Page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Jump to Page Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const p = parseInt(pageInput, 10);
                  if (p >= 1 && p <= totalPages) onPageChange(p);
                }}
                className="flex items-center gap-1 bg-black/10 dark:bg-white/5 px-2 py-1 rounded-xl border border-black/10 dark:border-white/10"
              >
                <input
                  type="number"
                  min="1"
                  max={totalPages}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  className="w-10 bg-transparent text-[11px] font-bold text-center focus:outline-none"
                />
                <button type="submit" className="text-[10px] font-bold text-purple-400 hover:text-purple-300">
                  Go
                </button>
              </form>
            </div>
          )}

          {/* Right: Appearance & Feature Actions */}
          <div className="flex items-center gap-2 text-xs font-bold">
            {/* Zoom Controls */}
            {format !== 'audio' && (
              <div className="hidden sm:flex items-center gap-1 bg-black/10 dark:bg-white/5 px-2.5 py-1 rounded-xl border border-black/10 dark:border-white/10">
                <button onClick={() => onZoomChange(Math.max(60, zoomLevel - 10))} className="px-1.5 hover:text-purple-400">-</button>
                <span className="text-[11px] font-mono">{zoomLevel}%</span>
                <button onClick={() => onZoomChange(Math.min(180, zoomLevel + 10))} className="px-1.5 hover:text-purple-400">+</button>
              </div>
            )}

            {/* Theme Toggle Button */}
            <div className="flex items-center bg-black/10 dark:bg-white/5 p-0.5 rounded-xl border border-black/10 dark:border-white/10">
              <button
                onClick={() => setTheme('light')}
                className={`p-1.5 rounded-lg ${theme === 'light' ? 'bg-purple-600 text-white' : 'opacity-70'}`}
                title="Light Mode"
              >
                <Sun size={13} />
              </button>
              <button
                onClick={() => setTheme('sepia')}
                className={`p-1.5 rounded-lg ${theme === 'sepia' ? 'bg-[#cbbca3] text-[#4a3928]' : 'opacity-70'}`}
                title="Sepia Reading Mode"
              >
                <Coffee size={13} />
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`p-1.5 rounded-lg ${theme === 'dark' ? 'bg-purple-600 text-white' : 'opacity-70'}`}
                title="Dark Mode"
              >
                <Moon size={13} />
              </button>
            </div>

            {/* Font Size Toggle */}
            <div className="hidden lg:flex items-center bg-black/10 dark:bg-white/5 p-0.5 rounded-xl border border-black/10 dark:border-white/10">
              <button onClick={() => setFontSize('sm')} className={`px-2 py-1 rounded-lg text-[10px] ${fontSize === 'sm' ? 'bg-purple-600 text-white' : 'opacity-70'}`}>A-</button>
              <button onClick={() => setFontSize('base')} className={`px-2 py-1 rounded-lg text-[10px] ${fontSize === 'base' ? 'bg-purple-600 text-white' : 'opacity-70'}`}>A</button>
              <button onClick={() => setFontSize('lg')} className={`px-2 py-1 rounded-lg text-[10px] ${fontSize === 'lg' ? 'bg-purple-600 text-white' : 'opacity-70'}`}>A+</button>
            </div>

            {/* Side Drawers Trigger Buttons */}
            <button
              onClick={() => setActiveTab(activeTab === 'toc' ? null : 'toc')}
              className={`p-2 rounded-xl border transition-all ${activeTab === 'toc' ? 'bg-purple-600 text-white border-purple-500' : 'bg-black/10 dark:bg-white/5 border-black/10 dark:border-white/10 opacity-80 hover:opacity-100'}`}
              title="Table of Contents"
            >
              <BookOpen size={14} />
            </button>

            <button
              onClick={() => setActiveTab(activeTab === 'search' ? null : 'search')}
              className={`p-2 rounded-xl border transition-all ${activeTab === 'search' ? 'bg-purple-600 text-white border-purple-500' : 'bg-black/10 dark:bg-white/5 border-black/10 dark:border-white/10 opacity-80 hover:opacity-100'}`}
              title="In-Book Search"
            >
              <Search size={14} />
            </button>

            <button
              onClick={() => setActiveTab(activeTab === 'bookmarks' ? null : 'bookmarks')}
              className={`p-2 rounded-xl border transition-all ${activeTab === 'bookmarks' ? 'bg-purple-600 text-white border-purple-500' : 'bg-black/10 dark:bg-white/5 border-black/10 dark:border-white/10 opacity-80 hover:opacity-100'}`}
              title="Bookmarks"
            >
              <Bookmark size={14} />
            </button>

            <button
              onClick={() => setActiveTab(activeTab === 'notes' ? null : 'notes')}
              className={`p-2 rounded-xl border transition-all ${activeTab === 'notes' ? 'bg-purple-600 text-white border-purple-500' : 'bg-black/10 dark:bg-white/5 border-black/10 dark:border-white/10 opacity-80 hover:opacity-100'}`}
              title="Notes & Highlights"
            >
              <Edit3 size={14} />
            </button>

            <button
              onClick={() => setActiveTab(activeTab === 'ai' ? null : 'ai')}
              className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all ${activeTab === 'ai' ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-purple-500 shadow-md' : 'bg-purple-600/20 text-purple-400 border-purple-500/30 hover:bg-purple-600/30'}`}
              title="AI Reading Assistant"
            >
              <Sparkles size={13} />
              <span className="hidden sm:inline text-[11px] font-bold">AI Assistant</span>
            </button>

            {/* Fullscreen & Close */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl bg-black/10 dark:bg-white/5 border border-black/10 dark:border-white/10 opacity-80 hover:opacity-100"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500/20 transition-all"
              title="Close Reader"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* Main Reading Workspace & Side Panels */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Protected Document Canvas Area */}
        <div className="flex-1 overflow-y-auto flex items-center justify-center p-4 sm:p-8 relative">
          {/* Dynamic Translucent Watermark Overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 opacity-15 rotate-[-25deg] select-none">
            <div className="text-center font-mono font-black text-xs sm:text-sm uppercase tracking-widest leading-loose">
              {watermarkText || `DRM PROTECTED • ${user?.email || 'Authorized Member'} • LEASE ACTIVE`}
            </div>
          </div>

          {/* RENDER CASE 1: Audio Publication */}
          {format === 'audio' ? (
            <div className={`w-full max-w-2xl rounded-3xl p-8 ${currentTheme.pageBg} space-y-6 relative z-10 text-center shadow-2xl`}>
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 mx-auto flex items-center justify-center text-white shadow-xl">
                <Headphones size={44} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-lg sm:text-xl">{readingBook.title}</h3>
                <p className="text-xs opacity-70">Author & Narrator: {readingBook.author}</p>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 uppercase tracking-wider mt-1">
                  Chapter {currentPage}: Audio Stream Leased
                </span>
              </div>

              {/* Progress Scrubber */}
              <div className="space-y-2">
                <div className="w-full bg-black/10 dark:bg-white/10 h-2 rounded-full overflow-hidden cursor-pointer">
                  <div className="bg-purple-600 h-full rounded-full transition-all" style={{ width: `${audioProgress}%` }} />
                </div>
                <div className="flex justify-between text-[11px] font-mono opacity-60">
                  <span>04:12</span>
                  <span>32:45 (Total Chapter Length)</span>
                </div>
              </div>

              {/* Audio Controls */}
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => setAudioProgress((p) => Math.max(0, p - 5))}
                  className="p-3 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                  title="Skip Back 15s"
                >
                  <RotateCcw size={18} />
                </button>
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-14 h-14 rounded-full bg-purple-600 text-white flex items-center justify-center hover:bg-purple-500 shadow-xl"
                >
                  {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
                </button>
                <button
                  onClick={() => setAudioProgress((p) => Math.min(100, p + 5))}
                  className="p-3 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                  title="Skip Forward 15s"
                >
                  <RotateCw size={18} />
                </button>
              </div>

              {/* Speed & Volume */}
              <div className="flex justify-between items-center pt-4 border-t border-current/10 text-xs font-bold opacity-80">
                <div className="flex items-center gap-2">
                  <span>Speed:</span>
                  {[0.75, 1.0, 1.25, 1.5, 2.0].map((s) => (
                    <button
                      key={s}
                      onClick={() => setPlaybackSpeed(s)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] ${playbackSpeed === s ? 'bg-purple-600 text-white' : 'hover:bg-black/5 dark:hover:bg-white/5'}`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10"
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
              </div>
            </div>
          ) : format === 'video' ? (
            /* RENDER CASE 2: Video Resource */
            <div className={`w-full max-w-4xl rounded-2xl p-6 ${currentTheme.pageBg} space-y-4 relative z-10 shadow-2xl`}>
              <div className="aspect-video bg-black rounded-xl overflow-hidden relative flex items-center justify-center">
                <Video size={48} className="text-white/20" />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                  <span className="font-mono text-xs font-black tracking-widest uppercase">{watermarkText}</span>
                </div>
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="w-16 h-16 rounded-full bg-purple-600/90 text-white flex items-center justify-center hover:scale-105 transition-all shadow-2xl z-10"
                >
                  {isPlaying ? <Pause size={28} /> : <Play size={28} className="ml-1" />}
                </button>
              </div>
              <div className="flex justify-between items-center text-xs font-bold">
                <span>{readingBook.title} — Video Resource</span>
                <span className="font-mono text-[10px] opacity-70">AES-256 ENCRYPTED VIDEO STREAM</span>
              </div>
            </div>
          ) : (
            /* RENDER CASE 3: PDF / EPUB / MOBI / DOCX Document Sheet */
            <div
              className={`w-full rounded-2xl p-6 sm:p-10 relative z-10 transition-all duration-150 ${currentTheme.pageBg} ${fitMode === 'width' ? 'max-w-5xl' : 'max-w-3xl'}`}
              style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
            >
              {/* Header of Page */}
              <div className="flex justify-between items-center border-b border-current/10 pb-3 text-xs font-bold opacity-70">
                <span>{readingBook.title} — Page {currentPage}</span>
                <span className="font-mono text-[10px] uppercase">
                  {format.toUpperCase()} • AES-256 SECURE STREAM
                </span>
              </div>

              {/* Document Content Body */}
              <div className={`space-y-4 font-serif py-6 ${fontSizeClass}`}>
                <h2 className="font-bold text-base sm:text-lg">
                  Chapter {currentPage}: Architectural Integrity & Rights Enforcement
                </h2>

                <p>
                  {contentSnippet || `Loading protected DRM stream data from secure backend vault for ${readingBook.title}...`}
                </p>

                <p className="opacity-90">
                  In modern enterprise library systems, digital rights enforcement requires cryptographic session binding, concurrent seat licensing verification, dynamic session watermarking, and server-side heartbeat validation to prevent unauthorized distribution and tampering.
                </p>

                <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 font-sans text-xs space-y-1 my-4">
                  <span className="font-bold text-purple-400 block uppercase tracking-wider text-[10px]">
                    DRM Security Parameter Guard
                  </span>
                  <p className="opacity-80 text-[11px]">
                    This digital asset is leased to <strong>{user?.email || 'Authorized User'}</strong>. Reproduction, unauthorized scraping, or circumventing session controls is logged by automated audit trails.
                  </p>
                </div>

                <p className="opacity-90">
                  Systematic review of technical literature confirms that verified multi-tenant boundaries guarantee complete user isolation. Personal bookmarks, notes, and reading progress records remain segregated in dedicated tenant containers.
                </p>
              </div>

              {/* Footer of Page */}
              <div className="border-t border-current/10 pt-3 flex justify-between items-center text-[10px] opacity-60 font-mono">
                <span>Licensed Member: {user?.email || 'Active User'}</span>
                <span>LIBRARICORE Digital DRM Engine</span>
              </div>
            </div>
          )}
        </div>

        {/* SIDE DRAWER PANELS */}
        {activeTab && (
          <div className={`w-80 sm:w-96 border-l flex flex-col z-30 ${currentTheme.sidebar} transition-all`}>
            {/* Drawer Header */}
            <div className="p-4 border-b border-current/10 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
                {activeTab === 'toc' && <BookOpen size={15} className="text-purple-400" />}
                {activeTab === 'search' && <Search size={15} className="text-purple-400" />}
                {activeTab === 'bookmarks' && <Bookmark size={15} className="text-purple-400" />}
                {activeTab === 'notes' && <Edit3 size={15} className="text-purple-400" />}
                {activeTab === 'ai' && <Sparkles size={15} className="text-purple-400" />}
                <span>
                  {activeTab === 'toc' && 'Table of Contents'}
                  {activeTab === 'search' && 'Search in Book'}
                  {activeTab === 'bookmarks' && `Bookmarks (${bookmarks.length})`}
                  {activeTab === 'notes' && `Notes & Highlights (${notes.length})`}
                  {activeTab === 'ai' && 'AI Reading Assistant'}
                </span>
              </div>
              <button
                onClick={() => setActiveTab(null)}
                className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10"
              >
                <X size={15} />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* TAB 1: Table of Contents */}
              {activeTab === 'toc' && (
                <div className="space-y-1.5">
                  {tocChapters.map((ch, idx) => {
                    const isActive = currentPage >= ch.page && (idx === tocChapters.length - 1 || currentPage < tocChapters[idx + 1].page);
                    return (
                      <button
                        key={idx}
                        onClick={() => onPageChange(ch.page)}
                        className={`w-full text-left p-3 rounded-xl text-xs transition-all flex items-start justify-between gap-2 ${isActive ? 'bg-purple-600 text-white font-bold shadow-md' : 'hover:bg-black/5 dark:hover:bg-white/5 opacity-80'}`}
                      >
                        <span className="line-clamp-2">{ch.title}</span>
                        <span className="text-[10px] opacity-70 shrink-0 font-mono">P.{ch.page}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* TAB 2: In-Book Search */}
              {activeTab === 'search' && (
                <div className="space-y-4">
                  <form onSubmit={handleSearch} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Search keywords or topics..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl text-xs bg-black/5 dark:bg-white/5 border border-current/10 focus:outline-none focus:border-purple-500"
                    />
                    <button
                      type="submit"
                      disabled={isSearching}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1 shrink-0"
                    >
                      {isSearching ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                    </button>
                  </form>

                  {searchResults.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold opacity-60">Found {searchResults.length} relevant sections:</p>
                      {searchResults.map((r) => (
                        <div
                          key={r.id}
                          onClick={() => onPageChange(r.pageNumber)}
                          className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-current/10 hover:border-purple-500 cursor-pointer space-y-1 transition-all"
                        >
                          <div className="flex justify-between items-center text-[10px] font-bold text-purple-400">
                            <span>{r.chapterTitle}</span>
                            <span className="font-mono">Page {r.pageNumber}</span>
                          </div>
                          <p className="text-xs opacity-80 italic line-clamp-2">&quot;{r.matchedSnippet}&quot;</p>
                        </div>
                      ))}
                    </div>
                  ) : searchQuery && !isSearching ? (
                    <p className="text-center text-xs opacity-50 py-6">No matching keywords found in this document.</p>
                  ) : (
                    <p className="text-center text-xs opacity-50 py-6">Enter a topic to locate matching pages and citations.</p>
                  )}
                </div>
              )}

              {/* TAB 3: Bookmarks */}
              {activeTab === 'bookmarks' && (
                <div className="space-y-4">
                  {/* Quick Add Bookmark for Current Page */}
                  <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-current/10 space-y-2">
                    <span className="text-[11px] font-bold block">Bookmark Current Page ({currentPage})</span>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Label / note (optional)"
                        value={bookmarkTitle}
                        onChange={(e) => setBookmarkTitle(e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-lg text-xs bg-black/5 dark:bg-white/5 border border-current/10 focus:outline-none"
                      />
                      <button
                        onClick={handleAddBookmark}
                        disabled={isAddingBookmark}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-purple-600 text-white shrink-0"
                      >
                        {isAddingBookmark ? <Loader2 size={13} className="animate-spin" /> : 'Add'}
                      </button>
                    </div>
                  </div>

                  {/* List of Bookmarks */}
                  {bookmarks.length === 0 ? (
                    <p className="text-center text-xs opacity-50 py-6">No bookmarks saved yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {bookmarks.map((bm) => (
                        <div
                          key={bm.id}
                          className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-current/10 flex items-center justify-between gap-2"
                        >
                          <div
                            onClick={() => onPageChange(bm.pageNumber)}
                            className="cursor-pointer flex-1"
                          >
                            <h5 className="font-bold text-xs">{bm.title || `Page ${bm.pageNumber}`}</h5>
                            <p className="text-[10px] opacity-60 font-mono">Page {bm.pageNumber}</p>
                          </div>
                          <button
                            onClick={() => handleDeleteBookmark(bm.id)}
                            className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg"
                            title="Remove Bookmark"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Notes & Highlights */}
              {activeTab === 'notes' && (
                <div className="space-y-4">
                  {/* Add Note for Current Page */}
                  <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-current/10 space-y-2">
                    <span className="text-[11px] font-bold block">Add Personal Note on Page {currentPage}</span>
                    <textarea
                      rows={3}
                      placeholder="Write your study notes or citations..."
                      value={newNoteText}
                      onChange={(e) => setNewNoteText(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-xs bg-black/5 dark:bg-white/5 border border-current/10 focus:outline-none"
                    />
                    <button
                      onClick={handleAddNote}
                      disabled={isSavingNote || !newNoteText.trim()}
                      className="w-full py-1.5 rounded-lg text-xs font-bold bg-purple-600 text-white disabled:opacity-40"
                    >
                      {isSavingNote ? <Loader2 size={13} className="animate-spin mx-auto" /> : 'Save Note'}
                    </button>
                  </div>

                  {/* Notes List */}
                  {notes.length === 0 ? (
                    <p className="text-center text-xs opacity-50 py-6">No notes saved for this book.</p>
                  ) : (
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold opacity-60">Personal Annotations:</span>
                      {notes.map((n) => (
                        <div
                          key={n.id}
                          className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-current/10 space-y-1.5"
                        >
                          <div className="flex justify-between items-center text-[10px] opacity-60">
                            <span
                              onClick={() => onPageChange(n.pageNumber)}
                              className="font-bold text-purple-400 cursor-pointer hover:underline"
                            >
                              Page {n.pageNumber}
                            </span>
                            <button
                              onClick={() => handleDeleteNote(n.id)}
                              className="text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                          <p className="text-xs">{n.noteText}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: AI Reading Assistant */}
              {activeTab === 'ai' && (
                <div className="space-y-4">
                  {/* Quick AI Assist Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleAiAction('summarize_chapter')}
                      disabled={isAiLoading}
                      className="p-2.5 rounded-xl bg-purple-600/10 border border-purple-500/20 text-purple-400 hover:bg-purple-600/20 text-[11px] font-bold text-left space-y-0.5"
                    >
                      <Sparkles size={13} />
                      <span className="block">Summarize Chapter</span>
                    </button>
                    <button
                      onClick={() => handleAiAction('explain_concept', 'System Architecture')}
                      disabled={isAiLoading}
                      className="p-2.5 rounded-xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-600/20 text-[11px] font-bold text-left space-y-0.5"
                    >
                      <Type size={13} />
                      <span className="block">Explain Concept</span>
                    </button>
                    <button
                      onClick={() => handleAiAction('generate_quiz')}
                      disabled={isAiLoading}
                      className="p-2.5 rounded-xl bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-600/20 text-[11px] font-bold text-left space-y-0.5 col-span-2"
                    >
                      <Check size={13} />
                      <span className="block">Generate Study Quiz for Current Chapter</span>
                    </button>
                  </div>

                  {/* Custom Prompt Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (aiPrompt.trim()) handleAiAction('ask_question', aiPrompt);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      placeholder="Ask AI about this publication..."
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl text-xs bg-black/5 dark:bg-white/5 border border-current/10 focus:outline-none focus:border-purple-500"
                    />
                    <button
                      type="submit"
                      disabled={isAiLoading || !aiPrompt.trim()}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white disabled:opacity-40"
                    >
                      {isAiLoading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                    </button>
                  </form>

                  {/* AI Response Feed */}
                  <div className="space-y-3 pt-2">
                    {aiResponses.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-black/5 dark:bg-white/5 border border-current/10 space-y-2 text-xs"
                      >
                        <div className="flex justify-between items-center text-[10px] font-bold text-purple-400 border-b border-current/10 pb-1.5">
                          <span>{item.title}</span>
                          <span className="opacity-60">{item.timestamp}</span>
                        </div>
                        <div className="whitespace-pre-wrap leading-relaxed opacity-90">{item.content}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Reader Bottom Navigation Bar */}
      {format !== 'audio' && (
        <div className={`p-2 sm:p-3 border-t flex items-center justify-between text-xs ${currentTheme.topbar}`}>
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="px-3 py-1.5 rounded-xl border border-current/10 flex items-center gap-1.5 font-bold disabled:opacity-30 hover:bg-black/5 dark:hover:bg-white/5"
          >
            <ChevronLeft size={15} /> Previous
          </button>

          <div className="flex items-center gap-3">
            <div className="w-24 sm:w-48 bg-black/10 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-purple-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.round((currentPage / totalPages) * 100)}%` }}
              />
            </div>
            <span className="text-[11px] font-mono opacity-80">
              {Math.round((currentPage / totalPages) * 100)}% Complete
            </span>
          </div>

          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            className="px-3 py-1.5 rounded-xl bg-purple-600 text-white flex items-center gap-1.5 font-bold disabled:opacity-30 hover:bg-purple-500 shadow-sm"
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
