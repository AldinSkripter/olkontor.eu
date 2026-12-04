import type { Metadata } from 'next';
import Link from 'next/link';
import { FinalCta, Section } from '@/components/site/sections';
import { JsonLd } from '@/components/site/JsonLd';
import { PhoneLink } from '@/components/site/PhoneLink';
import { Crumbs } from '@/components/site/pages/p3/Crumbs';
import { FaqExplorer } from '@/components/site/pages/p3/FaqExplorer';
import { Headline } from '@/components/ui/RichText';
import { getContent } from '@/lib/content';
import { getFaqs } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, faqLd, getBaseUrl } from '@/lib/seo';

const PATH = '/faq';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.faq');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function FaqPage() {
  const [c, p3, cta, faqs, company, base] = await Promise.all([getContent('page.faq'), getContent('p3.faq'), getContent('global.cta'), getFaqs(), getCompany(), getBaseUrl()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Häufige Fragen', path: PATH },
  ];
  const entries = faqs.map((f) => ({ id: f.id, question: f.question, answer: f.answer, category: f.category?.trim() ?? '' }));

  return (
    <>
      <section className="bg-white">
        <div className="container-site pb-6 pt-10 md:pt-14">
          <Crumbs crumbs={crumbs} tone="light" />
          <div className="mt-10 grid gap-6 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:gap-14">
            <div>
              <p className="eyebrow">{c.eyebrow}</p>
              <h1 className="mt-4 text-[clamp(2.4rem,5.6vw,4.8rem)]">
                <Headline text={c.title} accent="text-gold-600" />
              </h1>
            </div>
            <p className="max-w-xl text-lg leading-relaxed text-ink-700">{c.intro}</p>
          </div>
        </div>
        <div className="mt-8 h-1 bg-gold-500" aria-hidden="true" />
      </section>

      <Section tone="ivory">
        {entries.length ? (
          <FaqExplorer
            faqs={entries}
            phone={company.phone}
            phoneHref={company.phoneHref}
            labels={{
              searchLabel: p3.searchLabel,
              searchPlaceholder: p3.searchPlaceholder,
              allLabel: p3.allLabel,
              generalLabel: p3.generalLabel,
              noResultsTitle: p3.noResultsTitle,
              noResultsText: p3.noResultsText,
            }}
          />
        ) : (
          <p className="text-ink-700">Aktuell sind keine Fragen veröffentlicht.</p>
        )}
        <div className="mt-16 grid gap-6 border border-ink-300 bg-white p-7 sm:p-10 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl">{c.ctaTitle}</h2>
            <p className="mt-2 max-w-xl text-ink-700">{c.ctaText}</p>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-3 font-semibold md:flex-col md:items-start">
            <PhoneLink href={company.phoneHref} source="faq" className="link-arrow">
              {company.phone}
            </PhoneLink>
            <Link href="/kontakt" className="link-arrow">
              Zum Kontaktformular
            </Link>
          </div>
        </div>
      </Section>
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
      {entries.length > 0 && <JsonLd data={faqLd(entries.map((f) => ({ question: f.question, answer: f.answer })))} />}
    </>
  );
}
