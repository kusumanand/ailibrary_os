'use client';
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { api, getAuthToken, getStoredUser, setActiveBranchHeader } from '../lib/api';

const BranchContext = createContext({
  branches: [],
  activeBranchId: '',
  activeBranch: null,
  activeBranchName: 'All Branches Context',
  isAllBranches: true,
  isBranchLocked: false,
  setActiveBranchId: () => {},
  refetchBranches: async () => {},
  setBranchesList: () => {},
  isLoadingBranches: true
});

function getTenantBranchKey(user) {
  const u = user || (typeof window !== 'undefined' ? getStoredUser() : null);
  const tenantId = u?.tenant_id || u?.tenantId;
  return tenantId ? `ailibrary_active_branch_${tenantId}` : 'ailibrary_active_branch';
}

export function BranchProvider({ children }) {
  const [branches, setBranches] = useState([]);
  const [activeBranchId, setActiveBranchIdState] = useState('');
  const [isLoadingBranches, setIsLoadingBranches] = useState(true);

  const [currentUser, setCurrentUser] = useState(null);
  const isMember = currentUser?.role === 'member';
  const isBranchScopedStaff = currentUser && ['librarian', 'assistant_librarian'].includes(currentUser.role);
  const isBranchScopedRole = Boolean(isMember || isBranchScopedStaff);
  const userAssignedBranch = currentUser?.branch_id || currentUser?.branchId || '';
  const isBranchLocked = Boolean(isBranchScopedRole && userAssignedBranch);

  // Initialize stored branch selection on client load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const user = getStoredUser();
      setCurrentUser(user);
      const isScoped = user && ['librarian', 'assistant_librarian', 'member'].includes(user.role);
      const assigned = user?.branch_id || user?.branchId || '';
      const storageKey = getTenantBranchKey(user);

      // Clean up legacy un-scoped key to avoid cross-tenant branch pollution
      localStorage.removeItem('ailibrary_active_branch');

      if (isScoped && assigned) {
        setActiveBranchIdState(assigned);
        setActiveBranchHeader(assigned);
        localStorage.setItem(storageKey, assigned);
      } else {
        const stored = localStorage.getItem(storageKey) || '';
        if (stored && stored !== 'all') {
          setActiveBranchIdState(stored);
          setActiveBranchHeader(stored);
        } else {
          setActiveBranchIdState('');
          setActiveBranchHeader('');
        }
      }
    }
  }, []);

  const setActiveBranchId = useCallback((branchId) => {
    const user = getStoredUser();
    const isScoped = user && ['librarian', 'assistant_librarian', 'member'].includes(user.role);
    const assigned = user?.branch_id || user?.branchId || '';
    const storageKey = getTenantBranchKey(user);

    // Prevent branch switching for branch-locked roles (Members, Librarians, Assistant Librarians)
    if (isScoped && assigned) {
      setActiveBranchIdState(assigned);
      setActiveBranchHeader(assigned);
      if (typeof window !== 'undefined') localStorage.setItem(storageKey, assigned);
      return;
    }

    const id = (branchId && branchId !== 'all') ? branchId : '';
    setActiveBranchIdState(id);
    setActiveBranchHeader(id);
    if (typeof window !== 'undefined') {
      if (id) {
        localStorage.setItem(storageKey, id);
      } else {
        localStorage.setItem(storageKey, 'all');
      }
    }
  }, []);

  const setBranchesList = useCallback((branchList) => {
    if (!Array.isArray(branchList)) return;
    setBranches(branchList);
  }, []);

  const refetchBranches = useCallback(async () => {
    const token = getAuthToken();
    const user = getStoredUser();
    if (!token || !user) {
      setBranches([]);
      setIsLoadingBranches(false);
      return;
    }
    // Only staff, librarian, and admin roles query internal /branches
    if (user.role === 'member' || user.role === 'guest') {
      const assignedId = user.branch_id || user.branchId || '';
      const assignedName = user.branch_name || user.branchName || 'Assigned Branch';
      const assignedCode = user.branch_code || user.branchCode || '';
      if (assignedId) {
        setBranches([{ id: assignedId, name: assignedName, code: assignedCode }]);
      } else {
        setBranches([]);
      }
      setIsLoadingBranches(false);
      return;
    }
    setIsLoadingBranches(true);
    try {
      const data = await api.get('/branches', { noCache: true });
      const branchList = Array.isArray(data) ? data : (data?.data || []);
      setBranches(branchList);

      // Validate active branch against real branches for this tenant
      setActiveBranchIdState(currId => {
        if (!currId || currId === 'all') return '';
        const exists = branchList.some(b => b.id === currId);
        if (!exists) {
          console.warn(`Active branch ${currId} does not exist in current tenant branches. Resetting to all branches.`);
          setActiveBranchHeader('');
          const storageKey = getTenantBranchKey(user);
          if (typeof window !== 'undefined') localStorage.removeItem(storageKey);
          return '';
        }
        return currId;
      });
    } catch (err) {
      // Do not clear existing branches on background fetch error
      console.warn('Background branch refetch failed, keeping existing branch list:', err.message);
    } finally {
      setIsLoadingBranches(false);
    }
  }, []);

  useEffect(() => {
    refetchBranches();
    const handleStorage = (e) => {
      if (e.key === 'ailibrary_auth') {
        refetchBranches();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [refetchBranches]);

  const activeBranch = useMemo(() => {
    const user = typeof window !== 'undefined' ? getStoredUser() : null;
    const isMem = user && user.role === 'member';
    const assignedName = user?.branch_name || user?.branchName || '';

    if (!activeBranchId || activeBranchId === 'all') {
      if (isMem) {
        return { id: user?.branch_id || user?.branchId || '', name: assignedName || 'Assigned Branch', code: user?.branch_code || user?.branchCode || '' };
      }
      return { id: '', name: 'All Branches Context', code: 'ALL' };
    }
    const found = branches.find(b => b.id === activeBranchId);
    if (found) return found;
    return { id: activeBranchId, name: assignedName || 'Assigned Branch', code: user?.branch_code || user?.branchCode || '' };
  }, [activeBranchId, branches]);

  const isAllBranches = useMemo(() => {
    const user = typeof window !== 'undefined' ? getStoredUser() : null;
    if (user && user.role === 'member') return false;
    return !activeBranchId || activeBranchId === 'all';
  }, [activeBranchId]);

  const activeBranchName = useMemo(() => {
    if (isAllBranches) return 'All Branches Context';
    return activeBranch?.name || 'Active Branch';
  }, [isAllBranches, activeBranch]);

  const value = useMemo(() => ({
    branches,
    activeBranchId,
    activeBranch,
    activeBranchName,
    isAllBranches,
    isBranchLocked,
    setActiveBranchId,
    refetchBranches,
    setBranchesList,
    isLoadingBranches
  }), [branches, activeBranchId, activeBranch, activeBranchName, isAllBranches, isBranchLocked, setActiveBranchId, refetchBranches, setBranchesList, isLoadingBranches]);

  return (
    <BranchContext.Provider value={value}>
      {children}
    </BranchContext.Provider>
  );
}

export function useBranch() {
  const context = useContext(BranchContext);
  if (!context) {
    throw new Error('useBranch must be used within a BranchProvider');
  }
  return context;
}
