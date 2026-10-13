'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../lib/api';
import { hasRolePermission } from '../lib/rbac-config';
import { useBranch } from '../context/BranchContext';
import ShelfMetricsCards from './shelves/ShelfMetricsCards';
import ShelfFilterToolbar from './shelves/ShelfFilterToolbar';
import ShelfTable from './shelves/ShelfTable';
import ShelfFormModal from './shelves/ShelfFormModal';
import ShelfDrawer from './shelves/ShelfDrawer';
import ShelfMoveCopyModal from './shelves/ShelfMoveCopyModal';

/**
 * ShelvesModule
 * Single Responsibility: Coordinator orchestrating shelves data fetching, filters, dialog triggers, and relational actions.
 */
export default function ShelvesModule({ activeTenant, activeRole }) {
  const { activeBranchId } = useBranch();
  const [shelves, setShelves] = useState([]);
  const [branches, setBranches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [quickFilter, setQuickFilter] = useState('all'); // 'all' | 'active' | 'full' | 'available' | 'empty'

  // Modals & Drawers
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingShelf, setEditingShelf] = useState(null);
  const [selectedShelf, setSelectedShelf] = useState(null);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [movingCopy, setMovingCopy] = useState(null);

  // Form States — Add / Edit Shelf
  const [formBranchId, setFormBranchId] = useState('');
  const [formFloor, setFormFloor] = useState('Ground Floor');
  const [formSection, setFormSection] = useState('General');
  const [formRackNumber, setFormRackNumber] = useState('R-01');
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formCapacity, setFormCapacity] = useState(100);
  const [formStatus, setFormStatus] = useState('active');
  const [formDescription, setFormDescription] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // Form States — Move Copy
  const [targetShelfId, setTargetShelfId] = useState('');
  const [isMoving, setIsMoving] = useState(false);
  const [moveError, setMoveError] = useState('');

  const canCreate = hasRolePermission(activeRole, 'SHELF_CREATE') || hasRolePermission(activeRole, 'BRANCH_CREATE');
  const canUpdate = hasRolePermission(activeRole, 'SHELF_UPDATE') || hasRolePermission(activeRole, 'BRANCH_UPDATE');
  const canDelete = hasRolePermission(activeRole, 'SHELF_DELETE') || hasRolePermission(activeRole, 'BRANCH_DELETE');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [sData, bData] = await Promise.all([
        api.get('/shelves').catch(() => null),
        api.get('/branches').catch(() => null)
      ]);
      if (sData !== null) setShelves(Array.isArray(sData) ? sData : (sData?.data || []));
      if (bData !== null) setBranches(Array.isArray(bData) ? bData : (bData?.data || []));
      if (activeBranchId) {
        setFormBranchId(activeBranchId);
        setSelectedBranch(activeBranchId);
      } else if (bData && bData.length > 0) {
        setFormBranchId(prev => prev || bData[0].id);
      }
    } catch (err) {
      console.error('Failed to load shelves:', err);
      setErrorMessage(err.message || 'Could not load library shelves');
    } finally {
      setIsLoading(false);
    }
  }, [activeBranchId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filtered Shelves
  const effectiveBranch = selectedBranch;
  const filteredShelves = shelves.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (s.name || '').toLowerCase().includes(q) ||
      (s.code || '').toLowerCase().includes(q) ||
      (s.floor || '').toLowerCase().includes(q) ||
      (s.section || '').toLowerCase().includes(q) ||
      (s.rackNumber || '').toLowerCase().includes(q) ||
      (s.branchName || '').toLowerCase().includes(q);

    const matchesBranch = !effectiveBranch || s.branchId === effectiveBranch;

    let matchesQuick = true;
    if (quickFilter === 'active') matchesQuick = s.status === 'active';
    if (quickFilter === 'full') matchesQuick = s.status === 'full' || s.availableSpace === 0;
    if (quickFilter === 'available') matchesQuick = s.availableSpace > 0 && s.status === 'active';
    if (quickFilter === 'empty') matchesQuick = s.occupiedCopies === 0;

    return matchesSearch && matchesBranch && matchesQuick;
  });

  // Summary Metrics
  const totalShelvesCount = shelves.length;
  const activeShelvesCount = shelves.filter((s) => s.status === 'active').length;
  const fullShelvesCount = shelves.filter((s) => s.status === 'full' || s.availableSpace === 0).length;
  const totalCapacitySum = shelves.reduce((acc, s) => acc + (s.capacity || 0), 0);
  const totalOccupiedSum = shelves.reduce((acc, s) => acc + (s.occupiedCopies || 0), 0);
  const totalAvailableSpaceSum = shelves.reduce((acc, s) => acc + (s.availableSpace || 0), 0);

  // Auto Code Generator
  const handleAutoCodeGenerate = () => {
    const floorCode = formFloor.replace(/[^a-zA-Z0-9]/g, '').substring(0, 2).toUpperCase() || 'GF';
    const rackCode = formRackNumber.replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase() || 'R01';
    const rand = Math.floor(10 + Math.random() * 90);
    setFormCode(`SH-${floorCode}-${rackCode}-${rand}`);
  };

  // Open Edit Modal
  const openEditShelfModal = (shelf) => {
    setEditingShelf(shelf);
    setFormName(shelf.name || '');
    setFormCode(shelf.code || '');
    setFormCapacity(shelf.capacity || 100);
    setFormStatus(shelf.status || 'active');
    setFormDescription(shelf.description || '');
    setFormError('');
  };

  const resetAddShelfForm = () => {
    setFormBranchId(activeBranchId || (branches[0]?.id || ''));
    setFormFloor('Ground Floor');
    setFormSection('General Stack');
    setFormRackNumber('Rack A-1');
    setFormName('');
    setFormCode('');
    setFormCapacity(100);
    setFormStatus('active');
    setFormDescription('');
    setFormError('');
  };

  // Create Shelf
  const handleCreateShelf = async (e) => {
    e.preventDefault();
    setFormError('');
    setIsSaving(true);
    try {
      await api.post('/shelves', {
        branchId: formBranchId || activeBranchId || null,
        floor: formFloor,
        section: formSection,
        rackNumber: formRackNumber,
        name: formName,
        code: formCode,
        capacity: parseInt(formCapacity, 10),
        status: formStatus,
        description: formDescription || null
      });

      resetAddShelfForm();
      setShowAddModal(false);
      await loadData();
    } catch (err) {
      setFormError(err.message || 'Failed to create shelf');
    } finally {
      setIsSaving(false);
    }
  };

  // Save Edit Shelf
  const handleSaveEditShelf = async (e) => {
    e.preventDefault();
    if (!editingShelf) return;
    setFormError('');
    setIsSaving(true);
    try {
      await api.put(`/shelves/${editingShelf.id}`, {
        name: formName,
        code: formCode,
        capacity: parseInt(formCapacity, 10),
        status: formStatus
      });

      setEditingShelf(null);
      await loadData();
      if (selectedShelf && selectedShelf.id === editingShelf.id) {
        const updated = await api.get(`/shelves/${editingShelf.id}`).catch(() => null);
        if (updated) setSelectedShelf(updated);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to update shelf');
    } finally {
      setIsSaving(false);
    }
  };

  // Deactivate Shelf
  const handleDeactivateShelf = async (shelfId) => {
    if (!window.confirm('Are you sure you want to deactivate this shelf? It will no longer accept new books.')) return;
    try {
      await api.del(`/shelves/${shelfId}`);
      await loadData();
      if (selectedShelf && selectedShelf.id === shelfId) {
        setSelectedShelf(null);
      }
    } catch (err) {
      alert(err.message || 'Failed to deactivate shelf');
    }
  };

  // View Shelf Details & Copies
  const handleViewShelf = async (shelfId) => {
    try {
      const data = await api.get(`/shelves/${shelfId}`);
      setSelectedShelf(data);
    } catch (err) {
      alert(err.message || 'Failed to fetch shelf details');
    }
  };

  // Move Copy Submit
  const handleMoveCopySubmit = async (e) => {
    e.preventDefault();
    if (!movingCopy || !targetShelfId) return;
    setMoveError('');
    setIsMoving(true);
    try {
      await api.post('/shelves/move-copy', {
        copyId: movingCopy.copyId,
        targetShelfId
      });

      setShowMoveModal(false);
      setMovingCopy(null);
      await loadData();
      if (selectedShelf) {
        const updated = await api.get(`/shelves/${selectedShelf.id}`).catch(() => null);
        if (updated) setSelectedShelf(updated);
      }
    } catch (err) {
      setMoveError(err.message || 'Failed to move book copy');
    } finally {
      setIsMoving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Metric Summary Cards */}
      <ShelfMetricsCards
        canCreate={canCreate}
        onOpenAddModal={() => {
          resetAddShelfForm();
          setShowAddModal(true);
        }}
        totalShelvesCount={totalShelvesCount}
        activeShelvesCount={activeShelvesCount}
        fullShelvesCount={fullShelvesCount}
        totalCapacitySum={totalCapacitySum}
        totalOccupiedSum={totalOccupiedSum}
        totalAvailableSpaceSum={totalAvailableSpaceSum}
      />

      {/* Toolbar & Filters */}
      <ShelfFilterToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        branches={branches}
        selectedBranch={selectedBranch}
        setSelectedBranch={setSelectedBranch}
        quickFilter={quickFilter}
        setQuickFilter={setQuickFilter}
      />

      {/* Main Shelves Table */}
      <ShelfTable
        filteredShelves={filteredShelves}
        isLoading={isLoading}
        searchQuery={searchQuery}
        selectedBranch={selectedBranch}
        quickFilter={quickFilter}
        canCreate={canCreate}
        canUpdate={canUpdate}
        canDelete={canDelete}
        onOpenAddModal={() => {
          resetAddShelfForm();
          setShowAddModal(true);
        }}
        onViewShelf={handleViewShelf}
        onEditShelf={openEditShelfModal}
        onDeactivateShelf={handleDeactivateShelf}
      />

      {/* Add Shelf Modal */}
      <ShelfFormModal
        isOpen={showAddModal}
        isEdit={false}
        branches={branches}
        formBranchId={formBranchId}
        setFormBranchId={setFormBranchId}
        formFloor={formFloor}
        setFormFloor={setFormFloor}
        formSection={formSection}
        setFormSection={setFormSection}
        formRackNumber={formRackNumber}
        setFormRackNumber={setFormRackNumber}
        formName={formName}
        setFormName={setFormName}
        formCode={formCode}
        setFormCode={setFormCode}
        formCapacity={formCapacity}
        setFormCapacity={setFormCapacity}
        formStatus={formStatus}
        setFormStatus={setFormStatus}
        formDescription={formDescription}
        setFormDescription={setFormDescription}
        formError={formError}
        isSaving={isSaving}
        onAutoCodeGenerate={handleAutoCodeGenerate}
        onSubmit={handleCreateShelf}
        onClose={() => { resetAddShelfForm(); setShowAddModal(false); }}
      />

      {/* Edit Shelf Modal */}
      <ShelfFormModal
        isOpen={Boolean(editingShelf)}
        isEdit={true}
        editingShelf={editingShelf}
        formName={formName}
        setFormName={setFormName}
        formCode={formCode}
        setFormCode={setFormCode}
        formCapacity={formCapacity}
        setFormCapacity={setFormCapacity}
        formStatus={formStatus}
        setFormStatus={setFormStatus}
        formError={formError}
        isSaving={isSaving}
        onSubmit={handleSaveEditShelf}
        onClose={() => setEditingShelf(null)}
      />

      {/* Shelf Details & Assigned Books Drawer */}
      <ShelfDrawer
        selectedShelf={selectedShelf}
        onClose={() => setSelectedShelf(null)}
        onStartMoveCopy={(copy) => {
          setMovingCopy(copy);
          setTargetShelfId('');
          setMoveError('');
          setShowMoveModal(true);
        }}
      />

      {/* Move Book Copy to New Shelf Modal */}
      <ShelfMoveCopyModal
        isOpen={showMoveModal && Boolean(movingCopy)}
        movingCopy={movingCopy}
        targetShelfId={targetShelfId}
        setTargetShelfId={setTargetShelfId}
        shelves={shelves}
        moveError={moveError}
        isMoving={isMoving}
        onSubmit={handleMoveCopySubmit}
        onClose={() => { setMovingCopy(null); setTargetShelfId(''); setMoveError(''); setShowMoveModal(false); }}
      />
    </div>
  );
}
