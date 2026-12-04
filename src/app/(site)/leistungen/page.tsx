import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { getServices } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { buildMetadata } from '@/lib/seo';
import { DecisionMatrix, LeistungenHero, Principles } from '@/components/site/pages/p1/LeistungenView';
import { P1Tail } from '@/components/site/pages/p1/Tail';
import type { CopySection } from '@/components/site/pages/parts';

const PATH = '/leistungen';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.leistungen');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function LeistungenPage() {
  const [copy, labels, footer, services, company] = await Promise.all([getContent('page.leistungen'), getContent('page.p1-leistungen'), getContent('global.footer'), getServices(), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Leistungen', path: PATH },
  ];
  return (
    <>
      <LeistungenHero copy={copy} labels={labels} services={services} company={company} crumbs={crumbs} />
      <Principles sections={copy.sections as CopySection[]} title={labels.principlesTitle} />
      <DecisionMatrix headline={copy.decisionTitle} decisions={copy.decisions as { title: string; text: string; href: string }[]} labels={labels} services={services} related={copy.related} linkLabels={[...footer.serviceLinks, ...footer.companyLinks]} />
      <P1Tail
        path={PATH}
        crumbs={crumbs}
        noteTitle={copy.noteTitle}
        noteText={copy.noteText}
        related={copy.related}
        service={{ name: 'Altspeiseöl-Ankauf und -Abholung', description: 'Ankauf und Abholung von gebrauchten Speiseölen und pflanzlichen Fetten für Gastronomie und Gewerbe.' }}
      />
    </>
  );
}
