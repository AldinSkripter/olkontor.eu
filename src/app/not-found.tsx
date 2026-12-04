import type { Metadata } from 'next';
import { NotFoundContent } from '@/components/site/pages/NotFoundContent';
import { SiteHeader } from '@/components/site/SiteHeader';
import { SiteFooter } from '@/components/site/SiteFooter';
import { MobileCtaBar } from '@/components/site/MobileCtaBar';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';

export const metadata: Metadata = { title: 'Seite nicht gefunden', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Globale 404 (nicht zugeordnete URLs): rendert die Seitenelemente selbst, da kein (site)-Layout greift. */
export default async function NotFound() {
  const [nav, company] = await Promise.all([getContent('global.nav'), getCompany()]);
  return (
    <>
      <SiteHeader />
      <main id="inhalt">
        <NotFoundContent />
      </main>
      <SiteFooter />
      <MobileCtaBar phoneHref={company.phoneHref} callLabel={nav.mobileCall} offerLabel={nav.mobileOffer} />
    </>
  );
}
