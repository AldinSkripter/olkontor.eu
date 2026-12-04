import type { Metadata } from 'next';
import { JsonLd } from '@/components/site/JsonLd';
import { FinalCta, HeroActions, offerCtaLabel } from '@/components/site/sections';
import { Callout, RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { AboutHero, EditorialPairs, LeadStatement, Principles, SeatBlock, parsePrinciples } from '@/components/site/pages/p3/About';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, getBaseUrl } from '@/lib/seo';

const PATH = '/ueber-uns';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.ueber-uns');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function Page() {
  const [copy, p3, cta, company, base] = await Promise.all([getContent('page.ueber-uns'), getContent('p3.ueber-uns'), getContent('global.cta'), getCompany(), getBaseUrl()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Über uns', path: PATH },
  ];
  const sections = copy.sections as CopySection[];
  // Erster Abschnitt = Kernaussage; der erste reine Aufzählungsabschnitt = Grundsätze; Rest = Textfelder
  const lead = sections[0];
  const rest = sections.slice(1);
  const principlesIdx = rest.findIndex((s) => parsePrinciples(s.text));
  const principles = principlesIdx >= 0 ? rest[principlesIdx] : undefined;
  const others = rest.filter((_, i) => i !== principlesIdx);

  return (
    <>
      <AboutHero eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} crumbs={crumbs} actions={<HeroActions company={company} ctaLabel={offerCtaLabel(company)} />} />
      {lead && <LeadStatement section={lead} />}
      {principles && <Principles eyebrow={p3.principlesEyebrow} headline={p3.principlesHeadline} items={parsePrinciples(principles.text)} fallback={principles} />}
      <EditorialPairs sections={others} />
      <SeatBlock eyebrow={p3.seatEyebrow} headline={p3.seatHeadline} company={company} ownerLabel={p3.ownerLabel} ctaTitle={p3.ctaTitle} ctaText={p3.ctaText} />
      <Callout title={copy.noteTitle} text={copy.noteText} label="Hinweis" />
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
    </>
  );
}
