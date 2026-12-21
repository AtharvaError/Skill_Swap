import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign up free',
  description: 'Create a free SkillSwap account, list a skill you can teach, and get matched with people who want to swap.',
  alternates: { canonical: '/signup' },
  robots: { index: true, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
