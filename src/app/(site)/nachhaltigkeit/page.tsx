import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/site/JsonLd';
import { FinalCta, offerCtaLabel } from '@/components/site/sections';
import { Callout, RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { Chapters, EditorialHero, FlowDiagram } from '@/components/site/pages/p3/Sustain';
import { IconArrow } from '@/components/ui/icons';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, getBaseUrl } from '@/lib/seo';

const PATH = '/nachhaltigkeit';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.nachhaltigkeit');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function Page() {
  const [copy, p3, cta, company, base] = await Promise.all([getContent('page.nachhaltigkeit'), getContent('p3.nachhaltigkeit'), getContent('global.cta'), getCompany(), getBaseUrl()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Nachhaltigkeit', path: PATH },
  ];
  return (
    <>
      <EditorialHero
        eyebrow={copy.eyebrow}
        title={copy.title}
        quote={p3.quote}
        intro={copy.intro}
        crumbs={crumbs}
        actions={
          <>
            <Link href="/angebot-anfordern" className="btn btn-primary">
              {offerCtaLabel(company)} <IconArrow width={20} height={20} />
            </Link>
            <Link href="/altspeiseoel-ankauf" className="link-arrow">
              Wie der Ankauf abläuft
            </Link>
          </>
        }
      />
      <FlowDiagram eyebrow={p3.flowEyebrow} headline={p3.flowHeadline} parts={p3.flow as { title: string; text: string }[]} />
      <Chapters eyebrow={p3.chaptersEyebrow} chapters={copy.sections as CopySection[]} />
      <Callout title={copy.noteTitle} text={copy.noteText} label="Hinweis" />
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
    </>
  );
}
