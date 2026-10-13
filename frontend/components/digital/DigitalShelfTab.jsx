'use client';
import React from 'react';
import { BookOpen, RefreshCw, Bookmark, Edit3 } from 'lucide-react';

export default function DigitalShelfTab({
  myShelfList = [],
  loadMyShelf,
  setActiveTab,
  handleStartReaderSession
}) {
  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-600/10 via-indigo-600/10 to-transparent border border-purple-500/20 flex items-center justify-between">
        <div className="space-y-0.5">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen size={16} className="text-purple-400" /> Continue Reading Shelf
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pick up right where you left off with synchronized bookmarks, annotations, and reading progress.
          </p>
        </div>
        <button
          onClick={loadMyShelf}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Refresh Shelf"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {myShelfList.length === 0 ? (
        <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-12 text-center space-y-3">
          <BookOpen size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
          <h4 className="font-bold text-sm text-slate-900 dark:text-white">Your Digital Shelf is Empty</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Open any publication from the Protected Digital Catalog to start reading and tracking your progress.
          </p>
          <button
            onClick={() => setActiveTab('catalog')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {myShelfList.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-5 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div className="space-y-0.5 flex-1 pr-2">
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white line-clamp-1">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-500">{item.author}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
                    {item.fileFormat || 'PDF'}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-[11px] font-bold">
                    <span className="text-slate-500">
                      Page {item.lastPage} of {item.totalPages}
                    </span>
                    <span className="text-purple-600 font-mono">{item.readingPercent}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, item.readingPercent)}%` }}
                    />
                  </div>
                </div>

                {/* Annotation Tags */}
                <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                  <span className="flex items-center gap-1">
                    <Bookmark size={12} className="text-purple-400" /> {item.bookmarksCount || 0} Bookmarks
                  </span>
                  <span className="flex items-center gap-1">
                    <Edit3 size={12} className="text-indigo-400" /> {item.notesCount || 0} Notes
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleStartReaderSession(item, item.lastPage)}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center justify-center gap-2"
              >
                <BookOpen size={15} /> Resume Reading (Page {item.lastPage})
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
