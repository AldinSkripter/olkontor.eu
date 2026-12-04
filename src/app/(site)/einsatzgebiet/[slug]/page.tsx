import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FinalCta, HeroActions, Section, SectionHead, offerCtaLabel } from '@/components/site/sections';
import { InquiryCard, LocalHero, LocalSteps, ReadingColumn } from '@/components/site/pages/p3/LocalArea';
import { JsonLd } from '@/components/site/JsonLd';
import { IconArrow } from '@/components/ui/icons';
import { getContent } from '@/lib/content';
import { getLandingArea, getLandingAreas, getServices } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, getBaseUrl, serviceLd } from '@/lib/seo';

const fill = (s: string, ort: string) => s.replace(/\{\{\s*ort\s*\}\}/g, ort);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const area = await getLandingArea(slug);
  if (!area) return { title: 'Seite nicht gefunden', robots: { index: false, follow: false } };
  return buildMetadata({
    path: `/einsatzgebiet/${area.slug}`,
    title: area.seoTitle || `Altspeiseöl Ankauf & Abholung in ${area.name} | Öl-Kontor`,
    description:
      area.seoDescription ||
      `Altspeiseöl und Frittieröl in ${area.name} verkaufen und abholen lassen: Öl-Kontor kauft gebrauchte Speiseöle von Gastronomie und Gewerbe an. Jetzt Angebot anfordern.`,
  });
}

/** Lokale Landingpage – nur für vom Inhaber bestätigte und aktivierte Gebiete. */
export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = await getLandingArea(slug);
  if (!area) notFound();

  const [tpl, company, base, services, landingAreas] = await Promise.all([
    getContent('page.einsatzgebiet-lokal'),
    getCompany(),
    getBaseUrl(),
    getServices(),
    getLandingAreas(),
  ]);
  const ort = area.name;
  const path = `/einsatzgebiet/${area.slug}`;
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Einsatzgebiet', path: '/einsatzgebiet' },
    { name: ort, path },
  ];
  const headline = area.headline || `Altspeiseöl-Ankauf und Abholung in ${ort}`;
  const others = landingAreas.filter((a) => a.id !== area.id);
  const steps = tpl.steps as { title: string; text: string }[];

  return (
    <>
      <LocalHero
        eyebrow={`${tpl.eyebrow} · ${ort}`}
        name={ort}
        headline={headline}
        crumbs={crumbs}
        actions={<HeroActions company={company} ctaLabel={offerCtaLabel(company)} />}
      />

      <Section tone="white">
        <div className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16 xl:grid-cols-[1fr_24rem]">
          <ReadingColumn intro={area.intro} body={area.body} />
          <InquiryCard ort={ort} company={company} ctaLabel={offerCtaLabel(company)} services={services} />
        </div>
      </Section>

      <LocalSteps headline={fill(tpl.stepsHeadline, ort)} intro={fill(tpl.stepsIntro, ort)} steps={steps} />

      <Section tone="white" className="!py-12 lg:!py-16">
        <SectionHead headline={`**${tpl.relatedTitle}**`} className="mb-8" />
        <div className="grid gap-10 lg:grid-cols-2">
          <ul className="space-y-3 font-semibold">
            <li>
              <Link href="/altspeiseoel-ankauf" className="link-arrow">
                Altspeiseöl-Ankauf im Detail
              </Link>
            </li>
            <li>
              <Link href="/frittieroel-abholung" className="link-arrow">
                Frittieröl-Abholung
              </Link>
            </li>
            <li>
              <Link href="/so-funktionierts" className="link-arrow">
                So funktioniert&apos;s
              </Link>
            </li>
            <li>
              <Link href="/einsatzgebiet" className="link-arrow">
                Alle Einsatzgebiete
              </Link>
            </li>
          </ul>
          {others.length > 0 && (
            <div>
              <p className="eyebrow mb-4">Weitere Gebiete</p>
              <ul className="border-t border-ink-300">
                {others.map((a) => (
                  <li key={a.id} className="border-b border-ink-300">
                    <Link href={`/einsatzgebiet/${a.slug}`} className="group flex items-center justify-between gap-4 py-3 font-display text-2xl font-bold hover:text-gold-700">
                      {a.name}
                      <IconArrow width={20} height={20} className="shrink-0 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Section>

      <FinalCta headline={fill(tpl.ctaHeadline, ort)} text={fill(tpl.ctaText, ort)} button="Jetzt Angebot anfordern" company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
      <JsonLd
        data={serviceLd(company, base, {
          name: `Altspeiseöl-Ankauf und Abholung in ${ort}`,
          description: area.seoDescription || `Ankauf und Abholung von gebrauchtem Speiseöl bei Gastronomie und Gewerbe in ${ort}.`,
          path,
          areas: [ort],
        })}
      />
    </>
  );
}
