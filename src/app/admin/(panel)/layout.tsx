import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getSetting } from '@/lib/settings';
import { AdminSidebar, type NavGroup } from '@/components/admin/AdminSidebar';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!user) redirect('/admin/login');
  const maintenance = (await getSetting<boolean>('maintenance.enabled')) === true;
  const [newInquiries, newMessages] = await Promise.all([
    db.inquiry.count({ where: { status: 'NEU' } }),
    db.contactMessage.count({ where: { status: 'NEU' } }),
  ]);
  const groups: NavGroup[] = [
    {
      title: 'Betrieb',
      items: [
        { label: 'Dashboard', href: '/admin' },
        { label: 'Anfragen', href: '/admin/anfragen', badge: newInquiries },
        { label: 'Nachrichten', href: '/admin/nachrichten', badge: newMessages },
        { label: 'Kunden', href: '/admin/kunden' },
        { label: 'Abholungen', href: '/admin/abholungen' },
        { label: 'Angebote', href: '/admin/angebote' },
        { label: 'Fahrzeughandel', href: '/admin/fahrzeughandel' },
        ...(user.role === 'ADMIN' ? [{ label: 'Rechnungen', href: '/admin/rechnungen' }] : []),
      ],
    },
    {
      title: 'Website',
      items: [
        { label: 'Inhalte', href: '/admin/inhalte' },
        { label: 'Medien', href: '/admin/medien' },
        { label: 'Marke & Branding', href: '/admin/marke' },
        { label: 'Leistungen', href: '/admin/leistungen' },
        { label: 'Einsatzgebiete', href: '/admin/einsatzgebiete' },
        { label: 'FAQ', href: '/admin/faq' },
        { label: 'SEO', href: '/admin/seo' },
        { label: 'Marketing', href: '/admin/marketing' },
      ],
    },
    {
      title: 'System',
      items: [
        { label: 'E-Mail', href: '/admin/email' },
        { label: 'Einstellungen', href: '/admin/einstellungen' },
        { label: 'Einrichtung', href: '/admin/einrichtung' },
        { label: 'Sicherheit', href: '/admin/sicherheit' },
        { label: 'Wartungsmodus', href: '/admin/wartung' },
      ],
    },
  ];
  return (
    <>
      <AdminSidebar groups={groups} userName={user.name} userEmail={user.email} />
      <div className="lg:pl-64">
        {maintenance && (
          <div role="status" className="bg-gold-500 px-4 py-2 text-center text-sm font-bold text-ink-950">
            Wartungsmodus ist AKTIV – Besucher sehen die Wartungsseite.{' '}
            <Link href="/admin/wartung" className="underline">
              Verwalten
            </Link>
          </div>
        )}
        <main id="admin-inhalt" className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </>
  );
}
