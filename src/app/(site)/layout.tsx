import { draftMode } from 'next/headers';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { MobileCtaBar } from '@/components/site/MobileCtaBar';
import { JsonLd } from '@/components/site/JsonLd';
import { ConsentRoot } from '@/components/site/ConsentRoot';
import { getContent } from '@/lib/content';
import { getCompany, getSetting } from '@/lib/settings';
import { getConfirmedAreas } from '@/lib/data/public';
import { getBaseUrl, organizationLd } from '@/lib/seo';

// Inhalte kommen aus der Datenbank (CMS) und werden kurz zwischengespeichert.
export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const maintenance = (await getSetting<boolean>('maintenance.enabled')) === true;
  const [nav, company, areas, base, preview] = await Promise.all([
    getContent('global.nav'),
    getCompany(),
    getConfirmedAreas(),
    getBaseUrl(),
    draftMode(),
  ]);
  return (
    <ConsentRoot>
      <div className="site-root">
      <a href="#inhalt" className="skip-link">
        Zum Inhalt springen
      </a>
      {preview.isEnabled && (
        <div className="bg-ink-800 px-4 py-2 text-center text-sm font-semibold text-gold-300" role="status">
          Vorschau-Modus: Entwürfe sind sichtbar. {' '}
          <a href="/api/preview/disable" className="underline">
            Vorschau beenden
          </a>
        </div>
      )}
      {maintenance && (
        <div className="bg-gold-500 px-4 py-2 text-center text-sm font-bold text-ink-950" role="status">
          Wartungsmodus aktiv – Besucher sehen die Wartungsseite, Sie sehen die Website als angemeldeter Benutzer.
        </div>
      )}
      <SiteHeader />
      <main id="inhalt" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter />
      <MobileCtaBar phoneHref={company.phoneHref} callLabel={nav.mobileCall} offerLabel={nav.mobileOffer} />
      <JsonLd data={organizationLd(company, base, areas.map((a) => a.name))} />
      </div>
    </ConsentRoot>
  );
}
