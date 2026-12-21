import Link from 'next/link';
import { Zap } from 'lucide-react';

// Header and footer for the public, signed-out pages.

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SkillSwap home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 via-fuchsia-500 to-violet-600 shadow-lg shadow-fuchsia-900/40">
            <Zap className="h-4 w-4 text-white" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">SkillSwap</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-slate-300 md:flex" aria-label="Sections">
          <Link href="/#how" className="transition hover:text-white">
            How it works
          </Link>
          <Link href="/skills" className="transition hover:text-white">
            Skills
          </Link>
          <Link href="/#credits" className="transition hover:text-white">
            Credits
          </Link>
          <Link href="/#faq" className="transition hover:text-white">
            FAQ
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="rounded-full px-4 py-2 text-sm font-medium text-slate-300 transition hover:text-white">
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 transition hover:bg-orange-100"
          >
            Get started
          </Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-white/[0.06] px-4 py-8 text-center text-sm text-slate-500">
      <nav aria-label="Footer" className="mb-3 flex flex-wrap justify-center gap-5">
        <Link href="/#how" className="hover:text-white">How it works</Link>
        <Link href="/skills" className="hover:text-white">Skills</Link>
        <Link href="/#faq" className="hover:text-white">FAQ</Link>
        <Link href="/signup" className="hover:text-white">Sign up</Link>
        <Link href="/login" className="hover:text-white">Log in</Link>
      </nav>
      <p>&copy; {new Date().getFullYear()} SkillSwap · Built for learners, by learners.</p>
    </footer>
  );
}
