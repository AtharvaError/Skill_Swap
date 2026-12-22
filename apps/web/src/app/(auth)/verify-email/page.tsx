'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AuthShell, authSubmitClass } from '@/components/AuthShell';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';

function VerifyResult() {
  const token = useSearchParams().get('token') ?? '';
  // A query rather than an effect: it runs once per token and the link is
  // single-use, so it must never refetch (focus, remount) and fail the 2nd time.
  const { isPending, isSuccess, error } = useQuery({
    queryKey: ['verify-email', token],
    queryFn: () => api.post('/auth/verify-email', { token }),
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  if (!token) {
    return (
      <p className="text-sm text-rose-200" role="alert">
        This link is missing its confirmation code. Open the link from the email again, or sign in to get a new one.
      </p>
    );
  }
  if (isPending) return <p className="text-sm text-slate-300" role="status">Confirming your email…</p>;
  if (isSuccess) {
    return (
      <div className="space-y-6" role="status">
        <p className="leading-relaxed text-slate-300">Your email is confirmed. You can now connect with other members.</p>
        <Link href="/dashboard" className={`${authSubmitClass} flex items-center justify-center`}>
          Go to your dashboard
        </Link>
      </div>
    );
  }
  return (
    <div className="space-y-4" role="alert">
      <p className="text-sm text-rose-200">{getApiErrorMessage(error, 'This link could not be confirmed.')}</p>
      <p className="text-sm text-slate-400">
        <Link href="/login" className="font-medium text-orange-300 hover:underline">
          Log in
        </Link>{' '}
        and use &ldquo;Send a new link&rdquo; at the top of the page.
      </p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <AuthShell title="Confirm your email">
      {/* useSearchParams needs a Suspense boundary to prerender. */}
      <Suspense fallback={<div className="skeleton h-24 rounded-2xl" />}>
        <VerifyResult />
      </Suspense>
    </AuthShell>
  );
}
