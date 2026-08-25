'use client';
import React, { useState } from 'react';
import { 
  BookOpen, 
  Plus, 
  Barcode, 
  Upload, 
  Layers, 
  Radio, 
  FileSpreadsheet,
  Pencil,
  Archive,
  Search,
  CheckCircle2,
  X
} from 'lucide-react';
import { api } from '../lib/api';
import { hasRolePermission } from '../lib/rbac-config';

export default function BooksModule({ books = [], refetchBooks, activeTenant, activeRole, searchTerm = '' }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);

  const [newIsbn, setNewIsbn] = useState('9780134685991');
  const [newTitle, setNewTitle] = useState('Effective Java 3rd Edition');
  const [newAuthor, setNewAuthor] = useState('Joshua Bloch');
  const [newCategory, setNewCategory] = useState('Computer Science');
  const [newRack, setNewRack] = useState('Floor 1 / Rack C-4 / Shelf 2');
  const [isLookupLoading, setIsLookupLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [editTitle, setEditTitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editError, setEditError] = useState('');
  const [isEditSaving, setIsEditSaving] = useState(false);

  const [csvRows, setCsvRows] = useState([]);
  const [csvFileName, setCsvFileName] = useState('');
  const [csvError, setCsvError] = useState('');
  const [csvResult, setCsvResult] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  const [archiveError, setArchiveError] = useState('');

  const canCreate = hasRolePermission(activeRole, 'BOOK_CREATE');
  const canUpdate = hasRolePermission(activeRole, 'BOOK_UPDATE');
  const canDelete = hasRolePermission(activeRole, 'BOOK_DELETE');
  const canImport = hasRolePermission(activeRole, 'BOOK_BULK_IMPORT');

  const filteredBooks = books.filter(b => 
    (b.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (b.isbn || '').includes(searchTerm) ||
    (b.author || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleIsbnLookup = () => {
    setIsLookupLoading(true);
    setTimeout(() => {
      setNewTitle('Designing Data-Intensive Applications');
      setNewAuthor('Martin Kleppmann');
      setNewCategory('System Architecture');
      setIsLookupLoading(false);
    }, 500);
  };

  const handleCreateBook = async (e) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      await api.post('/books', {
        isbn: newIsbn,
        title: newTitle,
        author: newAuthor,
        category: newCategory,
        publisher: "O'Reilly Media",
        publishYear: 2024,
        rack: newRack
      });
      await refetchBooks();
      setShowAddModal(false);
    } catch (err) {
      setSaveError(err.message || 'Failed to create book');
    } finally {
      setIsSaving(false);
    }
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setEditTitle(book.title);
    setEditAuthor(book.author);
    setEditCategory(book.category || '');
    setEditError('');
  };

  const handleUpdateBook = async (e) => {
    e.preventDefault();
    setEditError('');
    setIsEditSaving(true);
    try {
      await api.put(`/books/${editingBook.id}`, {
        title: editTitle,
        author: editAuthor,
        category: editCategory
      });
      await refetchBooks();
      setEditingBook(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update book');
    } finally {
      setIsEditSaving(false);
    }
  };

  const handleArchiveBook = async (book) => {
    setArchiveError('');
    if (!window.confirm(`Archive "${book.title}"? It will be hidden from the catalog.`)) {
      return;
    }
    try {
      await api.del(`/books/${book.id}`);
      await refetchBooks();
    } catch (err) {
      setArchiveError(err.message || 'Failed to archive book');
    }
  };

  const parseCsv = (text) => {
    const lines = text.trim().split(/\r?\n/);
    const headers = lines[0].split(',').map(h => h.trim());
    return lines.slice(1).filter(Boolean).map(line => {
      const cells = line.split(',').map(c => c.trim());
      const row = {};
      headers.forEach((h, i) => { row[h] = cells[i] || ''; });
      if (row.publishYear) row.publishYear = parseInt(row.publishYear, 10) || null;
      return row;
    });
  };

  const handleCsvFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError('');
    setCsvResult(null);
    setCsvFileName(file.name);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        setCsvError('No rows found in this file.');
        return;
      }
      setCsvRows(rows);
    } catch (err) {
      setCsvError('Could not read this file as CSV.');
    }
  };

  const handleImportCsv = async () => {
    setIsImporting(true);
    setCsvError('');
    try {
      const result = await api.post('/books/bulk-import', { rows: csvRows });
      setCsvResult(result);
      if (result.created?.length) await refetchBooks();
    } catch (err) {
      setCsvError(err.message || 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const closeCsvModal = () => {
    setShowCsvModal(false);
    setCsvRows([]);
    setCsvFileName('');
    setCsvError('');
    setCsvResult(null);
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Book Inventory & Barcodes</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Catalogue administration, multi-copy rack assignment, barcode generation & RFID sync
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {canImport && (
            <button className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowCsvModal(true)}>
              <FileSpreadsheet size={15} /> Bulk CSV Import
            </button>
          )}
          {canCreate && (
            <button className="btn btn-primary text-xs rounded-xl" onClick={() => setShowAddModal(true)}>
              <Plus size={15} /> Add Catalog Title
            </button>
          )}
        </div>
      </div>

      {archiveError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {archiveError}
        </div>
      )}

      {/* Main Catalog Card */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <BookOpen size={20} className="text-indigo-500 shrink-0" />
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">
              Inventory Index ({filteredBooks.length} Titles)
            </span>
          </div>

          {activeTenant?.tier === 'premium' && (
            <span className="badge badge-premium">
              <Radio size={12} className="animate-pulse shrink-0" /> RFID Automation Active
            </span>
          )}
        </div>

        <div className="overflow-x-auto min-w-0">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Title & Author</th>
                <th>ISBN Barcode</th>
                <th>Category</th>
                <th>Rack Location</th>
                <th>Availability</th>
                <th>RFID Tag</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBooks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                    No matching book records in tenant database.
                  </td>
                </tr>
              ) : (
                filteredBooks.map((book) => {
                  const totalCopies = book.copies ? book.copies.length : 0;
                  const availableCopies = book.copies ? book.copies.filter((c) => c.status === 'available').length : 0;

                  return (
                    <tr key={book.id}>
                      <td>
                        <div className="min-w-0 max-w-[240px]">
                          <span className="font-bold text-slate-900 dark:text-white text-sm block leading-snug truncate">{book.title}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 block truncate">by {book.author}</span>
                        </div>
                      </td>
                      <td>
                        <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 whitespace-nowrap">
                          {book.isbn}
                        </code>
                      </td>
                      <td>
                        <span className="badge badge-basic">{book.category || 'General'}</span>
                      </td>
                      <td>
                        <div className="text-xs flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                          <Layers size={14} className="text-cyan-500 shrink-0" />
                          <span className="truncate max-w-[150px]">{book.copies?.[0]?.rack || 'Unassigned'}</span>
                        </div>
                      </td>
                      <td>
                        <span className={`font-bold text-xs whitespace-nowrap ${availableCopies > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                          {availableCopies} / {totalCopies} Available
                        </span>
                      </td>
                      <td>
                        {activeTenant?.tier === 'premium' ? (
                          <span className="badge badge-premium text-[10px]">
                            <Radio size={10} className="shrink-0" /> {book.copies?.[0]?.rfidTag || 'Synced'}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 whitespace-nowrap">Standard Required</span>
                        )}
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg"
                            onClick={() => setSelectedBook(book)}
                            title="Inspect Copies & Barcodes"
                          >
                            <Barcode size={14} /> Copies
                          </button>
                          {canUpdate && (
                            <button
                              className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg"
                              onClick={() => openEditModal(book)}
                              title="Edit book details"
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg text-rose-500 hover:bg-rose-500/10"
                              onClick={() => handleArchiveBook(book)}
                              title="Archive book"
                            >
                              <Archive size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Copies Inspection Modal */}
      {selectedBook && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="glass-card w-[560px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl">
            <div className="flex justify-between items-start mb-4 gap-2">
              <div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white leading-snug">{selectedBook.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Physical copies, barcodes & rack mapping</p>
              </div>
              <button className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setSelectedBook(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
              {selectedBook.copies?.map((cp) => (
                <div key={cp.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex justify-between items-center text-xs gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Barcode size={16} className="text-cyan-500 shrink-0" />
                      <code className="font-mono font-bold text-slate-900 dark:text-white text-sm">{cp.barcode}</code>
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 mt-1">Rack: {cp.rack || 'Floor 1 / Shelf A'}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`badge ${cp.status === 'available' ? 'badge-basic' : 'badge-warning'}`}>
                      {cp.status}
                    </span>
                    <div className="text-slate-500 dark:text-slate-400 mt-1 capitalize text-[11px]">
                      Condition: <strong className="text-slate-700 dark:text-slate-200">{cp.condition}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Book Modal */}
      {editingBook && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[480px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleUpdateBook}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Edit Catalog Entry</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setEditingBook(null)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Title</label>
              <input className="input-field" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Author</label>
              <input className="input-field" value={editAuthor} onChange={(e) => setEditAuthor(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <input className="input-field" value={editCategory} onChange={(e) => setEditCategory(e.target.value)} />
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {editError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setEditingBook(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isEditSaving}>
                {isEditSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Book Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[480px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleCreateBook}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Add Catalog Title</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setShowAddModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">ISBN Number</label>
              <div className="flex gap-2">
                <input className="input-field font-mono" value={newIsbn} onChange={(e) => setNewIsbn(e.target.value)} required />
                <button type="button" className="btn btn-secondary text-xs rounded-xl shrink-0" onClick={handleIsbnLookup} disabled={isLookupLoading}>
                  {isLookupLoading ? 'Looking up...' : 'Auto-Fill'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Title</label>
              <input className="input-field" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Author</label>
              <input className="input-field" value={newAuthor} onChange={(e) => setNewAuthor(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Rack Mapping</label>
              <input className="input-field" value={newRack} onChange={(e) => setNewRack(e.target.value)} required />
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {saveError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isSaving}>
                {isSaving ? 'Creating...' : 'Save Title & Barcodes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="glass-card w-[520px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Bulk CSV Import</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={closeCsvModal}>
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              CSV file must include header: <code className="font-mono bg-slate-100 dark:bg-white/5 px-1.5 py-0.5 rounded text-indigo-600 dark:text-cyan-400">isbn,title,author,publisher,publishYear,category,rack</code>
            </p>

            <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="input-field" />

            {csvFileName && !csvError && (
              <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Loaded {csvFileName} — {csvRows.length} catalog row(s) ready
              </div>
            )}

            {csvError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {csvError}
              </div>
            )}

            {csvResult && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400">
                Successfully imported {csvResult.created?.length || 0} title(s).
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={closeCsvModal}>
                {csvResult ? 'Close' : 'Cancel'}
              </button>
              {!csvResult && (
                <button
                  type="button"
                  className="btn btn-primary text-xs rounded-xl"
                  disabled={csvRows.length === 0 || isImporting}
                  onClick={handleImportCsv}
                >
                  <Upload size={14} /> {isImporting ? 'Importing...' : `Import ${csvRows.length} Rows`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}