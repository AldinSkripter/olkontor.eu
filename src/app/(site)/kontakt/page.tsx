import type { Metadata } from 'next';
import { FinalCta, Section, SectionHead } from '@/components/site/sections';
import { ContactForm } from '@/components/site/ContactForm';
import { MapsConsent, isValidMapsEmbedUrl } from '@/components/site/pages/MapsConsent';
import { ContactCards, ContactHero, OfferHint } from '@/components/site/pages/p3/Contact';
import { AreaChips } from '@/components/site/blocks';
import { JsonLd } from '@/components/site/JsonLd';
import { getContent } from '@/lib/content';
import { getConfirmedAreas } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, getBaseUrl } from '@/lib/seo';

const PATH = '/kontakt';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.kontakt');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function ContactPage() {
  const [c, p3, cta, company, areas, base] = await Promise.all([
    getContent('page.kontakt'),
    getContent('p3.kontakt'),
    getContent('global.cta'),
    getCompany(),
    getConfirmedAreas(),
    getBaseUrl(),
  ]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Kontakt', path: PATH },
  ];
  const showMaps = company.mapsEnabled && isValidMapsEmbedUrl(company.mapsEmbedUrl);

  return (
    <>
      <ContactHero eyebrow={c.eyebrow} title={c.title} intro={c.intro} crumbs={crumbs} phone={company.phone} phoneHref={company.phoneHref} phoneLabel={p3.phoneLabel} />

      <Section tone="white">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div>
            <ContactCards
              company={company}
              copy={{ phoneLabel: p3.phoneLabel, phoneHint: p3.phoneHint, mailLabel: p3.mailLabel, mailHint: p3.mailHint, addressTitle: c.addressTitle, addressNote: c.addressNote }}
            />
            <OfferHint title={c.offerTitle} text={c.offerText} />
          </div>

          <div className="self-start border border-ink-300 bg-ivory-50 p-5 shadow-card sm:p-9">
            <h2 className="text-2xl sm:text-3xl">{c.formTitle}</h2>
            <p className="mb-7 mt-2 text-ink-700">{c.formIntro}</p>
            <ContactForm phone={company.phone} phoneHref={company.phoneHref} />
            {company.email && (
              <p className="mt-6 border-t border-ink-200 pt-5 text-sm text-ink-700">
                Lieber per E-Mail?{' '}
                <a href={`mailto:${company.email}`} className="break-all font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
                  {company.email}
                </a>
              </p>
            )}
          </div>
        </div>
      </Section>

      {areas.length > 0 && (
        <Section tone="ivory" className="!py-12 lg:!py-16">
          <SectionHead eyebrow={p3.areasEyebrow} headline={p3.areasHeadline} className="mb-8" />
          <AreaChips areas={areas} />
        </Section>
      )}

      {showMaps && (
        <Section tone="sand" className="!py-12 lg:!py-16">
          <SectionHead headline="Karte" className="mb-8" />
          <MapsConsent embedUrl={company.mapsEmbedUrl} />
        </Section>
      )}

      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
    </>
  );
}
