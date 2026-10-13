'use client';
import React from 'react';
import {
  Users,
  BookOpen,
  Layers,
  RotateCcw,
  AlertTriangle,
  UserCog,
  UserCheck,
  IndianRupee,
  Clock
} from 'lucide-react';
import KpiCard from '../ui/KpiCard';

const number = (v) => Number(v || 0).toLocaleString();
const formatRupee = (v) => {
  const n = Number(v || 0);
  return '₹' + n.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  });
};

export default function DashboardKpiCards({
  overview = {},
  navigate,
  activeRole = '',
  user = null,
  loading = false,
  error = null
}) {
  const normRole = (activeRole || user?.role || 'tenant_admin').toLowerCase();
  const isAssistantLibrarian = normRole === 'assistant_librarian';
  const isLibrarian = normRole === 'librarian';
  const isStaffWithoutAdmin = isAssistantLibrarian || isLibrarian;

  if (loading && !overview?.totalMembers && overview?.totalMembers !== 0) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl skeleton-shimmer" />
        ))}
      </div>
    );
  }

  const o = overview || {};
  const totalRevenue = Number(o.totalRevenue || (Number(o.collectedFines || 0) + Number(o.membershipRevenue || 0)));

  if (isAssistantLibrarian) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5 sm:gap-4">
        {/* 1. Total Books / Copies */}
        <KpiCard
          label="Total Books"
          value={number(o.totalBooks)}
          subtitle={`${number(o.totalCopies)} physical copies`}
          badge={`${number(o.totalCopies)} Copies`}
          badgeColor="text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border-indigo-500/20"
          icon={BookOpen}
          color="text-indigo-500"
          onClick={() => navigate('books')}
        />

        {/* 2. Books Issued Today */}
        <KpiCard
          label="Issued Today"
          value={number(o.booksIssuedToday || 0)}
          subtitle={`${number(o.booksIssued || o.activeLoans)} active loans`}
          badge={o.booksIssuedToday > 0 ? `+${number(o.booksIssuedToday)}` : '0 Today'}
          badgeColor="text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/20"
          icon={RotateCcw}
          color="text-purple-500"
          onClick={() => navigate('circulation')}
        />

        {/* 3. Books Returned Today */}
        <KpiCard
          label="Returned Today"
          value={number(o.booksReturnedToday || 0)}
          subtitle="Processed at branch"
          badge={o.booksReturnedToday > 0 ? `${number(o.booksReturnedToday)}` : '0 Returned'}
          badgeColor="text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20"
          icon={Layers}
          color="text-emerald-500"
          onClick={() => navigate('circulation')}
        />

        {/* 4. Overdue Books */}
        <KpiCard
          label="Overdue Books"
          value={number(o.overdueBooks)}
          subtitle={o.overdueBooks > 0 ? "Action required" : "All loans on time"}
          highlight={Boolean(o.overdueBooks > 0)}
          badge={o.overdueBooks > 0 ? `${number(o.overdueBooks)} Late` : 'On Time'}
          badgeColor={o.overdueBooks > 0 ? 'text-rose-700 dark:text-rose-300 bg-rose-500/15 border-rose-500/30' : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20'}
          icon={AlertTriangle}
          color="text-rose-500"
          onClick={() => navigate('circulation')}
        />

        {/* 5. Pending Holds / Reservations */}
        <KpiCard
          label="Holds & Queue"
          value={number(o.reservations)}
          subtitle="Counter pickup queue"
          badge={o.reservations > 0 ? `${number(o.reservations)} In Queue` : 'Empty'}
          badgeColor="text-pink-700 dark:text-pink-300 bg-pink-500/10 border-pink-500/20"
          icon={Clock}
          color="text-pink-500"
          onClick={() => navigate('circulation')}
        />

        {/* 6. Active Members */}
        <KpiCard
          label="Active Members"
          value={number(o.activeMembers)}
          subtitle={`Out of ${number(o.totalMembers)} members`}
          badge={`${number(o.activeMembers)} Active`}
          badgeColor="text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/20"
          icon={Users}
          color="text-cyan-500"
          onClick={() => navigate('members')}
        />
      </div>
    );
  }

  if (isLibrarian) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
        {/* Collection Section */}
        {/* 1. Total Books */}
        <KpiCard
          label="Total Books"
          value={number(o.totalBooks)}
          subtitle="Unique catalog titles"
          badge={`${number(o.totalBooks)} Titles`}
          badgeColor="text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border-indigo-500/20"
          icon={BookOpen}
          color="text-indigo-500"
          onClick={() => navigate('books')}
        />

        {/* 2. Total Physical Copies */}
        <KpiCard
          label="Physical Copies"
          value={number(o.totalCopies)}
          subtitle="Total branch stock"
          badge={`${number(o.totalCopies)} Copies`}
          badgeColor="text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20"
          icon={Layers}
          color="text-sky-500"
          onClick={() => navigate('shelves')}
        />

        {/* 3. Available Copies */}
        <KpiCard
          label="Available Copies"
          value={number(o.availableBooks || o.availableCopies)}
          subtitle="Ready for issue"
          badge={`${number(o.availableBooks || o.availableCopies)} In Shelf`}
          badgeColor="text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20"
          icon={BookOpen}
          color="text-emerald-500"
          onClick={() => navigate('books')}
        />

        {/* 4. Issued Copies */}
        <KpiCard
          label="Issued Copies"
          value={number(o.booksIssued || o.activeLoans)}
          subtitle="Active patron loans"
          badge={o.booksIssued > 0 ? `${number(o.booksIssued)} Checked Out` : '0 Loans'}
          badgeColor="text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/20"
          icon={RotateCcw}
          color="text-purple-500"
          onClick={() => navigate('circulation')}
        />

        {/* Circulation Section */}
        {/* 5. Issued Today */}
        <KpiCard
          label="Issued Today"
          value={number(o.booksIssuedToday || 0)}
          subtitle="Processed today"
          badge={o.booksIssuedToday > 0 ? `+${number(o.booksIssuedToday)} Today` : '0 Today'}
          badgeColor="text-violet-700 dark:text-violet-300 bg-violet-500/10 border-violet-500/20"
          icon={RotateCcw}
          color="text-violet-500"
          onClick={() => navigate('circulation')}
        />

        {/* 6. Returned Today */}
        <KpiCard
          label="Returned Today"
          value={number(o.booksReturnedToday || 0)}
          subtitle="Restocked today"
          badge={o.booksReturnedToday > 0 ? `${number(o.booksReturnedToday)} Today` : '0 Returned'}
          badgeColor="text-teal-700 dark:text-teal-300 bg-teal-500/10 border-teal-500/20"
          icon={Layers}
          color="text-teal-500"
          onClick={() => navigate('circulation')}
        />

        {/* 7. Overdue Books */}
        <KpiCard
          label="Overdue Books"
          value={number(o.overdueBooks)}
          subtitle={o.overdueBooks > 0 ? "Action required" : "All loans on time"}
          highlight={Boolean(o.overdueBooks > 0)}
          badge={o.overdueBooks > 0 ? `${number(o.overdueBooks)} Late` : 'On Time'}
          badgeColor={o.overdueBooks > 0 ? 'text-rose-700 dark:text-rose-300 bg-rose-500/15 border-rose-500/30' : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20'}
          icon={AlertTriangle}
          color="text-rose-500"
          onClick={() => navigate('circulation')}
        />

        {/* Members Section */}
        {/* 8. Active Members */}
        <KpiCard
          label="Active Members"
          value={number(o.activeMembers)}
          subtitle={`Out of ${number(o.totalMembers)} enrolled`}
          badge={`${number(o.activeMembers)} Active`}
          badgeColor="text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/20"
          icon={Users}
          color="text-cyan-500"
          onClick={() => navigate('members')}
        />

        {/* 9. New Members */}
        <KpiCard
          label="New Members"
          value={number(o.newMembersThisMonth || 0)}
          subtitle={o.newMembersToday > 0 ? `+${number(o.newMembersToday)} today` : 'This month'}
          badge={o.newMembersThisMonth > 0 ? `+${number(o.newMembersThisMonth)} Month` : '0 New'}
          badgeColor="text-blue-700 dark:text-blue-300 bg-blue-500/10 border-blue-500/20"
          icon={Users}
          color="text-blue-500"
          onClick={() => navigate('members')}
        />

        {/* Reservations Section */}
        {/* 10. Pending Holds / Reservations */}
        <KpiCard
          label="Holds & Queue"
          value={number(o.reservations)}
          subtitle="Counter pickup queue"
          badge={o.reservations > 0 ? `${number(o.reservations)} Pending` : 'Queue Empty'}
          badgeColor="text-pink-700 dark:text-pink-300 bg-pink-500/10 border-pink-500/20"
          icon={Clock}
          color="text-pink-500"
          onClick={() => navigate('circulation')}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
      {/* 1. Total Members */}
      <KpiCard
        label="Total Members"
        value={number(o.totalMembers)}
        subtitle={`${number(o.activeMembers)} active`}
        badge={o.activeMembers > 0 ? `${number(o.activeMembers)} Active` : undefined}
        badgeColor="text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/20"
        icon={Users}
        color="text-cyan-500"
        onClick={() => navigate('members')}
      />

      {/* 2. Total Books (Titles) */}
      <KpiCard
        label="Total Books"
        value={number(o.totalBooks)}
        subtitle={`${number(o.availableBooks)} available`}
        badge={o.availableBooks > 0 ? `${number(o.availableBooks)} In Shelf` : undefined}
        badgeColor="text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border-indigo-500/20"
        icon={BookOpen}
        color="text-indigo-500"
        onClick={() => navigate('books')}
      />

      {/* 3. Physical Book Copies */}
      <KpiCard
        label="Physical Copies"
        value={number(o.totalCopies)}
        subtitle={`${number(o.availableBooks)} on shelves`}
        badge={`${number(o.totalCopies)} Total`}
        badgeColor="text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20"
        icon={Layers}
        color="text-emerald-500"
        onClick={() => navigate(isLibrarian ? 'shelves' : 'books')}
      />

      {/* 4. Issued Books */}
      <KpiCard
        label="Issued Books"
        value={number(o.booksIssued)}
        subtitle="Active borrower loans"
        badge={o.booksIssued > 0 ? `${number(o.booksIssued)} Checked Out` : '0 Loans'}
        badgeColor="text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/20"
        icon={RotateCcw}
        color="text-purple-500"
        onClick={() => navigate('circulation')}
      />

      {/* 5. Overdue Books */}
      <KpiCard
        label="Overdue Books"
        value={number(o.overdueBooks)}
        subtitle={o.overdueBooks > 0 ? "Action required" : "On schedule"}
        highlight={Boolean(o.overdueBooks > 0)}
        badge={o.overdueBooks > 0 ? `${number(o.overdueBooks)} Late` : 'All On Time'}
        badgeColor={o.overdueBooks > 0 ? 'text-rose-700 dark:text-rose-300 bg-rose-500/15 border-rose-500/30' : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20'}
        icon={AlertTriangle}
        color="text-rose-500"
        onClick={() => navigate('circulation')}
      />

      {/* 6. Staff for Admin OR Holds & Queue for Librarians */}
      {isStaffWithoutAdmin ? (
        <KpiCard
          label="Holds & Queue"
          value={number(o.reservations)}
          subtitle="Counter pickup queue"
          badge={o.reservations > 0 ? `${number(o.reservations)} Pending` : 'Queue Empty'}
          badgeColor="text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/20"
          icon={Clock}
          color="text-purple-500"
          onClick={() => navigate('circulation')}
        />
      ) : (
        <KpiCard
          label="Staff Members"
          value={number(o.totalStaff)}
          subtitle="Librarians & Admins"
          badge={`${number(o.totalStaff)} Active`}
          badgeColor="text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/20"
          icon={UserCog}
          color="text-amber-500"
          onClick={() => navigate('staff')}
        />
      )}

      {/* 7. Guests */}
      <KpiCard
        label="Guests & Visitors"
        value={number(o.totalGuests)}
        subtitle={`${number(o.todayVisits || 0)} visits today`}
        badge={o.todayVisits > 0 ? `+${number(o.todayVisits)} Today` : undefined}
        badgeColor="text-teal-700 dark:text-teal-300 bg-teal-500/10 border-teal-500/20"
        icon={UserCheck}
        color="text-teal-500"
        onClick={() => navigate('guest_management')}
      />

      {/* 8. Revenue / Fees (in ₹) */}
      <KpiCard
        label="Revenue / Fees"
        value={formatRupee(totalRevenue)}
        subtitle={`Fines + Membership`}
        badge={Number(o.outstandingFines || 0) > 0 ? `₹${number(o.outstandingFines)} Unpaid` : 'Settled'}
        badgeColor={Number(o.outstandingFines || 0) > 0 ? 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/20' : 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20'}
        icon={IndianRupee}
        color="text-emerald-500"
        onClick={() => navigate('circulation')}
      />
    </div>
  );
}
