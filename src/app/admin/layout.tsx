import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'Administration', template: '%s | Öl-Kontor Administration' },
  robots: { index: false, follow: false, nocache: true },
};

// Der Admin-Bereich ist immer dynamisch (Sitzung, Datenbank).
export const dynamic = 'force-dynamic';

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-root min-h-screen bg-ivory-100 text-[0.95rem] leading-normal">{children}</div>;
}
