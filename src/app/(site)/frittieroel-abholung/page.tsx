import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { buildMetadata } from '@/lib/seo';
import { FrittierBody, FrittierHero, SafetyNotice } from '@/components/site/pages/p1/FrittierView';
import { P1Tail } from '@/components/site/pages/p1/Tail';

const PATH = '/frittieroel-abholung';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.frittieroel-abholung');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function Page() {
  const [copy, p1, company] = await Promise.all([getContent('page.frittieroel-abholung'), getContent('page.p1-frittieroel'), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Leistungen', path: '/leistungen' },
    { name: 'Frittieröl-Abholung', path: PATH },
  ];
  return (
    <>
      <FrittierHero copy={copy} company={company} crumbs={crumbs} />
      <FrittierBody sections={copy.sections} p1={p1} />
      <P1Tail
        path={PATH}
        crumbs={crumbs}
        related={copy.related}
        note={<SafetyNotice title={copy.noteTitle} text={copy.noteText} />}
        service={{ name: 'Frittieröl-Abholung', description: 'Abholung von verbrauchtem Frittieröl aus Fritteusen bei Gastronomie und Gewerbe nach Terminvereinbarung.' }}
      />
    </>
  );
}
