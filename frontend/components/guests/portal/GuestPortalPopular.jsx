import React from 'react';
import { Flame, BookOpen } from 'lucide-react';

/**
 * GuestPortalPopular
 * Single Responsibility: Popular and trending public book highlights grid.
 */
export default function GuestPortalPopular({ dashboardData, openBookDetails }) {
  return (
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
  );
}
