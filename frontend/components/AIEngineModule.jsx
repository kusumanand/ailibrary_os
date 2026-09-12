'use client';
import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  BrainCircuit,
  ArrowRight,
  Send,
  HelpCircle,
  BookOpen,
  CheckCircle,
  FileText,
  Bookmark,
  Layers,
  Award
} from 'lucide-react';
import { api } from '../lib/api';
import { useBranch } from '../context/BranchContext';

export default function AIEngineModule({ activeTenant }) {
  const { activeBranchId } = useBranch();
  const isPremium = activeTenant?.tier === 'premium';
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('assistant'); // 'assistant' | 'telemetry' | 'quiz'

  // AI Assistant Chat State
  const [chatPrompt, setChatPrompt] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'ai',
      text: 'Hello! I am your LIBRARICORE AI Assistant. Ask me anything about books in your catalog, request summaries, or ask for study flashcards!',
      sources: []
    }
  ]);
  const [isAsking, setIsAsking] = useState(false);

  // Quiz State
  const [quizData, setQuizData] = useState(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    if (!isPremium) return;
    (async () => {
      try {
        const data = await api.get('/ai-engine/summary');
        setSummary(data);
      } catch (err) {
        setErrorMessage(err.message || 'Failed to load AI stats');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [isPremium, activeBranchId]);

  const handleSendChat = async (e) => {
    if (e) e.preventDefault();
    if (!chatPrompt.trim() || isAsking) return;

    const userText = chatPrompt.trim();
    setChatPrompt('');
    setChatMessages((prev) => [...prev, { sender: 'user', text: userText }]);
    setIsAsking(true);

    try {
      const res = await api.post('/ai-engine/assistant/chat', { prompt: userText });
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: res.answer,
          sources: res.sources || []
        }
      ]);
    } catch (err) {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'Apologies, I encountered an error searching your catalog. Please try again.',
          sources: []
        }
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const handleGenerateQuiz = async (topic) => {
    setIsGeneratingQuiz(true);
    setQuizSubmitted(false);
    setSelectedAnswers({});
    try {
      const res = await api.post('/ai-engine/assistant/quiz', { topic: topic || 'Artificial Intelligence' });
      setQuizData(res);
    } catch (err) {
      console.error('Failed to generate quiz:', err);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  if (!isPremium) {
    return (
      <div className="glass-card p-12 text-center max-w-xl mx-auto my-12 bg-white dark:bg-[#0b1120] border border-purple-500/30">
        <div className="w-14 h-14 rounded-2xl bg-purple-500/10 text-purple-500 flex items-center justify-center mx-auto mb-4 border border-purple-500/20">
          <BrainCircuit size={28} />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">AI Neural Assistant Locked</h2>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 mb-4 leading-relaxed">
          Interactive AI Q&A, natural language discovery, document summarization, and study flashcard generation require the <strong className="text-purple-600 dark:text-purple-400">Premium Plan</strong>.
        </p>
        <span className="badge badge-premium text-xs px-3 py-1">
          Current Tier: {(activeTenant?.tier || 'basic').toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#111a30] p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles size={20} className="text-purple-500" /> AI Knowledge & Intelligence Engine
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            AI catalog search, chat assistant, study flashcards & book demand stats
          </p>
        </div>

        {/* Sub-tab Navigation */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#070b18] border border-slate-200 dark:border-[#1e293b] shrink-0">
          <button
            onClick={() => setActiveSubTab('assistant')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeSubTab === 'assistant'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            AI Assistant Q&A
          </button>
          <button
            onClick={() => {
              setActiveSubTab('quiz');
              if (!quizData) handleGenerateQuiz('Machine Learning & AI');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeSubTab === 'quiz'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Study Quizzes
          </button>
          <button
            onClick={() => setActiveSubTab('telemetry')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeSubTab === 'telemetry'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Stats & Insights
          </button>
        </div>
      </div>

      {activeSubTab === 'assistant' && (
        <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center gap-2">
              <BrainCircuit size={18} className="text-purple-600 dark:text-purple-400" />
              <span className="font-extrabold text-sm text-slate-900 dark:text-white">AI Resource Q&A & Concept Summarizer</span>
            </div>
            <span className="badge badge-purple text-[10px] font-mono">Catalog Verified Context</span>
          </div>

          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              'Find machine learning books for beginners',
              'Summarize key principles of computer science',
              'Recommend top books on physics & quantum mechanics',
              'Explain research methodologies'
            ].map((p, i) => (
              <button
                key={i}
                onClick={() => {
                  setChatPrompt(p);
                }}
                className="text-[11px] px-3 py-1 rounded-full bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 font-semibold border border-purple-500/20 transition cursor-pointer"
              >
                "{p}"
              </button>
            ))}
          </div>

          {/* Messages Console */}
          <div className="space-y-4 max-h-[380px] overflow-y-auto p-4 rounded-2xl bg-slate-50 dark:bg-[#0d1326] border border-slate-200/80 dark:border-white/5">
            {chatMessages.map((msg, index) => (
              <div
                key={index}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-2xl p-4 rounded-2xl text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-purple-600 text-white font-medium rounded-br-none'
                      : 'bg-white dark:bg-[#111a30] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-[#26304a] shadow-sm rounded-bl-none'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-200 dark:border-white/10 text-[10px] text-purple-600 dark:text-purple-400 font-mono space-y-1">
                      <div className="font-bold uppercase tracking-wider">VERIFIED CATALOG SOURCES:</div>
                      {msg.sources.map((s, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <BookOpen size={11} /> {s.title} — {s.author} ({s.category || 'General'})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isAsking && (
              <div className="text-xs text-purple-600 dark:text-purple-400 font-mono animate-pulse flex items-center gap-2">
                <BrainCircuit size={14} className="animate-spin" /> AI analyzing catalog vectors...
              </div>
            )}
          </div>

          {/* Input Box */}
          <form onSubmit={handleSendChat} className="flex items-center gap-2">
            <input
              type="text"
              className="input-field text-xs rounded-xl py-2.5 flex-1"
              placeholder="Ask AI about catalog books, summaries, or research topics..."
              value={chatPrompt}
              onChange={(e) => setChatPrompt(e.target.value)}
            />
            <button
              type="submit"
              disabled={isAsking || !chatPrompt.trim()}
              className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md"
            >
              <Send size={14} /> Ask AI
            </button>
          </form>
        </div>
      )}

      {activeSubTab === 'quiz' && (
        <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
            <div>
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Award size={18} className="text-purple-600 dark:text-purple-400" /> Interactive Study Flashcard Quiz
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Self-assessment generated from library catalog subjects</p>
            </div>
            <button
              onClick={() => handleGenerateQuiz('Computer Science & AI')}
              disabled={isGeneratingQuiz}
              className="px-3.5 py-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border border-purple-500/20"
            >
              <Sparkles size={14} /> Regenerate Quiz
            </button>
          </div>

          {isGeneratingQuiz ? (
            <div className="py-12 text-center text-xs font-mono text-purple-500 animate-pulse">
              Generating flashcard questions...
            </div>
          ) : quizData ? (
            <div className="space-y-6">
              {quizData.questions.map((q) => (
                <div key={q.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0d1326] border border-slate-200 dark:border-white/5 space-y-3">
                  <h3 className="font-bold text-xs text-slate-900 dark:text-white">
                    Q{q.id}. {q.question}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const letter = opt.slice(0, 1);
                      const isSelected = selectedAnswers[q.id] === letter;
                      return (
                        <button
                          key={oIdx}
                          onClick={() => {
                            if (!quizSubmitted) {
                              setSelectedAnswers({ ...selectedAnswers, [q.id]: letter });
                            }
                          }}
                          className={`p-3 rounded-xl text-left text-xs font-medium transition cursor-pointer border ${
                            isSelected
                              ? 'bg-purple-600 text-white border-purple-600 font-bold shadow-sm'
                              : 'bg-white dark:bg-[#111a30] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#26304a] hover:border-purple-500/40'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                      ✓ Correct Answer: {q.correctAnswer} — {q.explanation}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex justify-end">
                <button
                  onClick={() => setQuizSubmitted(true)}
                  disabled={quizSubmitted}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-black text-xs transition cursor-pointer shadow-md"
                >
                  Submit & Review Answers
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {activeSubTab === 'telemetry' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Demand Trends Card */}
          <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30]">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <TrendingUp size={18} className="text-cyan-500" /> Demand Velocity (30-Day Window)
            </h3>

            <div className="space-y-4">
              {isLoading ? (
                <div className="text-xs text-slate-400 font-mono py-8">Analyzing borrowing vectors...</div>
              ) : summary?.trendingCategories?.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  Not enough borrowing history recorded yet to build trend vectors.
                </div>
              ) : (
                summary?.trendingCategories?.map((item, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-extrabold text-slate-900 dark:text-white">{item.category}</span>
                      <span className={`font-mono font-bold ${item.growth.startsWith('-') ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {item.growth}
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full"
                        style={{ width: `${item.demandScore}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                      {item.recentBorrows} borrow events in past 30 days
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Dead Stock Matrix Card */}
          <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30]">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <AlertTriangle size={18} className="text-amber-500" /> Dead Stock Optimization Matrix
            </h3>

            <div className="space-y-3">
              {isLoading ? (
                <div className="text-xs text-slate-400 font-mono py-8">Computing inventory idle times...</div>
              ) : summary?.deadStockAlerts?.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-8">
                  No idle inventory titles flagged for relocation.
                </div>
              ) : (
                summary?.deadStockAlerts?.map((ds) => (
                  <div key={ds.id} className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-2">
                    <div className="flex justify-between items-start">
                      <strong className="text-slate-900 dark:text-white text-xs">{ds.title}</strong>
                      <span className="badge badge-warning text-[10px]">
                        {ds.lastBorrowedDays === null ? 'Never Borrowed' : `${ds.lastBorrowedDays} Days Idle`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Shelf Copies: {ds.copies}</p>
                    <div className="text-amber-700 dark:text-amber-300 font-bold flex items-center gap-1 text-[11px] pt-1">
                      <ArrowRight size={13} /> Action: {ds.action}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
