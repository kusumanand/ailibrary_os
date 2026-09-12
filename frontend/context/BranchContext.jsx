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

  const currentUser = typeof window !== 'undefined' ? getStoredUser() : null;
  const isBranchScopedRole = currentUser && ['librarian', 'assistant_librarian'].includes(currentUser.role);
  const userAssignedBranch = currentUser?.branch_id || currentUser?.branchId || '';
  const isBranchLocked = Boolean(isBranchScopedRole && userAssignedBranch);

  // Initialize stored branch selection on client load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const user = getStoredUser();
      const isScoped = user && ['librarian', 'assistant_librarian'].includes(user.role);
      const assigned = user?.branch_id || user?.branchId || '';
      const storageKey = getTenantBranchKey(user);

      if (isScoped && assigned) {
        setActiveBranchIdState(assigned);
        setActiveBranchHeader(assigned);
        localStorage.setItem(storageKey, assigned);
      } else {
        const stored = localStorage.getItem(storageKey) || localStorage.getItem('ailibrary_active_branch') || '';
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
    const isScoped = user && ['librarian', 'assistant_librarian'].includes(user.role);
    const assigned = user?.branch_id || user?.branchId || '';
    const storageKey = getTenantBranchKey(user);

    // Prevent branch switching for branch-locked roles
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
      setBranches([]);
      setIsLoadingBranches(false);
      return;
    }
    setIsLoadingBranches(true);
    try {
      const data = await api.get('/branches').catch(() => []);
      const branchList = Array.isArray(data) ? data : (data?.data || []);
      setBranches(branchList);
    } catch (err) {
      setBranches([]);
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
    if (!activeBranchId || activeBranchId === 'all') {
      return { id: '', name: 'All Branches Context', code: 'ALL' };
    }
    return branches.find(b => b.id === activeBranchId) || { id: activeBranchId, name: 'Active Branch', code: '' };
  }, [activeBranchId, branches]);

  const isAllBranches = useMemo(() => {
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
