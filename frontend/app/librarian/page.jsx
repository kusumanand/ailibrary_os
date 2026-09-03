'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LibrarianIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/librarian/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-main)] text-slate-500 dark:text-slate-400 text-sm font-semibold">
      Loading Librarian Workspace...
    </div>
  );
}
