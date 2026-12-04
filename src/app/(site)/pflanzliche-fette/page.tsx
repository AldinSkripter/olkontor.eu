import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { getOilTypes } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { buildMetadata } from '@/lib/seo';
import { FetteHero, OilMatrix, ReadingColumn } from '@/components/site/pages/p1/FetteView';
import { P1Tail } from '@/components/site/pages/p1/Tail';

const PATH = '/pflanzliche-fette';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.pflanzliche-fette');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function PflanzlicheFettePage() {
  const [copy, p1, oils, company] = await Promise.all([getContent('page.pflanzliche-fette'), getContent('page.p1-fette'), getOilTypes(), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Leistungen', path: '/leistungen' },
    { name: 'Pflanzliche Öle und Fette', path: PATH },
  ];
  return (
    <>
      <FetteHero copy={copy} company={company} crumbs={crumbs} />
      <OilMatrix headline={copy.listTitle} intro={copy.listIntro} oils={oils} labels={p1} noteTitle={copy.noteTitle} noteText={copy.noteText} />
      <ReadingColumn sections={copy.sections} label={p1.readingLabel} />
      <P1Tail
        path={PATH}
        crumbs={crumbs}
        related={copy.related}
        note={false}
        service={{ name: 'Abholung pflanzlicher Öle und Fette', description: 'Abholung gebrauchter pflanzlicher Speiseöle und Speisefette aus Gastronomie und Gewerbe nach Abstimmung.' }}
      />
    </>
  );
}
