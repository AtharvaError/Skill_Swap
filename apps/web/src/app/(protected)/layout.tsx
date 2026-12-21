import { AppShell } from '@/components/AppShell';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import type { Metadata } from 'next';

// Signed-in pages are personal; keep them out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
