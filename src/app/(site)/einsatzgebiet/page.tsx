import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/site/JsonLd';
import { PhoneLink } from '@/components/site/PhoneLink';
import { FinalCta, HeroActions, offerCtaLabel } from '@/components/site/sections';
import { Callout, RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { AreaEmptyNote, AreaTypeList, PairPanels, RegionHero } from '@/components/site/pages/p3/Areas';
import { IconArrow, IconPhone } from '@/components/ui/icons';
import { getContent } from '@/lib/content';
import { getConfirmedAreas } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, getBaseUrl, serviceLd } from '@/lib/seo';

const PATH = '/einsatzgebiet';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.einsatzgebiet');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function EinsatzgebietPage() {
  const [copy, p3, cta, areas, company, base] = await Promise.all([
    getContent('page.einsatzgebiet'),
    getContent('p3.einsatzgebiet'),
    getContent('global.cta'),
    getConfirmedAreas(),
    getCompany(),
    getBaseUrl(),
  ]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Einsatzgebiet', path: PATH },
  ];
  const cities = areas.filter((a) => a.kind === 'CITY');
  const region = areas.find((a) => a.kind === 'REGION')?.name ?? 'Baden-Württemberg';
  const sections = copy.sections as CopySection[];

  return (
    <>
      <RegionHero
        eyebrow={copy.eyebrow}
        title={copy.title}
        intro={copy.intro}
        crumbs={crumbs}
        actions={<HeroActions company={company} ctaLabel={offerCtaLabel(company)} />}
        cityNames={cities.map((a) => a.name)}
        region={region}
        note={p3.mapNote}
      />
      <AreaTypeList areas={areas} eyebrow={p3.listEyebrow} headline={copy.areasTitle} regionLabel={p3.regionLabel} cityLabel={p3.cityLabel} pageLink={p3.pageLink} />
      {cities.length === 0 && (
        <AreaEmptyNote
          title={p3.emptyTitle}
          text={[copy.areasEmpty, p3.emptyText].filter(Boolean).join(" ")}
          actions={
            <>
              <Link href="/angebot-anfordern" className="btn btn-primary">
                Standort angeben <IconArrow width={20} height={20} />
              </Link>
              <PhoneLink href={company.phoneHref} source="einsatzgebiet" className="btn btn-outline">
                <IconPhone width={20} height={20} />
                {company.phone}
              </PhoneLink>
            </>
          }
        />
      )}
      <PairPanels items={sections} />
      <Callout title={copy.noteTitle} text={copy.noteText} label="Hinweis" />
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
      <JsonLd
        data={serviceLd(company, base, {
          name: 'Altspeiseöl-Abholung in Baden-Württemberg',
          description: 'Abholung gebrauchter Speiseöle und pflanzlicher Fette bei Gastronomie und Gewerbe im bestätigten Einsatzgebiet.',
          path: PATH,
          areas: areas.map((a) => a.name),
        })}
      />
    </>
  );
}
