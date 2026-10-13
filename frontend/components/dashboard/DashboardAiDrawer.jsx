'use client';
import React from 'react';
import { Sparkles, X, Send, Bot, User, RefreshCw, Copy, Check } from 'lucide-react';

export default function DashboardAiDrawer({
  showAiDrawer,
  setShowAiDrawer,
  handleAskAiAssistant,
  aiQuery,
  setAiQuery,
  isAiLoading,
  aiResponse
}) {
  const [copied, setCopied] = React.useState(false);

  if (!showAiDrawer) return null;

  const handleCopy = () => {
    if (aiResponse) {
      navigator.clipboard.writeText(aiResponse);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const samplePrompts = [
    'Analyze our overdue circulation rate this month',
    'Which book categories need procurement replenishment?',
    'Summarize our patron attendance and visitor volume',
    'What are the recommendations to improve catalog velocity?'
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={() => setShowAiDrawer(false)}
      />

      {/* Drawer Panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white dark:bg-[#0b1120] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-purple-500/5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Sparkles size={16} />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white">
                  LIBRARICORE AI Copilot
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Instant catalog &amp; circulation intelligence
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowAiDrawer(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
            >
              <X size={16} />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 custom-scrollbar">
            {/* Intro / Prompt Suggestions */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Quick Inquiries
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {samplePrompts.map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => setAiQuery(prompt)}
                    className="p-2.5 text-left text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-white/[0.02] hover:bg-purple-500/10 hover:border-purple-500/30 border border-slate-200/80 dark:border-white/5 rounded-xl transition cursor-pointer"
                  >
                    💬 {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Response Display */}
            {aiResponse && (
              <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/10 via-indigo-500/5 to-purple-500/10 border border-purple-500/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-purple-700 dark:text-purple-300">
                    <Bot size={14} />
                    <span>Analysis Output</span>
                  </div>
                  <button
                    onClick={handleCopy}
                    className="text-[10px] font-bold text-slate-500 hover:text-purple-600 dark:hover:text-purple-400 flex items-center gap-1"
                  >
                    {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {aiResponse}
                </div>
              </div>
            )}
          </div>

          {/* Footer / Input form */}
          <form
            onSubmit={handleAskAiAssistant}
            className="p-4 border-t border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="Ask intelligence engine..."
                disabled={isAiLoading}
                className="flex-1 h-10 px-3.5 text-xs rounded-xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:border-purple-500 shadow-2xs"
              />
              <button
                type="submit"
                disabled={!aiQuery.trim() || isAiLoading}
                className="h-10 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                {isAiLoading ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <>
                    <span>Ask</span>
                    <Send size={12} />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
