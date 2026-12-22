'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { AuthShell, GoogleButton, OrDivider, authSubmitClass } from '@/components/AuthShell';
import { api } from '@/lib/api';
import { getApiErrorMessage } from '@/lib/errors';

const formSchema = z.object({
  name: z.string().min(2, 'Enter at least 2 characters.'),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
});

export default function SignupPage() {
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      // Invite links look like /signup?ref=<member id>.
      const ref = new URLSearchParams(window.location.search).get('ref') ?? undefined;
      await api.post('/auth/signup', { ...values, ref });
      toast.success('Account created');
      router.push('/dashboard');
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, 'Could not create the account. Try again.'));
    }
  }

  return (
    <AuthShell
      title="Start swapping skills"
      subtitle={
        <>
          Free to join, with <span className="font-semibold text-amber-300">8 credits</span> for your first lessons.
          Already a member?{' '}
          <Link href="/login" className="font-medium text-orange-300 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <GoogleButton label="Sign up with Google" />
      <OrDivider />

      <Form>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="name">Your name</FormLabel>
                <FormControl>
                  <Input id="name" autoComplete="name" placeholder="Priya Sharma" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
                <FormLabel htmlFor="password">Password</FormLabel>
                <FormControl>
                  <Input id="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" className="h-11" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" className={authSubmitClass} disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      </Form>
    </AuthShell>
  );
}
