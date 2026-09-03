'use client';
import React from 'react';
import { Sparkles, Save, Brain, Zap } from 'lucide-react';

/**
 * AiSettingsTab
 * Single Responsibility: Form controls for AI intelligence engine, autonomous catalog enrichment, semantic vector search, and predictive overdue triage.
 */
export default function AiSettingsTab({ form, onChange, onSubmit, isSaving }) {
  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="text-cyan-500" size={18} />
            AI Intelligence & Automation Policy
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure automated ISBN metadata enrichment, predictive overdue triage, semantic vector search, and recommendation engine rules.
          </p>
        </div>
        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${form.aiEnabled ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
          {form.aiEnabled ? 'AI SUITE ACTIVE' : 'AI DISABLED'}
        </span>
      </div>

      {/* Master Toggle */}
      <div className="flex items-center justify-between p-4 rounded-xl border border-cyan-500/20 bg-cyan-500/[0.03] dark:bg-cyan-500/[0.05]">
        <div>
          <p className="font-bold text-slate-900 dark:text-white text-xs">Enable Neural Intelligence Core</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Activates autonomous telemetry insights, semantic search ranking, and automatic book cataloging</p>
        </div>
        <input
          type="checkbox"
          checked={Boolean(form.aiEnabled)}
          onChange={(e) => onChange({ aiEnabled: e.target.checked })}
          className="w-4 h-4 rounded text-cyan-500 cursor-pointer"
        />
      </div>

      {/* Intelligence Capabilities */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Automated Workflows & Intelligence Modules</h4>
        {[
          { field: 'aiAutoCatalog', label: 'Autonomous ISBN Metadata Enrichment', desc: 'Extracts genre, author biography, and generates catalog synopsis automatically when adding new books' },
          { field: 'aiSemanticSearch', label: 'Semantic & Natural Language Catalog Discovery', desc: 'Allows members to search catalog using natural conversational queries rather than rigid exact keyword matches' },
          { field: 'aiOverdueRiskScoring', label: 'Predictive Overdue Risk Scoring & Triage', desc: 'Analyzes loan trends and alerts desk librarians before books become chronically overdue' },
          { field: 'aiRecommendations', label: 'Personalized Reading Recommender', desc: 'Computes tailored reading suggestions on the Member Portal based on borrowing affinity' }
        ].map(row => (
          <div key={row.field} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-xs">{row.label}</p>
              <p className="text-[10px] text-slate-400">{row.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form[row.field])}
              onChange={(e) => onChange({ [row.field]: e.target.checked })}
              className="w-4 h-4 rounded text-cyan-500 cursor-pointer"
            />
          </div>
        ))}

        <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
          <div>
            <p className="font-bold text-slate-900 dark:text-white text-xs">Autonomous Insight Generation Cadence</p>
            <p className="text-[10px] text-slate-400">Frequency of automated telemetry synthesis for executive dashboards</p>
          </div>
          <select
            value={form.aiInsightCadence || 'daily'}
            onChange={(e) => onChange({ aiInsightCadence: e.target.value })}
            className="p-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white cursor-pointer"
          >
            <option value="realtime">Continuous Real-time</option>
            <option value="daily">Daily Digest (Recommended)</option>
            <option value="weekly">Weekly Summary</option>
          </select>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-cyan-600 hover:bg-cyan-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save AI Policy'}
        </button>
      </div>
    </form>
  );
}
