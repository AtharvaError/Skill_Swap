'use client';

import Link from 'next/link';
import { useNotifications, useNow } from '@/lib/hooks';
import { formatDateTime, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils';
import PageTransition from '@/components/PageTransition';

export default function NotificationsPage() {
  const now = useNow();
  const { data, isLoading, isError } = useNotifications();

  return (
    <PageTransition>
      <main className="px-4 py-6 sm:px-6 sm:py-8">
        <div className="mx-auto max-w-2xl space-y-6">
          <header>
            <h1 className="text-3xl font-bold text-white sm:text-4xl">Notifications</h1>
            <p className="mt-2 text-sm text-slate-400">
              Requests, sessions, messages and rewards from the last few days.
            </p>
          </header>

          {isLoading ? (
            <div className="skeleton h-48 rounded-3xl" role="status" aria-label="Loading notifications" />
          ) : isError ? (
            <p className="glass-card rounded-3xl p-8 text-center text-rose-200" role="alert">
              Notifications didn&apos;t load. Refresh the page to try again.
            </p>
          ) : !data?.length ? (
            <section className="glass-card rounded-3xl p-10 text-center">
              <p className="text-lg font-semibold text-white">You&apos;re all caught up</p>
              <p className="mt-2 text-sm text-slate-400">
                <Link href="/matches" className="text-purple-300 hover:underline">
                  Find someone to swap skills with
                </Link>{' '}
                to get things moving.
              </p>
            </section>
          ) : (
            <ul className="glass-card divide-y divide-white/[0.06] overflow-hidden rounded-3xl">
              {data.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex items-start gap-3 px-5 py-4 transition hover:bg-white/[0.04] focus-visible:bg-white/[0.04]"
                  >
                    <span
                      className={cn(
                        'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                        item.action ? 'bg-emerald-400' : 'bg-white/20',
                      )}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-white">{item.text}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {item.action ? 'Needs you · ' : ''}
                        {new Date(item.at).getTime() > now
                          ? formatDateTime(item.at)
                          : formatRelative(item.at, now)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </PageTransition>
  );
}
