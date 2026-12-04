import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { HeroArt } from '@/components/site/HeroArt';
import { PhoneLink } from '@/components/site/PhoneLink';
import { IconMail, IconPhone } from '@/components/ui/icons';
import { getCompany, getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: { absolute: 'Wartungsarbeiten | Öl-Kontor' },
  robots: { index: false, follow: false },
};

/** Wartungsseite: wird vom Proxy mit HTTP 503 ausgeliefert, solange der Wartungsmodus im Admin aktiv ist. */
export default async function MaintenancePage() {
  const [company, s] = await Promise.all([getCompany(), getSettings()]);
  const title = String(s['maintenance.title'] || 'Wir sind bald wieder für Sie da');
  const message = String(s['maintenance.message'] || '');
  const until = String(s['maintenance.until'] || '').trim();
  return (
    <div className="on-dark flex min-h-screen flex-col bg-ink-950 text-ivory-100">
      <div className="h-1 bg-gold-500" aria-hidden="true" />
      <header className="container-site flex h-20 items-center">
        <Logo variant="horizontal" tone="dark" height={48} fluid className="h-11 w-auto sm:h-12" priority />
      </header>
      <main className="container-site grid flex-1 items-center gap-8 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:py-12">
        <div>
          <p className="eyebrow">Wartungsarbeiten</p>
          <h1 className="mt-5 text-[clamp(2.4rem,6vw,4.8rem)] leading-[1.03]">{title}</h1>
          {message && <p className="mt-6 max-w-xl whitespace-pre-line text-lg leading-relaxed text-ink-200">{message}</p>}
          {until && (
            <p className="mt-6 inline-flex items-center gap-3 border-l-4 border-gold-500 bg-white/5 px-4 py-3 text-[0.98rem]">
              <span className="font-bold text-gold-300">Voraussichtlich wieder online:</span> {until}
            </p>
          )}
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <PhoneLink href={company.phoneHref} source="maintenance" className="btn btn-primary">
              <IconPhone width={20} height={20} /> {company.phone}
            </PhoneLink>
            {company.email && (
              <a href={`mailto:${company.email}`} className="btn btn-outline">
                <IconMail width={20} height={20} /> {company.email}
              </a>
            )}
          </div>
        </div>
        <div className="mx-auto w-full max-w-md lg:max-w-none">
          <HeroArt className="mx-auto h-auto max-h-[22rem] w-full lg:max-h-[36rem]" />
        </div>
      </main>
      <footer className="border-t border-white/10">
        <div className="container-site flex flex-col gap-2 py-5 text-sm text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {company.name}
          </p>
          <ul className="flex gap-6">
            <li>
              <Link href="/impressum" className="hover:text-gold-300">
                Impressum
              </Link>
            </li>
            <li>
              <Link href="/datenschutz" className="hover:text-gold-300">
                Datenschutz
              </Link>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
