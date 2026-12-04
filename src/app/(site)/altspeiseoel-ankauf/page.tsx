import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { buildMetadata } from '@/lib/seo';
import { AnkaufBody, AnkaufHero } from '@/components/site/pages/p1/AnkaufView';
import { P1Tail } from '@/components/site/pages/p1/Tail';

const PATH = '/altspeiseoel-ankauf';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.altspeiseoel-ankauf');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function Page() {
  const [copy, p1, company] = await Promise.all([getContent('page.altspeiseoel-ankauf'), getContent('page.p1-ankauf'), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Leistungen', path: '/leistungen' },
    { name: 'Altspeiseöl-Ankauf', path: PATH },
  ];
  return (
    <>
      <AnkaufHero copy={copy} points={p1.heroPoints as { text: string }[]} company={company} crumbs={crumbs} />
      <AnkaufBody sections={copy.sections} caption={p1.factorsCaption} stepLabels={p1.offerStepLabels as { label: string }[]} />
      <P1Tail
        path={PATH}
        crumbs={crumbs}
        noteTitle={copy.noteTitle}
        noteText={copy.noteText}
        related={copy.related}
        service={{ name: 'Altspeiseöl-Ankauf', description: 'Ankauf von gebrauchtem Speiseöl von Gastronomie und Gewerbe zu individuell vereinbarten Konditionen.' }}
      />
    </>
  );
}
