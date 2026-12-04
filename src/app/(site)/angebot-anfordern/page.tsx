import type { Metadata } from 'next';
import { QuoteForm } from '@/components/site/QuoteForm';
import { PageHero, offerCtaLabel } from '@/components/site/sections';
import { PhoneLink } from '@/components/site/PhoneLink';
import { JsonLd } from '@/components/site/JsonLd';
import { Headline } from '@/components/ui/RichText';
import { IconPhone } from '@/components/ui/icons';
import { getContent } from '@/lib/content';
import { getOilTypes } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, getBaseUrl } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.angebot');
  return buildMetadata({ path: '/angebot-anfordern', title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function OfferPage() {
  const [c, oils, company, base] = await Promise.all([getContent('page.angebot'), getOilTypes(), getCompany(), getBaseUrl()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Angebot anfordern', path: '/angebot-anfordern' },
  ];
  return (
    <>
      <PageHero eyebrow="Unverbindliche Anfrage" title={c.title} intro={c.intro} crumbs={crumbs} />
      <section className="bg-ivory-100 py-12 lg:py-20">
        <div className="container-site grid gap-12 lg:grid-cols-[1.5fr_0.7fr] lg:gap-16">
          <div className="border border-ink-200 bg-white p-5 shadow-card sm:p-9">
            <QuoteForm
              oilTypes={oils.filter((o) => o.acceptedHint && o.showInForm).map((o) => o.label)}
              submitLabel={offerCtaLabel(company)}
              phone={company.phone}
              phoneHref={company.phoneHref}
            />
          </div>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="text-2xl">
              <Headline text={c.asideTitle} />
            </h2>
            <ol className="mt-6 space-y-6 border-l-2 border-gold-500 pl-6">
              {(c.asideSteps as { title: string; text: string }[]).map((s, i) => (
                <li key={s.title}>
                  <p className="num-tabular text-xs font-bold uppercase tracking-[0.14em] text-gold-700">Schritt {i + 1}</p>
                  <h3 className="mt-1 text-lg">{s.title}</h3>
                  <p className="mt-1 text-[0.95rem] leading-relaxed text-ink-700">{s.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 bg-ink-950 p-6 text-ivory-100">
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-gold-300">Lieber telefonisch?</p>
              <PhoneLink href={company.phoneHref} source="offer-aside" className="mt-3 inline-flex items-center gap-3 font-display text-2xl font-bold hover:text-gold-300">
                <IconPhone width={24} height={24} />
                {company.phone}
              </PhoneLink>
            </div>
          </aside>
        </div>
      </section>
      <JsonLd data={breadcrumbLd(base, crumbs)} />
    </>
  );
}
