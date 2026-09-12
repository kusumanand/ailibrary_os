import React from 'react';
import { Sparkles, MessageSquare, Send, RefreshCw, ChevronRight, Search } from 'lucide-react';

/**
 * GuestPortalAiAssistant
 * Single Responsibility: Natural language Q&A assistant and semantic catalog queries for public guests.
 */
export default function GuestPortalAiAssistant({
  aiPrompt,
  setAiPrompt,
  isAiLoading,
  aiResponse,
  onAiAssistantSubmit,
  onNavigateTab,
  onNavigateUrl,
  nlQuery,
  setNlQuery,
  isNlLoading,
  nlResults,
  onNlSearch,
  openBookDetails
}) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Section Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <Sparkles className="text-indigo-500" size={24} /> LIBRARICORE Assistant & Natural Discovery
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

        <form onSubmit={onAiAssistantSubmit} className="flex gap-2">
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
                      if (act.tab) onNavigateTab(act.tab);
                      if (act.url) onNavigateUrl(act.url);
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

        <form onSubmit={onNlSearch} className="flex gap-2">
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
            <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-900 dark:text-cyan-200 leading-relaxed">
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
  );
}
