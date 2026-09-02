'use client';
import React, { useState, useEffect, useRef } from 'react';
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
  X,
  Printer,
  Download,
  Filter,
  RefreshCw,
  Building2,
  Tag,
  AlertTriangle,
  FileText,
  Copy,
  SlidersHorizontal,
  ChevronRight,
  Info
} from 'lucide-react';
import { api, getAuthToken } from '../lib/api';
import { hasRolePermission } from '../lib/rbac-config';
import BarcodeSheetModal from './books/BarcodeSheetModal';
import BookCsvImportModal from './books/BookCsvImportModal';

export default function BooksModule({ books = [], refetchBooks, activeTenant, activeRole, searchTerm = '' }) {
  const [dashboardStats, setDashboardStats] = useState(null);
  const [branches, setBranches] = useState([]);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState(searchTerm);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedAvailability, setSelectedAvailability] = useState('');

  // Modals & Drawers
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddCopyModal, setShowAddCopyModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showReplaceBarcodeModal, setShowReplaceBarcodeModal] = useState(false);
  
  const [selectedBook, setSelectedBook] = useState(null);
  const [editingBook, setEditingBook] = useState(null);
  const [selectedCopyForBarcode, setSelectedCopyForBarcode] = useState(null);
  const [detailTab, setDetailTab] = useState('info'); // 'info' | 'copies' | 'barcode' | 'history'

  // Print Label Selection
  const [printCopies, setPrintCopies] = useState([]);

  // Form States - Add Book
  const [newIsbn, setNewIsbn] = useState('9780134685991');
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPublisher, setNewPublisher] = useState('');
  const [newPublishYear, setNewPublishYear] = useState(new Date().getFullYear());
  const [newEdition, setNewEdition] = useState('1st Edition');
  const [newLanguage, setNewLanguage] = useState('English');
  const [newCategory, setNewCategory] = useState('Computer Science');
  const [newSubject, setNewSubject] = useState('');
  const [newPages, setNewPages] = useState(350);
  const [newPrice, setNewPrice] = useState(49.99);
  const [newDescription, setNewDescription] = useState('');
  const [newBranchId, setNewBranchId] = useState('');
  const [newRack, setNewRack] = useState('Floor 1 / Rack A-1 / Shelf 2');
  const [newCopyCount, setNewCopyCount] = useState(2);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  // Form States - Add Copy
  const [addCopyBookId, setAddCopyBookId] = useState('');
  const [addCopyBranchId, setAddCopyBranchId] = useState('');
  const [addCopyRack, setAddCopyRack] = useState('Floor 1 / Rack A-1 / Shelf 2');
  const [addCopyCondition, setAddCopyCondition] = useState('new');
  const [addCopyCount, setAddCopyCount] = useState(1);
  const [addCopyCustomBarcode, setAddCopyCustomBarcode] = useState('');
  const [isAddCopySaving, setIsAddCopySaving] = useState(false);
  const [addCopyError, setAddCopyError] = useState('');

  // Form States - Edit Book
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editPublisher, setEditPublisher] = useState('');
  const [editPublishYear, setEditPublishYear] = useState('');
  const [editEdition, setEditEdition] = useState('');
  const [editLanguage, setEditLanguage] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editPages, setEditPages] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editError, setEditError] = useState('');
  const [isEditSaving, setIsEditSaving] = useState(false);

  // Form States - Replace Barcode
  const [newBarcodeVal, setNewBarcodeVal] = useState('');
  const [replaceBarcodeError, setReplaceBarcodeError] = useState('');
  const [isReplacingBarcode, setIsReplacingBarcode] = useState(false);

  // CSV Import States
  const [csvRows, setCsvRows] = useState([]);
  const [csvFileName, setCsvFileName] = useState('');
  const [csvError, setCsvError] = useState('');
  const [csvResult, setCsvResult] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  const canCreate = hasRolePermission(activeRole, 'BOOK_CREATE');
  const canUpdate = hasRolePermission(activeRole, 'BOOK_UPDATE');
  const canDelete = hasRolePermission(activeRole, 'BOOK_DELETE');
  const canImport = hasRolePermission(activeRole, 'BOOK_BULK_IMPORT');
  const canScan = hasRolePermission(activeRole, 'BOOK_BARCODE_SCAN');

  const printRef = useRef(null);

  const [hierarchy, setHierarchy] = useState([]);
  const [availableShelves, setAvailableShelves] = useState([]);
  const [newShelfId, setNewShelfId] = useState('');
  const [addCopyShelfId, setAddCopyShelfId] = useState('');

  const loadDashboardData = async () => {
    try {
      const [dash, brRes, hRes, sRes] = await Promise.all([
        api.get('/books/dashboard').catch(() => null),
        api.get('/branches').catch(() => []),
        api.get('/shelves/hierarchy').catch(() => []),
        api.get('/shelves').catch(() => [])
      ]);
      setDashboardStats(dash);
      setBranches(brRes || []);
      setHierarchy(hRes || []);
      setAvailableShelves(sRes || []);
      if (brRes && brRes.length > 0) {
        setNewBranchId(brRes[0].id);
        setAddCopyBranchId(brRes[0].id);
      }
    } catch (err) {
      console.error('Failed to load book dashboard metrics:', err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    setSearchQuery(searchTerm);
  }, [searchTerm]);

  // Derived Filtered Books
  const categoriesList = Array.from(new Set(books.map(b => b.category).filter(Boolean)));

  const filteredBooks = books.filter(b => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || 
      (b.title || '').toLowerCase().includes(q) ||
      (b.isbn || '').toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.publisher || '').toLowerCase().includes(q) ||
      (b.copies || []).some(c => (c.barcode || '').toLowerCase().includes(q));

    const matchesCategory = !selectedCategory || b.category === selectedCategory;
    const matchesBranch = !selectedBranch || (b.copies || []).some(c => c.branchId === selectedBranch);

    let matchesAvailability = true;
    if (selectedAvailability === 'available') matchesAvailability = (b.availableCopies || (b.copies || []).filter(c => c.status === 'available').length) > 0;
    if (selectedAvailability === 'issued') matchesAvailability = (b.issuedCopies || (b.copies || []).filter(c => c.status === 'issued').length) > 0;
    if (selectedAvailability === 'damaged') matchesAvailability = (b.damagedCopies || (b.copies || []).filter(c => c.status === 'damaged' || c.condition === 'damaged').length) > 0;

    return matchesSearch && matchesCategory && matchesBranch && matchesAvailability;
  });

  const totalCatalogBooks = dashboardStats?.totalBooks ?? books.length;
  const totalPhysicalCopies = dashboardStats?.totalCopies ?? books.reduce((acc, b) => acc + (b.copies?.length || 0), 0);
  const availableCopiesCount = dashboardStats?.availableCopies ?? books.reduce((acc, b) => acc + ((b.copies || []).filter(c => c.status === 'available').length), 0);
  const issuedCopiesCount = dashboardStats?.issuedCopies ?? books.reduce((acc, b) => acc + ((b.copies || []).filter(c => c.status === 'issued').length), 0);
  const overdueCopiesCount = dashboardStats?.overdueCopies ?? 0;
  const damagedCopiesCount = dashboardStats?.damagedCopies ?? books.reduce((acc, b) => acc + ((b.copies || []).filter(c => c.status === 'damaged' || c.condition === 'damaged').length), 0);

  // Quick ISBN Auto-Fill
  const handleIsbnLookup = () => {
    if (!newIsbn.trim()) return;
    setIsSaving(true);
    setTimeout(() => {
      setNewTitle('Clean Code: A Handbook of Agile Software Craftsmanship');
      setNewAuthor('Robert C. Martin');
      setNewPublisher('Prentice Hall');
      setNewPublishYear(2008);
      setNewCategory('Software Engineering');
      setNewSubject('Clean Code & Refactoring');
      setNewPages(464);
      setNewPrice(44.99);
      setNewDescription('Even bad code can function. But if code isn’t clean, it can bring a development organization to its knees.');
      setIsSaving(false);
    }, 400);
  };

  // Add Book Handler
  const handleCreateBook = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');
    setIsSaving(true);
    try {
      await api.post('/books', {
        isbn: newIsbn,
        title: newTitle,
        subtitle: newSubtitle,
        author: newAuthor,
        publisher: newPublisher,
        publishYear: parseInt(newPublishYear, 10) || null,
        edition: newEdition,
        language: newLanguage,
        category: newCategory,
        subject: newSubject,
        pages: parseInt(newPages, 10) || null,
        price: parseFloat(newPrice) || 0,
        description: newDescription,
        branchId: newBranchId || null,
        shelfId: newShelfId || null,
        rack: newRack,
        count: parseInt(newCopyCount, 10) || 1
      });
      await refetchBooks();
      await loadDashboardData();
      setShowAddModal(false);
      setSaveSuccess('Book and physical copies added successfully!');
    } catch (err) {
      setSaveError(err.message || 'Failed to create book');
    } finally {
      setIsSaving(false);
    }
  };

  // Add Copy Handler
  const handleAddCopySubmit = async (e) => {
    e.preventDefault();
    if (!addCopyBookId) return;
    setAddCopyError('');
    setIsAddCopySaving(true);
    try {
      await api.post(`/books/${addCopyBookId}/copies`, {
        branchId: addCopyBranchId || null,
        shelfId: addCopyShelfId || null,
        rack: addCopyRack,
        condition: addCopyCondition,
        count: parseInt(addCopyCount, 10) || 1,
        customBarcodes: addCopyCustomBarcode ? [addCopyCustomBarcode.trim()] : undefined
      });
      await refetchBooks();
      await loadDashboardData();
      if (selectedBook && selectedBook.id === addCopyBookId) {
        const updated = await api.get(`/books/${addCopyBookId}`).catch(() => null);
        if (updated) setSelectedBook(updated);
      }
      setShowAddCopyModal(false);
      setAddCopyCustomBarcode('');
    } catch (err) {
      setAddCopyError(err.message || 'Failed to add physical copy');
    } finally {
      setIsAddCopySaving(false);
    }
  };

  // Edit Book Modal Open
  const openEditModal = (book) => {
    setEditingBook(book);
    setEditTitle(book.title);
    setEditSubtitle(book.subtitle || '');
    setEditAuthor(book.author);
    setEditPublisher(book.publisher || '');
    setEditPublishYear(book.publishYear || '');
    setEditEdition(book.edition || '');
    setEditLanguage(book.language || 'English');
    setEditCategory(book.category || '');
    setEditSubject(book.subject || '');
    setEditPages(book.pages || '');
    setEditPrice(book.price || '');
    setEditDescription(book.description || '');
    setEditError('');
  };

  // Edit Book Save Handler
  const handleSaveEditBook = async (e) => {
    e.preventDefault();
    if (!editingBook) return;
    setEditError('');
    setIsEditSaving(true);
    try {
      const updated = await api.put(`/books/${editingBook.id}`, {
        title: editTitle,
        subtitle: editSubtitle,
        author: editAuthor,
        publisher: editPublisher,
        publishYear: parseInt(editPublishYear, 10) || null,
        edition: editEdition,
        language: editLanguage,
        category: editCategory,
        subject: editSubject,
        pages: parseInt(editPages, 10) || null,
        price: parseFloat(editPrice) || 0,
        description: editDescription
      });
      await refetchBooks();
      setEditingBook(null);
      if (selectedBook && selectedBook.id === editingBook.id) {
        setSelectedBook({ ...selectedBook, ...updated });
      }
    } catch (err) {
      setEditError(err.message || 'Failed to update book');
    } finally {
      setIsEditSaving(false);
    }
  };

  // Replace Barcode Handler
  const handleReplaceBarcodeSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCopyForBarcode) return;
    setReplaceBarcodeError('');
    setIsReplacingBarcode(true);
    try {
      await api.put(`/books/copies/${selectedCopyForBarcode.id}/replace-barcode`, {
        newBarcode: newBarcodeVal.trim()
      });
      await refetchBooks();
      if (selectedBook) {
        const updated = await api.get(`/books/${selectedBook.id}`).catch(() => null);
        if (updated) setSelectedBook(updated);
      }
      setShowReplaceBarcodeModal(false);
      setSelectedCopyForBarcode(null);
      setNewBarcodeVal('');
    } catch (err) {
      setReplaceBarcodeError(err.message || 'Failed to replace barcode');
    } finally {
      setIsReplacingBarcode(false);
    }
  };

  // Archive / Delete Book
  const handleArchiveBook = async (bookId) => {
    if (!confirm('Are you sure you want to archive this book? This will deactivate the book in the catalog.')) return;
    try {
      await api.delete(`/books/${bookId}`);
      await refetchBooks();
      await loadDashboardData();
      if (selectedBook?.id === bookId) setSelectedBook(null);
    } catch (err) {
      alert(err.message || 'Failed to archive book');
    }
  };

  // CSV File Parse
  const handleCsvFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCsvFileName(file.name);
    setCsvError('');
    setCsvResult(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setCsvError('CSV file is empty or missing data rows');
        return;
      }

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/"/g, ''));
      const parsedRows = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        if (cols.length < 3) continue;

        const rowObj = {
          isbn: cols[headers.indexOf('isbn')] || cols[0] || `978-${Math.floor(1000000000 + Math.random() * 9000000000)}`,
          title: cols[headers.indexOf('title')] || cols[1] || 'Untitled Book',
          author: cols[headers.indexOf('author')] || cols[2] || 'Unknown Author',
          publisher: cols[headers.indexOf('publisher')] || cols[3] || 'General Press',
          publishYear: parseInt(cols[headers.indexOf('publishyear')] || cols[4], 10) || 2024,
          category: cols[headers.indexOf('category')] || cols[5] || 'General',
          rack: cols[headers.indexOf('rack')] || 'Floor 1 / Rack A-1 / Shelf 1',
          copies: parseInt(cols[headers.indexOf('copies')] || cols[6], 10) || 1
        };
        parsedRows.push(rowObj);
      }
      setCsvRows(parsedRows);
    };
    reader.readAsText(file);
  };

  // CSV Import Execute
  const handleExecuteCsvImport = async () => {
    if (csvRows.length === 0) return;
    setIsImporting(true);
    setCsvError('');
    try {
      const res = await api.post('/books/bulk-import', { rows: csvRows });
      setCsvResult(res);
      await refetchBooks();
      await loadDashboardData();
    } catch (err) {
      setCsvError(err.message || 'Bulk import failed');
    } finally {
      setIsImporting(false);
    }
  };

  // Export Catalog CSV
  const handleExportCatalog = async () => {
    try {
      const token = getAuthToken();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/books/export/csv`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(text || `Export failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tenant_book_catalog_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert(err.message || 'Failed to export book catalog CSV');
    }
  };

  // Label Print Trigger
  const handleOpenPrintModal = async (book, copyObj = null) => {
    try {
      const targetCopyIds = copyObj ? [copyObj.id] : (book.copies || []).map(c => c.id);
      if (targetCopyIds.length === 0) {
        alert('No physical copies available to print barcodes');
        return;
      }
      const data = await api.post('/barcodes/print-data', { copyIds: targetCopyIds });
      setPrintCopies(data.labels || []);
      setShowPrintModal(true);
    } catch (err) {
      alert(err.message || 'Failed to generate barcode print labels');
    }
  };

  const handlePrintTrigger = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Printable Barcode Sheet (Hidden from Screen, Visible on Print) */}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          #printable-barcode-sheet, #printable-barcode-sheet * { visibility: visible; }
          #printable-barcode-sheet { position: absolute; left: 0; top: 0; width: 100%; display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; padding: 20px; }
        }
      `}</style>

      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <BookOpen className="text-purple-600 dark:text-purple-400" size={24} />
            Book Catalog & Barcode Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage physical titles, accession copies, unique barcodes, rack locations & label printing
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
          <button
            onClick={handleExportCatalog}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download size={14} /> Export CSV
          </button>

          {canImport && (
            <button
              onClick={() => { setShowCsvModal(true); setCsvResult(null); setCsvError(''); setCsvRows([]); }}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileSpreadsheet size={14} /> Bulk CSV Import
            </button>
          )}

          {canCreate && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2 whitespace-nowrap"
            >
              <Plus size={15} /> Add New Book
            </button>
          )}
        </div>
      </div>

      {/* Catalog Metric Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Books</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{totalCatalogBooks}</p>
          <span className="text-[10px] text-purple-600 dark:text-purple-400 font-medium">Catalog Titles</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Physical Copies</p>
          <p className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">{totalPhysicalCopies}</p>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">Total Items</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Available</p>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{availableCopiesCount}</p>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">Ready to Issue</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">On Loan</p>
          <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{issuedCopiesCount}</p>
          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">Active Loans</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Overdue</p>
          <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{overdueCopiesCount}</p>
          <span className="text-[10px] text-rose-600 dark:text-rose-400 font-medium">Needs Attention</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Damaged / Lost</p>
          <p className="text-xl font-extrabold text-slate-600 dark:text-slate-400 mt-1">{damagedCopiesCount}</p>
          <span className="text-[10px] text-slate-500 font-medium">In Maintenance</span>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search by Title, ISBN, Barcode, Author, Publisher..."
              className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Branch Filter */}
          {branches.length > 0 && (
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="">All Branches</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categoriesList.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          {/* Availability Filter */}
          <select
            value={selectedAvailability}
            onChange={(e) => setSelectedAvailability(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none"
          >
            <option value="">All Availability</option>
            <option value="available">Available Copies Only</option>
            <option value="issued">Currently Issued</option>
            <option value="damaged">Damaged / Repair</option>
          </select>

          {(selectedBranch || selectedCategory || selectedAvailability || searchQuery) && (
            <button
              onClick={() => { setSearchQuery(''); setSelectedBranch(''); setSelectedCategory(''); setSelectedAvailability(''); }}
              className="px-3 py-2 rounded-xl text-xs text-rose-600 dark:text-rose-400 font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Main Catalog Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-[#1e293b] flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
            Library Book Catalog ({filteredBooks.length})
          </h2>
          <span className="text-xs text-slate-500">Showing tenant isolated inventory</span>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <BookOpen size={40} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {searchQuery || selectedCategory || selectedBranch ? 'No books match your active filters' : 'No books in your catalog yet'}
            </p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchQuery || selectedCategory || selectedBranch
                ? 'Try adjusting your search term or clearing active category and branch filters.'
                : 'Get started by adding your first book catalog item or importing via CSV.'}
            </p>

            <div className="pt-2 flex items-center justify-center gap-2">
              {(searchQuery || selectedCategory || selectedBranch) ? (
                <button
                  onClick={() => { setSearchQuery(''); setSelectedBranch(''); setSelectedCategory(''); setSelectedAvailability(''); }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
                >
                  Clear Filters
                </button>
              ) : (
                canCreate && (
                  <button
                    onClick={() => setShowAddModal(true)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500"
                  >
                    Add First Book
                  </button>
                )
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs align-middle min-w-[950px]">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-white/5">
                <tr>
                  <th className="px-4 py-3.5 whitespace-nowrap">Book Details</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">ISBN</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Category</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Physical Copies</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Primary Barcode</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3.5 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-slate-700 dark:text-slate-300">
                {filteredBooks.map((b) => {
                  const copies = b.copies || [];
                  const total = b.totalCopies ?? copies.length;
                  const avail = b.availableCopies ?? copies.filter(c => c.status === 'available').length;
                  const issued = b.issuedCopies ?? copies.filter(c => c.status === 'issued').length;
                  const firstBarcode = copies[0]?.barcode || 'No Barcode';

                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors align-middle">
                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-11 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/40 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
                            <BookOpen size={18} className="text-purple-600 dark:text-purple-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 dark:text-white truncate max-w-[220px] sm:max-w-xs leading-snug">{b.title}</p>
                            <p className="text-[11px] text-slate-500 truncate max-w-[220px] sm:max-w-xs">{b.author} {b.publisher ? `• ${b.publisher}` : ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap font-medium">
                        {b.isbn}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {b.category || 'General'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="space-y-0.5 text-[11px] leading-tight">
                          <span className="font-bold text-slate-900 dark:text-white">{total} {total === 1 ? 'Copy' : 'Copies'}</span>
                          <div className="flex items-center gap-2 text-[10px] whitespace-nowrap font-medium">
                            <span className="text-emerald-600 dark:text-emerald-400">{avail} Available</span>
                            <span className="text-amber-600 dark:text-amber-400">{issued} Issued</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40 whitespace-nowrap font-bold tracking-tight">
                          {firstBarcode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {avail > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 whitespace-nowrap">
                            In Stock
                          </span>
                        ) : total > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 whitespace-nowrap">
                            All Issued
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 whitespace-nowrap">
                            No Copies
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => { setSelectedBook(b); setDetailTab('info'); }}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="View Book Details"
                          >
                            <Info size={15} />
                          </button>

                          {canUpdate && (
                            <button
                              onClick={() => { setAddCopyBookId(b.id); setShowAddCopyModal(true); setAddCopyError(''); }}
                              className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                              title="Add Physical Copy"
                            >
                              <Plus size={15} />
                            </button>
                          )}

                          {canScan && (
                            <button
                              onClick={() => handleOpenPrintModal(b)}
                              className="p-1.5 rounded-lg text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40"
                              title="Print Barcode Labels"
                            >
                              <Printer size={15} />
                            </button>
                          )}

                          {canUpdate && (
                            <button
                              onClick={() => openEditModal(b)}
                              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              title="Edit Metadata"
                            >
                              <Pencil size={15} />
                            </button>
                          )}

                          {canDelete && (
                            <button
                              onClick={() => handleArchiveBook(b.id)}
                              className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="Archive Book"
                            >
                              <Archive size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal 1: Add New Book */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen size={18} className="text-purple-600" /> Add Book to Tenant Catalog
              </h2>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-600 text-xs font-semibold">
                {saveError}
              </div>
            )}

            <form onSubmit={handleCreateBook} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ISBN *
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="9780134685991"
                      className="input-field py-2 text-xs flex-1"
                      value={newIsbn}
                      onChange={(e) => setNewIsbn(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={handleIsbnLookup}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 hover:bg-purple-200"
                    >
                      Lookup
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Book Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Effective Java 3rd Edition"
                    className="input-field py-2 text-xs"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Author(s) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Joshua Bloch"
                    className="input-field py-2 text-xs"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Publisher
                  </label>
                  <input
                    type="text"
                    placeholder="Addison-Wesley"
                    className="input-field py-2 text-xs"
                    value={newPublisher}
                    onChange={(e) => setNewPublisher(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    placeholder="Computer Science"
                    className="input-field py-2 text-xs"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subject / Topic
                  </label>
                  <input
                    type="text"
                    placeholder="Software Engineering"
                    className="input-field py-2 text-xs"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Publication Year
                  </label>
                  <input
                    type="number"
                    placeholder="2024"
                    className="input-field py-2 text-xs"
                    value={newPublishYear}
                    onChange={(e) => setNewPublishYear(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Number of Pages
                  </label>
                  <input
                    type="number"
                    placeholder="350"
                    className="input-field py-2 text-xs"
                    value={newPages}
                    onChange={(e) => setNewPages(e.target.value)}
                  />
                </div>
              </div>

              {/* Physical Copy Location Section */}
              <div className="border-t border-slate-100 dark:border-[#1e293b] pt-3 space-y-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Initial Physical Inventory Setup
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Number of Physical Copies
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      className="input-field py-2 text-xs"
                      value={newCopyCount}
                      onChange={(e) => setNewCopyCount(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Target Branch
                    </label>
                    <select
                      className="input-field py-2 text-xs"
                      value={newBranchId}
                      onChange={(e) => setNewBranchId(e.target.value)}
                    >
                      {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Target Shelf Location *
                    </label>
                    <select
                      className="input-field py-2 text-xs"
                      value={newShelfId}
                      onChange={(e) => {
                        setNewShelfId(e.target.value);
                        const chosen = availableShelves.find(s => s.id === e.target.value);
                        if (chosen) {
                          setNewBranchId(chosen.branchId);
                          setNewRack(`${chosen.floor} / Rack ${chosen.rackNumber} / Shelf ${chosen.code}`);
                        }
                      }}
                    >
                      <option value="">Select Shelf Location...</option>
                      {availableShelves.filter(s => s.status === 'active' && s.availableSpace > 0).map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.code}) — {s.branchName} ({s.availableSpace} spaces available)
                        </option>
                      ))}
                    </select>
                    {availableShelves.filter(s => s.status === 'active' && s.availableSpace > 0).length === 0 && (
                      <p className="text-[10px] text-amber-600 font-semibold mt-1">No active shelves available. Add a shelf in Library Management → Shelves.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1e293b]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50"
                >
                  {isSaving ? 'Adding Book...' : 'Save Book & Barcodes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Book Metadata */}
      {Boolean(editingBook) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Pencil size={18} className="text-purple-600" /> Edit Book Metadata
              </h2>
              <button onClick={() => setEditingBook(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold">
                {editError}
              </div>
            )}

            <form onSubmit={handleSaveEditBook} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Book Title *
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field py-2 text-xs"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    className="input-field py-2 text-xs"
                    value={editSubtitle}
                    onChange={(e) => setEditSubtitle(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Author / Creator *
                  </label>
                  <input
                    type="text"
                    required
                    className="input-field py-2 text-xs"
                    value={editAuthor}
                    onChange={(e) => setEditAuthor(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Publisher
                  </label>
                  <input
                    type="text"
                    className="input-field py-2 text-xs"
                    value={editPublisher}
                    onChange={(e) => setEditPublisher(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    type="text"
                    className="input-field py-2 text-xs"
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subject / Keywords
                  </label>
                  <input
                    type="text"
                    className="input-field py-2 text-xs"
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Edition
                  </label>
                  <input
                    type="text"
                    className="input-field py-2 text-xs"
                    value={editEdition}
                    onChange={(e) => setEditEdition(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Language
                  </label>
                  <input
                    type="text"
                    className="input-field py-2 text-xs"
                    value={editLanguage}
                    onChange={(e) => setEditLanguage(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Publication Year
                  </label>
                  <input
                    type="number"
                    className="input-field py-2 text-xs"
                    value={editPublishYear}
                    onChange={(e) => setEditPublishYear(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Number of Pages
                  </label>
                  <input
                    type="number"
                    className="input-field py-2 text-xs"
                    value={editPages}
                    onChange={(e) => setEditPages(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-field py-2 text-xs"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description / Synopsis
                </label>
                <textarea
                  rows={2}
                  className="input-field py-2 text-xs"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-[#1e293b]">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEditSaving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50"
                >
                  {isEditSaving ? 'Saving...' : 'Update Book Metadata'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Add Physical Copy */}
      {showAddCopyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus size={18} className="text-indigo-600" /> Add Physical Copies
              </h2>
              <button onClick={() => setShowAddCopyModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {addCopyError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs font-semibold">
                {addCopyError}
              </div>
            )}

            <form onSubmit={handleAddCopySubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Select Book Title
                </label>
                <select
                  required
                  className="input-field py-2 text-xs"
                  value={addCopyBookId}
                  onChange={(e) => setAddCopyBookId(e.target.value)}
                >
                  <option value="">Select book...</option>
                  {books.map(b => (
                    <option key={b.id} value={b.id}>{b.title} ({b.isbn})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Branch
                  </label>
                  <select
                    className="input-field py-2 text-xs"
                    value={addCopyBranchId}
                    onChange={(e) => setAddCopyBranchId(e.target.value)}
                  >
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Number of Copies
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    className="input-field py-2 text-xs"
                    value={addCopyCount}
                    onChange={(e) => setAddCopyCount(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Shelf Location *
                </label>
                <select
                  className="input-field py-2 text-xs"
                  value={addCopyShelfId}
                  onChange={(e) => {
                    setAddCopyShelfId(e.target.value);
                    const chosen = availableShelves.find(s => s.id === e.target.value);
                    if (chosen) {
                      setAddCopyBranchId(chosen.branchId);
                      setAddCopyRack(`${chosen.floor} / Rack ${chosen.rackNumber} / Shelf ${chosen.code}`);
                    }
                  }}
                >
                  <option value="">Select Shelf Location...</option>
                  {availableShelves.filter(s => s.status === 'active' && s.availableSpace > 0).map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code}) — {s.branchName} ({s.availableSpace} spaces available)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Optional Custom Barcode (Leave empty for auto)
                </label>
                <input
                  type="text"
                  placeholder="BAR-DEMO-991201"
                  className="input-field py-2 text-xs font-mono"
                  value={addCopyCustomBarcode}
                  onChange={(e) => setAddCopyCustomBarcode(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-[#1e293b]">
                <button
                  type="button"
                  onClick={() => setShowAddCopyModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddCopySaving}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
                >
                  {isAddCopySaving ? 'Adding Copy...' : 'Generate & Add Copies'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Book Details & Physical Copies Drawer */}
      {selectedBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen size={18} className="text-purple-600" /> {selectedBook.title}
                </h2>
                <p className="text-xs text-slate-500">ISBN: {selectedBook.isbn} • {selectedBook.author}</p>
              </div>
              <button onClick={() => setSelectedBook(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            {/* Sub-tabs */}
            <div className="flex border-b border-slate-200 dark:border-white/10 text-xs">
              <button
                onClick={() => setDetailTab('info')}
                className={`px-4 py-2 font-bold border-b-2 ${detailTab === 'info' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500'}`}
              >
                Metadata
              </button>
              <button
                onClick={() => setDetailTab('copies')}
                className={`px-4 py-2 font-bold border-b-2 ${detailTab === 'copies' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500'}`}
              >
                Physical Copies ({selectedBook.copies?.length || 0})
              </button>
              <button
                onClick={() => setDetailTab('barcode')}
                className={`px-4 py-2 font-bold border-b-2 ${detailTab === 'barcode' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500'}`}
              >
                Barcode Stickers
              </button>
            </div>

            {detailTab === 'info' && (
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-bold">Publisher</span>
                  <span className="text-slate-900 dark:text-white">{selectedBook.publisher || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Publication Year</span>
                  <span className="text-slate-900 dark:text-white">{selectedBook.publishYear || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Edition</span>
                  <span className="text-slate-900 dark:text-white">{selectedBook.edition || '1st Edition'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Language</span>
                  <span className="text-slate-900 dark:text-white">{selectedBook.language || 'English'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Category</span>
                  <span className="text-slate-900 dark:text-white">{selectedBook.category || 'General'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-bold">Pages</span>
                  <span className="text-slate-900 dark:text-white">{selectedBook.pages || 'N/A'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 block font-bold">Description</span>
                  <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">{selectedBook.description || 'No description recorded.'}</p>
                </div>
              </div>
            )}

            {detailTab === 'copies' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Copy Accession List</span>
                  {canUpdate && (
                    <button
                      onClick={() => { setAddCopyBookId(selectedBook.id); setShowAddCopyModal(true); }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 text-white hover:bg-purple-500"
                    >
                      + Add New Copy
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto border border-slate-200 dark:border-white/10 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="p-2.5">Barcode</th>
                        <th className="p-2.5">Copy #</th>
                        <th className="p-2.5">Rack Location</th>
                        <th className="p-2.5">Condition</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {(selectedBook.copies || []).map(c => (
                        <tr key={c.id}>
                          <td className="p-2.5 font-mono text-purple-600 dark:text-purple-400 font-bold">{c.barcode}</td>
                          <td className="p-2.5">Copy #{c.copyNumber || 1}</td>
                          <td className="p-2.5 text-slate-500">{c.rack || 'Unassigned'}</td>
                          <td className="p-2.5 capitalize">{c.condition || 'new'}</td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.status === 'available' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {c.status}
                            </span>
                          </td>
                          <td className="p-2.5 text-right">
                            <button
                              onClick={() => { setSelectedCopyForBarcode(c); setNewBarcodeVal(c.barcode); setShowReplaceBarcodeModal(true); }}
                              className="text-xs text-purple-600 hover:underline font-semibold"
                            >
                              Replace Barcode
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {detailTab === 'barcode' && (
              <div className="space-y-4">
                <p className="text-xs text-slate-500">Visual representation of barcode stickers for physical inventory tag scanning:</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(selectedBook.copies || []).map(c => (
                    <div key={c.id} className="p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white text-slate-900 space-y-2">
                      <div className="flex items-center justify-between border-b pb-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider">{activeTenant?.name || 'Library System'}</span>
                        <span className="text-[10px] font-bold text-slate-500">Copy #{c.copyNumber || 1}</span>
                      </div>
                      <p className="text-xs font-extrabold truncate">{selectedBook.title}</p>
                      
                      {/* Fake Barcode Lines SVG preview */}
                      <div className="py-2 flex flex-col items-center">
                        <div className="h-10 w-full flex items-center justify-center gap-1 bg-slate-900 p-2 rounded">
                          <Barcode size={32} className="text-white" />
                        </div>
                        <span className="font-mono text-xs font-bold mt-1 text-slate-900">{c.barcode}</span>
                      </div>

                      <div className="text-[9px] text-slate-500 flex justify-between">
                        <span>ISBN: {selectedBook.isbn}</span>
                        <span>{c.rack || 'Floor 1'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 4: Replace Barcode */}
      {showReplaceBarcodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Barcode size={16} className="text-purple-600" /> Replace Barcode Tag
              </h2>
              <button onClick={() => setShowReplaceBarcodeModal(false)} className="text-slate-400 hover:text-slate-600">
                <X size={16} />
              </button>
            </div>

            {replaceBarcodeError && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold">
                {replaceBarcodeError}
              </div>
            )}

            <form onSubmit={handleReplaceBarcodeSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  New Barcode Number *
                </label>
                <input
                  type="text"
                  required
                  className="input-field py-2 text-xs font-mono"
                  placeholder="BAR-NEW-881920"
                  value={newBarcodeVal}
                  onChange={(e) => setNewBarcodeVal(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReplaceBarcodeModal(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReplacingBarcode}
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500"
                >
                  {isReplacingBarcode ? 'Replacing...' : 'Save Barcode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 5: Barcode Label Print Modal */}
      <BarcodeSheetModal
        isOpen={showPrintModal}
        onClose={() => setShowPrintModal(false)}
        printCopies={printCopies}
        onPrint={handlePrintTrigger}
      />

      {/* Modal 6: CSV Bulk Import */}
      <BookCsvImportModal
        isOpen={showCsvModal}
        onClose={() => setShowCsvModal(false)}
        csvError={csvError}
        csvResult={csvResult}
        csvRows={csvRows}
        isImporting={isImporting}
        onFileChange={handleCsvFileChange}
        onExecuteImport={handleExecuteCsvImport}
      />
    </div>
  );
}