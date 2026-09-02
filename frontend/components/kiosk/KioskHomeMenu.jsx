import React from 'react';
import { BookOpen, RotateCw, RefreshCw, Bookmark, Search, HelpCircle, ChevronRight } from 'lucide-react';

/**
 * KioskHomeMenu
 * Single Responsibility: Interactive touch grid displaying main self-service options (Issue, Return, Renew, My Books, Search, Help).
 */
export default function KioskHomeMenu({ onSelectMode }) {
  return (
    <div className="max-w-5xl mx-auto w-full space-y-8 py-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-purple-300 bg-clip-text text-transparent">
          Welcome to Library Self-Service
        </h2>
        <p className="text-sm md:text-base text-slate-400">
          Tap an option below to Issue, Return, Renew books or Search the Library Catalog
        </p>
      </div>

      {/* Touch Action Buttons Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        {/* Option A: Issue a Book */}
        <button
          onClick={() => onSelectMode('issue', 'identify')}
          className="group relative bg-[#111827] hover:bg-[#1a233a] border border-purple-500/30 hover:border-purple-500 p-8 rounded-3xl text-left transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-purple-500/20 flex flex-col justify-between h-56"
        >
          <div className="w-14 h-14 bg-purple-600/20 border border-purple-500/40 rounded-2xl flex items-center justify-center text-purple-400 group-hover:scale-110 group-hover:bg-purple-600 group-hover:text-white transition-all">
            <BookOpen size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white group-hover:text-purple-300 flex items-center gap-2">
              Issue a Book <ChevronRight size={18} className="text-purple-400" />
            </h3>
            <p className="text-xs text-slate-400 mt-1">Borrow new books using your Member ID or Card barcode</p>
          </div>
        </button>

        {/* Option B: Return a Book */}
        <button
          onClick={() => onSelectMode('return', 'return')}
          className="group relative bg-[#111827] hover:bg-[#1a233a] border border-emerald-500/30 hover:border-emerald-500 p-8 rounded-3xl text-left transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-emerald-500/20 flex flex-col justify-between h-56"
        >
          <div className="w-14 h-14 bg-emerald-600/20 border border-emerald-500/40 rounded-2xl flex items-center justify-center text-emerald-400 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all">
            <RotateCw size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white group-hover:text-emerald-300 flex items-center gap-2">
              Return a Book <ChevronRight size={18} className="text-emerald-400" />
            </h3>
            <p className="text-xs text-slate-400 mt-1">Scan book barcodes to instantly return physical copies</p>
          </div>
        </button>

        {/* Option C: Renew a Book */}
        <button
          onClick={() => onSelectMode('renew', 'identify')}
          className="group relative bg-[#111827] hover:bg-[#1a233a] border border-indigo-500/30 hover:border-indigo-500 p-8 rounded-3xl text-left transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-indigo-500/20 flex flex-col justify-between h-56"
        >
          <div className="w-14 h-14 bg-indigo-600/20 border border-indigo-500/40 rounded-2xl flex items-center justify-center text-indigo-400 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all">
            <RefreshCw size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white group-hover:text-indigo-300 flex items-center gap-2">
              Renew a Book <ChevronRight size={18} className="text-indigo-400" />
            </h3>
            <p className="text-xs text-slate-400 mt-1">Extend due dates on your currently borrowed books</p>
          </div>
        </button>

        {/* Option D: My Books */}
        <button
          onClick={() => onSelectMode('my_books', 'identify')}
          className="group relative bg-[#111827] hover:bg-[#1a233a] border border-amber-500/30 hover:border-amber-500 p-8 rounded-3xl text-left transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-amber-500/20 flex flex-col justify-between h-56"
        >
          <div className="w-14 h-14 bg-amber-600/20 border border-amber-500/40 rounded-2xl flex items-center justify-center text-amber-400 group-hover:scale-110 group-hover:bg-amber-600 group-hover:text-white transition-all">
            <Bookmark size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white group-hover:text-amber-300 flex items-center gap-2">
              My Books & Loans <ChevronRight size={18} className="text-amber-400" />
            </h3>
            <p className="text-xs text-slate-400 mt-1">View active loans, due dates, and pending fines</p>
          </div>
        </button>

        {/* Option E: Search Catalog */}
        <button
          onClick={() => onSelectMode('search', 'search')}
          className="group relative bg-[#111827] hover:bg-[#1a233a] border border-blue-500/30 hover:border-blue-500 p-8 rounded-3xl text-left transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-blue-500/20 flex flex-col justify-between h-56"
        >
          <div className="w-14 h-14 bg-blue-600/20 border border-blue-500/40 rounded-2xl flex items-center justify-center text-blue-400 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all">
            <Search size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white group-hover:text-blue-300 flex items-center gap-2">
              Search Catalog <ChevronRight size={18} className="text-blue-400" />
            </h3>
            <p className="text-xs text-slate-400 mt-1">Search books by title, author, category & shelf location</p>
          </div>
        </button>

        {/* Option F: Help */}
        <button
          onClick={() => onSelectMode('help', 'help')}
          className="group relative bg-[#111827] hover:bg-[#1a233a] border border-slate-700 hover:border-slate-500 p-8 rounded-3xl text-left transition-all duration-300 shadow-xl flex flex-col justify-between h-56"
        >
          <div className="w-14 h-14 bg-slate-800 border border-slate-700 rounded-2xl flex items-center justify-center text-slate-300 group-hover:scale-110 group-hover:bg-slate-700 transition-all">
            <HelpCircle size={28} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              Help & Instructions <ChevronRight size={18} className="text-slate-400" />
            </h3>
            <p className="text-xs text-slate-400 mt-1">Simple guide on using self-service kiosk features</p>
          </div>
        </button>
      </div>
    </div>
  );
}
