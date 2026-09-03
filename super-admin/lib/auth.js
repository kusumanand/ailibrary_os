import { getStoredUser, clearAuth } from './api';

/**
 * Super Admin Auth Guard
 * Single Responsibility: Validates super_admin permissions and handles session teardown.
 */
export function isSuperAdmin(user) {
  if (!user) return false;
  return user.role === 'super_admin';
}

export function requireSuperAdminSession(router, onVerified) {
  const user = getStoredUser();
  if (!user) {
    router.replace('/login');
    return null;
  }
  if (!isSuperAdmin(user)) {
    clearAuth();
    router.replace('/login?error=unauthorized_role');
    return null;
  }
  if (onVerified) {
    onVerified(user);
  }
  return user;
}
