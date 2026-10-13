'use client';
import PlatformDashboard from '../platform/page';

/**
 * Super Admin Dashboard Route Facade
 * Delegates to PlatformDashboard to eliminate 900+ lines of duplicate code while preserving route compatibility.
 */
export default function SuperAdminDashboardPage() {
  return <PlatformDashboard />;
}
