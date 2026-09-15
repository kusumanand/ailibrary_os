'use client';
import React, { useState, useEffect } from 'react';
import {
  FileText,
  Copy,
  Check,
  Download,
  BookOpen,
  Search,
  Sparkles,
  Quote,
  Library,
  ExternalLink,
  Layers,
  CheckCircle2,
  Bookmark
} from 'lucide-react';
import { api } from '../lib/api';

export default function ResearchWorkspace() {
  const [books, setBooks] = useState([]);
  const [selectedBookId, setSelectedBookId] = useState('');
  const [doiInput, setDoiInput] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customAuthor, setCustomAuthor] = useState('');
  const [customPublisher, setCustomPublisher] = useState('');
  const [customYear, setCustomYear] = useState('2026');
  const [citations, setCitations] = useState(null);
  const [savedBibliography, setSavedBibliography] = useState([]);
  const [copiedFormat, setCopiedFormat] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('generator'); // 'generator' | 'bibliography' | 'explorer'

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get('/books');
        setBooks(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load books for research workspace:', err);
      }
    })();
  }, []);

  const handleGenerateCitation = async () => {
    setIsLoading(true);
    try {
      const payload = {};
      if (selectedBookId) {
        payload.bookId = selectedBookId;
      }
      if (customTitle || customAuthor || doiInput) {
        payload.customData = {
          title: customTitle,
          author: customAuthor,
          publisher: customPublisher,
          publishYear: customYear,
          doi: doiInput
        };
      }
      const data = await api.post('/ai-engine/citation/generate', payload);
      setCitations(data.citations);
    } catch (err) {
      console.error('Generate citation error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (formatKey, text) => {
    navigator.clipboard.writeText(text);
    setCopiedFormat(formatKey);
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  const handleSaveToBibliography = (formatKey, text) => {
    const newItem = {
      id: Date.now(),
      format: formatKey,
      citation: text,
      savedAt: new Date().toLocaleDateString()
    };
    setSavedBibliography((prev) => [newItem, ...prev]);
  };

  const handleExportBibliography = () => {
    const bibText = savedBibliography.map((b) => `[${b.format}]\n${b.citation}`).join('\n\n');
    const blob = new Blob([bibText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `libra_ai_bibliography_${Date.now()}.txt`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-[#26304a] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20">
              <Quote size={20} />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Research & Citation Workspace
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated citation generator (APA 7th, MLA 9th, Chicago, Harvard, BibTeX), DOI lookup & bibliography exporter
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#111a30] border border-slate-200 dark:border-[#26304a]">
          <button
            onClick={() => setActiveTab('generator')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'generator'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Citation Generator
          </button>
          <button
            onClick={() => setActiveTab('bibliography')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
              activeTab === 'bibliography'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Saved Bibliography
            {savedBibliography.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-cyan-400 text-slate-950 font-black text-[9px] flex items-center justify-center">
                {savedBibliography.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'generator' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Input Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30]">
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <BookOpen size={16} className="text-purple-600 dark:text-purple-400" /> Select from Library Catalog
              </h2>
              <select
                className="input-field text-xs rounded-xl py-2.5 mb-4"
                value={selectedBookId}
                onChange={(e) => {
                  setSelectedBookId(e.target.value);
                  const selected = books.find((b) => b.id === e.target.value);
                  if (selected) {
                    setCustomTitle(selected.title || '');
                    setCustomAuthor(selected.author || '');
                    setCustomPublisher(selected.publisher || '');
                    setCustomYear(selected.publishYear || '2026');
                    setDoiInput(selected.doi || '');
                  }
                }}
              >
                <option value="">-- Choose catalog book or research paper --</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.author})
                  </option>
                ))}
              </select>

              <div className="relative my-4 flex items-center justify-center">
                <div className="border-t border-slate-200 dark:border-white/10 w-full" />
                <span className="bg-white dark:bg-[#111a30] px-3 text-[10px] uppercase font-bold text-slate-400 absolute">
                  OR ENTER DETAILS / DOI
                </span>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Digital Object Identifier (DOI)
                  </label>
                  <input
                    type="text"
                    className="input-field text-xs rounded-xl py-2 font-mono"
                    placeholder="e.g. 10.1038/s41586-020-2649-2"
                    value={doiInput}
                    onChange={(e) => setDoiInput(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Title</label>
                  <input
                    type="text"
                    className="input-field text-xs rounded-xl py-2"
                    placeholder="Article or book title..."
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Author(s)</label>
                    <input
                      type="text"
                      className="input-field text-xs rounded-xl py-2"
                      placeholder="e.g. Smith, J."
                      value={customAuthor}
                      onChange={(e) => setCustomAuthor(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Publish Year</label>
                    <input
                      type="text"
                      className="input-field text-xs rounded-xl py-2 font-mono"
                      placeholder="2026"
                      value={customYear}
                      onChange={(e) => setCustomYear(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Publisher / Journal</label>
                  <input
                    type="text"
                    className="input-field text-xs rounded-xl py-2"
                    placeholder="e.g. Nature Publishing Group"
                    value={customPublisher}
                    onChange={(e) => setCustomPublisher(e.target.value)}
                  />
                </div>
              </div>

              <button
                onClick={handleGenerateCitation}
                disabled={isLoading}
                className="w-full mt-5 py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
              >
                {isLoading ? (
                  <>Formatting Citations...</>
                ) : (
                  <>
                    <Sparkles size={16} /> Generate Formatted Citations
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Citation Output Column */}
          <div className="lg:col-span-7 space-y-4">
            {citations ? (
              Object.entries(citations).map(([formatKey, citationText]) => (
                <div
                  key={formatKey}
                  className="glass-card p-5 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] transition hover:border-purple-500/30"
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-white/5">
                    <span className="badge badge-purple text-[11px] font-mono font-extrabold uppercase">
                      {formatKey} Style
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCopy(formatKey, citationText)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-purple-500/10 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedFormat === formatKey ? (
                          <>
                            <Check size={13} className="text-emerald-500" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy size={13} className="text-purple-600 dark:text-purple-400" /> Copy
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleSaveToBibliography(formatKey, citationText)}
                        className="px-2.5 py-1 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Bookmark size={13} /> Save
                      </button>
                    </div>
                  </div>

                  <div className="font-mono text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-[#0d1326] p-3 rounded-xl border border-slate-200/60 dark:border-white/5 leading-relaxed whitespace-pre-wrap">
                    {citationText}
                  </div>
                </div>
              ))
            ) : (
              <div className="glass-card p-12 text-center bg-white dark:bg-[#111a30] border border-dashed border-slate-300 dark:border-white/10">
                <Quote size={32} className="mx-auto text-purple-500/40 mb-3" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">No Citation Formatted Yet</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Select a book from your catalog or enter custom DOI/metadata on the left to generate citations instantly.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Saved Bibliography Tab */
        <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
            <div>
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Bookmark size={18} className="text-purple-600 dark:text-purple-400" /> Saved References List ({savedBibliography.length})
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Personal research library citations</p>
            </div>
            {savedBibliography.length > 0 && (
              <button
                onClick={handleExportBibliography}
                className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Download size={14} /> Export Bibliography (.txt / .bib)
              </button>
            )}
          </div>

          {savedBibliography.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 font-medium">
              No saved citations in your current research session. Click &quot;Save&quot; on any generated citation to store it here.
            </div>
          ) : (
            <div className="space-y-3">
              {savedBibliography.map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-slate-50 dark:bg-[#0d1326] border border-slate-200 dark:border-white/5 space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-mono text-purple-600 dark:text-purple-400 font-bold">
                    <span>{item.format} STYLE</span>
                    <span className="text-slate-400 font-normal">Saved {item.savedAt}</span>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-200 font-mono leading-relaxed">{item.citation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
