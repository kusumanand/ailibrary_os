'use client';
import { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RegisterFailedRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/register?step=5');
  }, [router]);

  return (
    <Suspense fallback={null}>
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Redirecting to Payment Failure...
      </div>
    </Suspense>
  );
}
