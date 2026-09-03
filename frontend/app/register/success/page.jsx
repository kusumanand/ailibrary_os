'use client';
import { Suspense, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RegisterSuccessRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/register?step=4');
  }, [router]);

  return (
    <Suspense fallback={null}>
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Redirecting to Success Confirmation...
      </div>
    </Suspense>
  );
}
