'use client';

import { Suspense } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { AuthShell, GoogleButton, OrDivider, authSubmitClass } from '@/components/AuthShell';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';

const formSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

// Reasons the API sends back after a Google sign-in that didn't finish.
const GOOGLE_ERRORS: Record<string, string> = {
  google_unavailable: "Google sign-in isn't set up yet. Log in with your email and password.",
  google_account_exists:
    'This email already has a SkillSwap account. Log in with your password, or reset it if you have forgotten it.',
  google_failed: "Google sign-in didn't finish. Try again.",
  suspended: 'This account has been suspended.',
};

function GoogleErrorNotice() {
  const message = GOOGLE_ERRORS[useSearchParams().get('error') ?? ''];
  if (!message) return null;
  return (
    <p className="mb-6 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200 ring-1 ring-rose-400/30" role="alert">
      {message}
    </p>
  );
}

export default function LoginPage() {
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await api.post('/auth/login', values);
      toast.success('Logged in');
      router.push('/dashboard');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'That email and password do not match.'));
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        <>
          New here?{' '}
          <Link href="/signup" className="font-medium text-orange-300 hover:underline">
            Create a free account
          </Link>
        </>
      }
    >
      {/* useSearchParams needs a Suspense boundary to prerender. */}
      <Suspense fallback={null}>
        <GoogleErrorNotice />
      </Suspense>

      <GoogleButton />
      <OrDivider />

      <Form>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="email">Email</FormLabel>
                <FormControl>
                  <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-baseline justify-between">
                  <FormLabel htmlFor="password">Password</FormLabel>
                  <Link href="/forgot-password" className="text-xs text-slate-400 hover:text-white hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <FormControl>
                  <Input id="password" type="password" autoComplete="current-password" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className={authSubmitClass} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
      </Form>
    </AuthShell>
  );
}
