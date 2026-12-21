import Link from 'next/link';
import { Zap } from 'lucide-react';
import { apiBaseURL } from '@/lib/api';
import { SwapIllustration } from '@/components/SwapIllustration';

// Layout for the signed-out account pages: the form on the left, and on wide
// screens the swap itself on the right, so signing in feels like the product.
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen bg-background text-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="flex w-fit items-center gap-2.5 rounded-xl" aria-label="SkillSwap home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 via-fuchsia-500 to-violet-600">
            <Zap className="h-4 w-4 text-white" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">SkillSwap</span>
        </Link>

        <div className="my-auto w-full max-w-sm py-12">
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{title}</h1>
          {subtitle ? <p className="mt-3 leading-relaxed text-slate-400">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </main>

      <aside
        className="relative hidden flex-col items-center justify-center overflow-hidden border-l border-white/[0.06] bg-[radial-gradient(ellipse_at_30%_20%,rgba(251,146,60,0.14),transparent_55%),radial-gradient(ellipse_at_70%_80%,rgba(52,211,153,0.12),transparent_55%)] px-10 lg:flex"
        aria-hidden="true"
      >
        <SwapIllustration />
        <p className="mt-6 max-w-sm text-center text-sm leading-relaxed text-slate-400">
          Priya teaches guitar and wants to learn Python. Aarav is the other way round. SkillSwap introduces them.
        </p>
      </aside>
    </div>
  );
}

// The submit button on every account form, in the brand gradient.
export const authSubmitClass =
  'h-11 w-full rounded-xl bg-gradient-to-r from-orange-400 via-rose-500 to-fuchsia-600 text-sm font-semibold text-white hover:brightness-110';

// Set to "true" once the API has its Google OAuth client, so the button never
// leads to a dead end.
const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === 'true';

// Full-page redirect to the API, which sends the browser on to Google.
export function GoogleButton({ label = 'Continue with Google' }: { label?: string }) {
  if (!googleEnabled) return null;
  return (
    <a
      href={`${apiBaseURL}/auth/google`}
      className="flex h-11 w-full items-center justify-center gap-3 rounded-xl bg-white text-sm font-semibold text-slate-900 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {label}
    </a>
  );
}

export function OrDivider() {
  if (!googleEnabled) return null;
  return (
    <div className="my-6 flex items-center gap-4 text-xs text-slate-500">
      <span className="h-px flex-1 bg-white/10" />
      or use your email
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}
