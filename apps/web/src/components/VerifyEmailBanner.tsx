'use client';

import { useMutation } from '@tanstack/react-query';
import { MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { useMe } from '@/lib/hooks';

// Shown on every signed-in page until the email address is confirmed.
export function VerifyEmailBanner() {
  const { data: me } = useMe();
  const resend = useMutation({
    mutationFn: () => api.post('/auth/resend-verification'),
    onSuccess: () => toast.success('Link sent. Check your inbox.'),
    onError: (err) => toast.error(getApiErrorMessage(err, 'Could not send the link. Try again in a minute.')),
  });

  if (!me || me.emailVerified) return null;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
    <div
      className="flex flex-col gap-3 rounded-2xl bg-amber-400/10 px-4 py-3 text-sm text-amber-100 ring-1 ring-amber-300/30 sm:flex-row sm:items-center"
      role="status"
    >
      <MailCheck className="h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
      <p className="flex-1">
        Confirm your email to connect with other members. We sent a link to{' '}
        <span className="font-medium text-white">{me.email}</span>.
      </p>
      <button
        type="button"
        onClick={() => resend.mutate()}
        disabled={resend.isPending}
        className="rounded-lg px-3 py-1.5 font-semibold text-amber-200 ring-1 ring-amber-300/40 transition hover:bg-amber-300/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 disabled:opacity-60"
      >
        {resend.isPending ? 'Sending…' : 'Send a new link'}
      </button>
    </div>
    </div>
  );
}
