'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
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
import { api, getAuthToken, downloadCsv } from '../lib/api';
import { hasRolePermission } from '../lib/rbac-config';
import { useBranch } from '../context/BranchContext';
import { lookupExternalBook } from '../lib/externalBooks';
import BarcodeSheetModal from './books/BarcodeSheetModal';
import BookCsvImportModal from './books/BookCsvImportModal';
import BookCopyDrawer from './books/BookCopyDrawer';
import BookCatalogTable from './books/BookCatalogTable';
import BookCreateModal from './books/BookCreateModal';
import BookEditModal from './books/BookEditModal';
import BookAddCopyModal from './books/BookAddCopyModal';
import KpiCard from './ui/KpiCard';

export default function BooksModule({
  books = [],
  refetchBooks,
  onRefresh,
  activeTenant,
  activeTenantTier,
  activeRole,
  searchTerm = '',
  branches: propBranches = [],
  onNavigate = () => {}
}) {
  const { activeBranchId, branches: ctxBranches } = useBranch();
  const [dashboardStats, setDashboardStats] = useState(null);
  const [branches, setBranches] = useState(ctxBranches?.length ? ctxBranches : (propBranches || []));
  const [catalogBooks, setCatalogBooks] = useState(Array.isArray(books) ? books : (books?.data || []));
  const [isLoading, setIsLoading] = useState(!books || (Array.isArray(books) && books.length === 0));

  useEffect(() => {
    if (Array.isArray(books)) {
      setCatalogBooks(books);
      if (books.length > 0) {
        setIsLoading(false);
      }
    }
  }, [books]);

  const reloadBooks = useCallback(async () => {
    try {
      const res = await api.get('/books');
      const fetched = Array.isArray(res) ? res : (res?.data || []);
      setCatalogBooks(fetched);
    } catch (err) {
      console.warn('Failed to reload books directly, keeping existing catalog:', err.message);
    } finally {
      setIsLoading(false);
    }
    if (typeof refetchBooks === 'function') await refetchBooks();
    if (typeof onRefresh === 'function') await onRefresh();
  }, [refetchBooks, onRefresh]);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState(searchTerm || '');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedAvailability, setSelectedAvailability] = useState('');

  useEffect(() => {
    if (typeof searchTerm === 'string') {
      setSearchQuery(searchTerm);
    }
  }, [searchTerm]);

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
  const [newIsbn, setNewIsbn] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPublisher, setNewPublisher] = useState('');
  const [newPublishYear, setNewPublishYear] = useState('');
  const [newEdition, setNewEdition] = useState('');
  const [newLanguage, setNewLanguage] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newPages, setNewPages] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newBranchId, setNewBranchId] = useState('');
  const [newRack, setNewRack] = useState('');
  const [newCopyCount, setNewCopyCount] = useState(1);

  const [isSaving, setIsSaving] = useState(false);
  const [isLookupLoading, setIsLookupLoading] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState(null);
  const [lookupResult, setLookupResult] = useState(null);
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

  const loadDashboardData = useCallback(async () => {
    try {
      const [dash, brRes, hRes, sRes] = await Promise.all([
        api.get('/books/dashboard').catch(() => null),
        api.get('/branches').catch(() => []),
        api.get('/shelves/hierarchy').catch(() => []),
        api.get('/shelves').catch(() => [])
      ]);
      setDashboardStats(dash);
      const bList = brRes && brRes.length > 0 ? brRes : (propBranches || []);
      setBranches(bList);
      setHierarchy(hRes || []);
      setAvailableShelves(sRes || []);
      if (activeBranchId) {
        setNewBranchId(activeBranchId);
        setAddCopyBranchId(activeBranchId);
        setSelectedBranch(activeBranchId);
      } else if (bList && bList.length > 0) {
        setNewBranchId(bList[0].id);
        setAddCopyBranchId(bList[0].id);
        setSelectedBranch('');
      }
    } catch (err) {
      console.error('Failed to load book dashboard metrics:', err);
    }
  }, [activeBranchId, propBranches]);

  useEffect(() => {
    loadDashboardData();
    reloadBooks();
  }, [loadDashboardData, reloadBooks]);

  useEffect(() => {
    setSearchQuery(searchTerm);
  }, [searchTerm]);

  // Derived Filtered Books
  const safeBooks = Array.isArray(catalogBooks) ? catalogBooks : (Array.isArray(catalogBooks?.data) ? catalogBooks.data : []);
  const categoriesList = Array.from(new Set(safeBooks.map(b => b.category).filter(Boolean)));

  const effectiveBranch = selectedBranch || activeBranchId;

  const filteredBooks = safeBooks.filter(b => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q || 
      (b.title || '').toLowerCase().includes(q) ||
      (b.isbn || '').toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.publisher || '').toLowerCase().includes(q) ||
      (b.copies || []).some(c => (c.barcode || '').toLowerCase().includes(q));

    const matchesCategory = !selectedCategory || b.category === selectedCategory;
    const matchesBranch = !effectiveBranch || (b.copies || []).some(c => c.branchId === effectiveBranch);

    let matchesAvailability = true;
    if (selectedAvailability === 'available') matchesAvailability = (b.availableCopies || (b.copies || []).filter(c => c.status === 'available').length) > 0;
    if (selectedAvailability === 'issued') matchesAvailability = (b.issuedCopies || (b.copies || []).filter(c => c.status === 'issued').length) > 0;
    if (selectedAvailability === 'damaged') matchesAvailability = (b.damagedCopies || (b.copies || []).filter(c => c.status === 'damaged' || c.condition === 'damaged').length) > 0;

    return matchesSearch && matchesCategory && matchesBranch && matchesAvailability;
  });

  const totalCatalogBooks = dashboardStats?.totalBooks ?? safeBooks.length;
  const totalPhysicalCopies = dashboardStats?.totalCopies ?? safeBooks.reduce((acc, b) => acc + (b.copies?.length || 0), 0);
  const availableCopiesCount = dashboardStats?.availableCopies ?? safeBooks.reduce((acc, b) => acc + ((b.copies || []).filter(c => c.status === 'available').length), 0);
  const issuedCopiesCount = dashboardStats?.issuedCopies ?? safeBooks.reduce((acc, b) => acc + ((b.copies || []).filter(c => c.status === 'issued').length), 0);
  const overdueCopiesCount = dashboardStats?.overdueCopies ?? 0;
  const damagedCopiesCount = dashboardStats?.damagedCopies ?? safeBooks.reduce((acc, b) => acc + ((b.copies || []).filter(c => c.status === 'damaged' || c.condition === 'damaged').length), 0);

  // Reset Form helper
  const resetAddForm = () => {
    setNewIsbn('');
    setNewTitle('');
    setNewSubtitle('');
    setNewAuthor('');
    setNewPublisher('');
    setNewPublishYear('');
    setNewEdition('');
    setNewLanguage('');
    setNewCategory('');
    setNewSubject('');
    setNewPages('');
    setNewPrice('');
    setNewDescription('');
    setNewBranchId(activeBranchId || (branches[0]?.id || ''));
    setNewShelfId('');
    setNewRack('');
    setNewCopyCount(1);
    setSaveError('');
    setIsLookupLoading(false);
    setLookupFeedback(null);
    setLookupResult(null);
  };

  const resetAddCopyForm = (defaultBookId = '') => {
    setAddCopyBookId(defaultBookId || '');
    setAddCopyBranchId(activeBranchId || (branches[0]?.id || ''));
    setAddCopyShelfId('');
    setAddCopyRack('Floor 1 / Rack A-1 / Shelf 2');
    setAddCopyCondition('new');
    setAddCopyCount(1);
    setAddCopyCustomBarcode('');
    setAddCopyError('');
  };

  const resetCsvForm = () => {
    setCsvFile(null);
    setCsvRows([]);
    setCsvError('');
    setCsvResult(null);
  };

  const resetBarcodeForm = () => {
    setSelectedCopyForBarcode(null);
    setNewBarcodeVal('');
    setReplaceBarcodeError('');
  };

  // Pure External ISBN/Title Bibliographic Lookup (Google Books & Open Library ONLY)
  // NEVER searches or returns existing tenant account catalog records
  const handleIsbnLookup = async () => {
    const query = (newIsbn || '').trim();
    if (!query) {
      setLookupFeedback({ type: 'error', message: 'Please enter an ISBN or title to lookup.' });
      return;
    }

    setIsLookupLoading(true);
    setLookupFeedback(null);
    setLookupResult(null);
    setSaveError('');

    try {
      const extBook = await lookupExternalBook(query);

      if (extBook) {
        setLookupResult(extBook);
        setLookupFeedback({
          type: 'success',
          message: `Found external metadata via ${extBook.source}. Review below and click "Apply Details to Form".`
        });
      } else {
        setLookupResult(null);
        setLookupFeedback({
          type: 'info',
          message: `No external bibliographic records found for "${query}". You can fill details manually.`
        });
      }
    } catch (err) {
      console.error('External ISBN lookup error:', err);
      setLookupFeedback({
        type: 'error',
        message: 'External lookup service unavailable. Please enter details manually.'
      });
    } finally {
      setIsLookupLoading(false);
    }
  };

  // Explicit user confirmation to apply external lookup metadata
  const handleApplyLookup = (extBook) => {
    if (!extBook) return;
    if (extBook.isbn && !newIsbn) setNewIsbn(extBook.isbn);
    if (extBook.title) setNewTitle(extBook.title);
    if (extBook.subtitle) setNewSubtitle(extBook.subtitle);
    if (extBook.author) setNewAuthor(extBook.author);
    if (extBook.publisher) setNewPublisher(extBook.publisher);
    if (extBook.publishYear) setNewPublishYear(extBook.publishYear);
    if (extBook.edition) setNewEdition(extBook.edition);
    if (extBook.language) setNewLanguage(extBook.language);
    if (extBook.category) setNewCategory(extBook.category);
    if (extBook.subject) setNewSubject(extBook.subject);
    if (extBook.pages) setNewPages(extBook.pages);
    if (extBook.description) setNewDescription(extBook.description);

    setLookupResult(null);
    setLookupFeedback({
      type: 'success',
      message: 'External metadata applied to form successfully!'
    });
  };

  const handleDismissLookup = () => {
    setLookupResult(null);
    setLookupFeedback(null);
  };

  // Add Book Handler
  const handleCreateBook = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');
    setIsSaving(true);
    try {
      await api.post('/books', {
        isbn: newIsbn.trim(),
        title: newTitle.trim(),
        subtitle: newSubtitle.trim() || null,
        author: newAuthor.trim(),
        publisher: newPublisher.trim() || null,
        publishYear: parseInt(newPublishYear, 10) || null,
        edition: newEdition.trim() || null,
        language: newLanguage.trim() || null,
        category: newCategory.trim() || null,
        subject: newSubject.trim() || null,
        pages: parseInt(newPages, 10) || null,
        price: parseFloat(newPrice) || 0,
        description: newDescription.trim() || null,
        branchId: newBranchId || activeBranchId || null,
        shelfId: newShelfId || null,
        rack: newRack || null,
        count: parseInt(newCopyCount, 10) || 1
      });
      await reloadBooks();
      await loadDashboardData();
      resetAddForm();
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
        branchId: addCopyBranchId || activeBranchId || null,
        shelfId: addCopyShelfId || null,
        rack: addCopyRack,
        condition: addCopyCondition,
        count: parseInt(addCopyCount, 10) || 1,
        customBarcodes: addCopyCustomBarcode ? [addCopyCustomBarcode.trim()] : undefined
      });
      await reloadBooks();
      await loadDashboardData();
      if (selectedBook && selectedBook.id === addCopyBookId) {
        const updated = await api.get(`/books/${addCopyBookId}`).catch(() => null);
        if (updated) setSelectedBook(updated);
      }
      resetAddCopyForm();
      setShowAddCopyModal(false);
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
      await reloadBooks();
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
      await reloadBooks();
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
      // 1. Optimistically remove from catalog view immediately
      setCatalogBooks(prev => (Array.isArray(prev) ? prev.filter(b => b.id !== bookId) : []));
      if (selectedBook?.id === bookId) setSelectedBook(null);

      // 2. Perform backend archive
      await api.delete(`/books/${bookId}`);

      // 3. Sync live database state and dashboard metric numbers
      await reloadBooks();
      await loadDashboardData();
    } catch (err) {
      await reloadBooks();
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
      await reloadBooks();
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
      await downloadCsv('/books/export/csv', `tenant_book_catalog_${Date.now()}.csv`);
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
      const data = await api.post('/books/barcodes/print-data', { copyIds: targetCopyIds });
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
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard
          label="Total Books"
          value={totalCatalogBooks}
          subtitle="Catalog Titles"
          icon={BookOpen}
          color="text-purple-500"
        />
        <KpiCard
          label="Physical Copies"
          value={totalPhysicalCopies}
          subtitle="Total Items"
          icon={Layers}
          color="text-indigo-500"
        />
        <KpiCard
          label="Available"
          value={availableCopiesCount}
          subtitle="Ready to Issue"
          badge="In Stock"
          badgeColor="text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20"
          icon={CheckCircle2}
          color="text-emerald-500"
        />
        <KpiCard
          label="On Loan"
          value={issuedCopiesCount}
          subtitle="Active Loans"
          trend="Issued"
          icon={RefreshCw}
          color="text-amber-500"
        />
        <KpiCard
          label="Overdue"
          value={overdueCopiesCount}
          subtitle="Needs Attention"
          highlight={Boolean(overdueCopiesCount > 0)}
          badge={overdueCopiesCount > 0 ? 'Urgent' : 'Clear'}
          badgeColor={overdueCopiesCount > 0 ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20' : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'}
          icon={AlertTriangle}
          color="text-rose-500"
        />
        <KpiCard
          label="Damaged / Lost"
          value={damagedCopiesCount}
          subtitle="In Maintenance"
          icon={Archive}
          color="text-slate-400"
        />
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
          {activeRole !== 'member' && branches.length > 0 && (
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

      {/* Main Catalog Table (Extracted for strict SRP) */}
      <BookCatalogTable
        books={filteredBooks}
        isLoading={isLoading}
        searchQuery={searchQuery}
        selectedCategory={selectedCategory}
        selectedBranch={selectedBranch}
        canCreate={canCreate}
        canUpdate={canUpdate}
        canScan={canScan}
        canDelete={canDelete}
        activeRole={activeRole}
        onClearFilters={() => { setSearchQuery(''); setSelectedBranch(''); setSelectedCategory(''); setSelectedAvailability(''); }}
        onOpenAddModal={() => { resetAddForm(); setShowAddModal(true); }}
        onSelectBook={(b) => { setSelectedBook(b); setDetailTab('info'); }}
        onOpenAddCopy={(b) => { resetAddCopyForm(b?.id); setShowAddCopyModal(true); }}
        onOpenPrint={handleOpenPrintModal}
        onOpenEdit={openEditModal}
        onArchive={handleArchiveBook}
      />

      {/* Modal 1: Add New Book (Extracted for strict SRP) */}
      <BookCreateModal
        isOpen={showAddModal}
        onClose={() => { resetAddForm(); setShowAddModal(false); }}
        branches={branches}
        availableShelves={availableShelves}
        form={{
          isbn: newIsbn,
          title: newTitle,
          subtitle: newSubtitle,
          author: newAuthor,
          publisher: newPublisher,
          category: newCategory,
          subject: newSubject,
          edition: newEdition,
          language: newLanguage,
          publishYear: newPublishYear,
          pages: newPages,
          price: newPrice,
          description: newDescription,
          copyCount: newCopyCount,
          branchId: newBranchId,
          shelfId: newShelfId,
          rack: newRack
        }}
        setForm={(updated) => {
          if (updated.isbn !== undefined) setNewIsbn(updated.isbn);
          if (updated.title !== undefined) setNewTitle(updated.title);
          if (updated.subtitle !== undefined) setNewSubtitle(updated.subtitle);
          if (updated.author !== undefined) setNewAuthor(updated.author);
          if (updated.publisher !== undefined) setNewPublisher(updated.publisher);
          if (updated.category !== undefined) setNewCategory(updated.category);
          if (updated.subject !== undefined) setNewSubject(updated.subject);
          if (updated.edition !== undefined) setNewEdition(updated.edition);
          if (updated.language !== undefined) setNewLanguage(updated.language);
          if (updated.publishYear !== undefined) setNewPublishYear(updated.publishYear);
          if (updated.pages !== undefined) setNewPages(updated.pages);
          if (updated.price !== undefined) setNewPrice(updated.price);
          if (updated.description !== undefined) setNewDescription(updated.description);
          if (updated.copyCount !== undefined) setNewCopyCount(updated.copyCount);
          if (updated.branchId !== undefined) setNewBranchId(updated.branchId);
          if (updated.shelfId !== undefined) setNewShelfId(updated.shelfId);
          if (updated.rack !== undefined) setNewRack(updated.rack);
        }}
        onIsbnLookup={handleIsbnLookup}
        isSaving={isSaving}
        isLookupLoading={isLookupLoading}
        lookupFeedback={lookupFeedback}
        lookupResult={lookupResult}
        onApplyLookup={handleApplyLookup}
        onDismissLookup={handleDismissLookup}
        error={saveError}
        onSubmit={handleCreateBook}
      />

      {/* Modal: Edit Book Metadata (Extracted for strict SRP) */}
      <BookEditModal
        editingBook={editingBook}
        onClose={() => setEditingBook(null)}
        form={{
          title: editTitle,
          subtitle: editSubtitle,
          author: editAuthor,
          publisher: editPublisher,
          category: editCategory,
          subject: editSubject,
          edition: editEdition,
          language: editLanguage,
          publishYear: editPublishYear,
          pages: editPages,
          price: editPrice,
          description: editDescription
        }}
        setForm={(updated) => {
          if (updated.title !== undefined) setEditTitle(updated.title);
          if (updated.subtitle !== undefined) setEditSubtitle(updated.subtitle);
          if (updated.author !== undefined) setEditAuthor(updated.author);
          if (updated.publisher !== undefined) setEditPublisher(updated.publisher);
          if (updated.category !== undefined) setEditCategory(updated.category);
          if (updated.subject !== undefined) setEditSubject(updated.subject);
          if (updated.edition !== undefined) setEditEdition(updated.edition);
          if (updated.language !== undefined) setEditLanguage(updated.language);
          if (updated.publishYear !== undefined) setEditPublishYear(updated.publishYear);
          if (updated.pages !== undefined) setEditPages(updated.pages);
          if (updated.price !== undefined) setEditPrice(updated.price);
          if (updated.description !== undefined) setEditDescription(updated.description);
        }}
        isSaving={isEditSaving}
        error={editError}
        onSubmit={handleSaveEditBook}
      />

      {/* Modal 3: Book Details & Physical Copies Drawer */}
      <BookCopyDrawer
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        canUpdate={canUpdate}
        activeRole={activeRole}
        activeTenant={activeTenant}
        onOpenAddCopy={(bookId) => { resetAddCopyForm(bookId); setShowAddCopyModal(true); }}
        onOpenReplaceBarcode={(copy) => { setSelectedCopyForBarcode(copy); setNewBarcodeVal(copy.barcode); setShowReplaceBarcodeModal(true); }}
        onNavigate={onNavigate}
      />

      {/* Modal 2: Add Physical Copy (Extracted for strict SRP) */}
      <BookAddCopyModal
        isOpen={showAddCopyModal}
        onClose={() => { resetAddCopyForm(); setShowAddCopyModal(false); }}
        books={books}
        branches={branches}
        availableShelves={availableShelves}
        bookId={addCopyBookId}
        setBookId={setAddCopyBookId}
        branchId={addCopyBranchId}
        setBranchId={setAddCopyBranchId}
        shelfId={addCopyShelfId}
        setShelfId={setAddCopyShelfId}
        setRack={setAddCopyRack}
        count={addCopyCount}
        setCount={setAddCopyCount}
        customBarcode={addCopyCustomBarcode}
        setCustomBarcode={setAddCopyCustomBarcode}
        isSaving={isAddCopySaving}
        error={addCopyError}
        onSubmit={handleAddCopySubmit}
      />

      {/* Modal 4: Replace Barcode */}
      {showReplaceBarcodeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-sm max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] shrink-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Barcode size={16} className="text-purple-600" /> Replace Barcode Tag
              </h2>
              <button onClick={() => { resetBarcodeForm(); setShowReplaceBarcodeModal(false); }} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
                <X size={16} />
              </button>
            </div>

            <form id="replace-barcode-form" onSubmit={handleReplaceBarcodeSubmit} autoComplete="off" className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3">
              {replaceBarcodeError && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold">
                  {replaceBarcodeError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  New Barcode Number *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  className="input-field py-2 text-xs font-mono w-full"
                  placeholder="BAR-NEW-881920"
                  value={newBarcodeVal}
                  onChange={(e) => setNewBarcodeVal(e.target.value)}
                />
              </div>
            </form>

            <div className="px-6 py-4 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-[#1e293b] bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
              <button
                type="button"
                onClick={() => { resetBarcodeForm(); setShowReplaceBarcodeModal(false); }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="replace-barcode-form"
                disabled={isReplacingBarcode}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50 transition shadow-md"
              >
                {isReplacingBarcode ? 'Replacing...' : 'Save Barcode'}
              </button>
            </div>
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
        onClose={() => { resetCsvForm(); setShowCsvModal(false); }}
        csvError={csvError}
        csvResult={csvResult}
        csvRows={csvRows}
        isImporting={isImporting}
        onFileChange={handleCsvFileChange}
        onExecuteImport={handleExecuteCsvImport}
      />

      {/* Book Details & Copy Drawer with Member Hold / Reservation actions */}
      {selectedBook && (
        <BookCopyDrawer
          book={selectedBook}
          onClose={() => setSelectedBook(null)}
          canUpdate={canUpdate}
          activeRole={activeRole}
          activeTenant={activeTenant}
          onOpenAddCopy={(bookId) => { resetAddCopyForm(bookId); setShowAddCopyModal(true); }}
          onOpenReplaceBarcode={(copy) => { setSelectedCopyForBarcode(copy); setShowReplaceBarcodeModal(true); }}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}