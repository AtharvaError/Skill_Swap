'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';
import { AuthShell, authSubmitClass } from '@/components/AuthShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, 'Could not send the reset link. Please try again.'));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle={sent ? undefined : "Enter the email you signed up with and we'll send you a link to choose a new password."}
    >
              {sent ? (
                <p className="text-sm leading-relaxed text-slate-300" role="status">
                  If an account exists for <span className="font-medium text-white">{email}</span>, we&apos;ve
                  emailed a link to reset the password. It expires in an hour.
                </p>
              ) : (
                <form onSubmit={submit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      className="h-11"
                    />
                  </div>
                  <Button type="submit" className={authSubmitClass} disabled={pending}>
                    {pending ? 'Sending…' : 'Send reset link'}
                  </Button>
                </form>
              )}
              <p className="mt-6 text-sm">
                <Link href="/login" className="font-medium text-orange-300 hover:underline">
                  Back to log in
                </Link>
              </p>
    </AuthShell>
  );
}
