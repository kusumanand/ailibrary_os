'use client';
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { api, getAuthToken, getStoredUser, setActiveBranchHeader } from '../lib/api';

const BranchContext = createContext({
  branches: [],
  activeBranchId: '',
  activeBranch: null,
  isBranchLocked: false,
  setActiveBranchId: () => {},
  refetchBranches: async () => {},
  setBranchesList: () => {},
  isLoadingBranches: true
});

const STORAGE_KEY = 'ailibrary_active_branch';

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

      if (isScoped && assigned) {
        setActiveBranchIdState(assigned);
        setActiveBranchHeader(assigned);
        localStorage.setItem(STORAGE_KEY, assigned);
      } else {
        const stored = localStorage.getItem(STORAGE_KEY) || '';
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

    // Prevent branch switching for branch-locked roles
    if (isScoped && assigned) {
      setActiveBranchIdState(assigned);
      setActiveBranchHeader(assigned);
      if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, assigned);
      return;
    }

    const id = (branchId && branchId !== 'all') ? branchId : '';
    setActiveBranchIdState(id);
    setActiveBranchHeader(id);
    if (typeof window !== 'undefined') {
      if (id) {
        localStorage.setItem(STORAGE_KEY, id);
      } else {
        localStorage.setItem(STORAGE_KEY, 'all');
      }
    }
  }, []);

  const setBranchesList = useCallback((branchList) => {
    if (!Array.isArray(branchList)) return;
    setBranches(branchList);
  }, []);

  const refetchBranches = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;
    setIsLoadingBranches(true);
    try {
      const data = await api.get('/branches').catch(() => []);
      const branchList = Array.isArray(data) ? data : (data?.data || []);
      setBranches(branchList);
    } catch (err) {
      console.error('Failed to load branches into context:', err);
    } finally {
      setIsLoadingBranches(false);
    }
  }, []);

  useEffect(() => {
    refetchBranches();
  }, [refetchBranches]);

  // Re-check when auth token becomes available
  useEffect(() => {
    const interval = setInterval(() => {
      if (getAuthToken() && branches.length === 0) {
        refetchBranches();
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [branches.length, refetchBranches]);

  const activeBranch = useMemo(() => {
    if (!activeBranchId || activeBranchId === 'all') {
      return { id: '', name: 'All Branches Context', code: 'ALL' };
    }
    return branches.find(b => b.id === activeBranchId) || { id: activeBranchId, name: 'Active Branch', code: '' };
  }, [activeBranchId, branches]);

  const value = useMemo(() => ({
    branches,
    activeBranchId,
    activeBranch,
    isBranchLocked,
    setActiveBranchId,
    refetchBranches,
    setBranchesList,
    isLoadingBranches
  }), [branches, activeBranchId, activeBranch, isBranchLocked, setActiveBranchId, refetchBranches, setBranchesList, isLoadingBranches]);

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
