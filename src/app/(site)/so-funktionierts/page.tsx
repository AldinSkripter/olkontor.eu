import type { Metadata } from 'next';
import { JsonLd } from '@/components/site/JsonLd';
import { FinalCta, HeroActions, offerCtaLabel } from '@/components/site/sections';
import { Callout, RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { LabelCards, StepsHero, StepsTimeline } from '@/components/site/pages/p3/StepsDetail';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { breadcrumbLd, buildMetadata, getBaseUrl } from '@/lib/seo';

const PATH = '/so-funktionierts';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.so-funktionierts');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function Page() {
  const [copy, p3, process, cta, company, base] = await Promise.all([
    getContent('page.so-funktionierts'),
    getContent('p3.so-funktionierts'),
    getContent('home.process'),
    getContent('global.cta'),
    getCompany(),
    getBaseUrl(),
  ]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: "So funktioniert's", path: PATH },
  ];
  const steps = process.steps as { title: string; text: string }[];
  return (
    <>
      <StepsHero eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} crumbs={crumbs} steps={steps} actions={<HeroActions company={company} ctaLabel={offerCtaLabel(company)} />} />
      <StepsTimeline
        eyebrow={p3.stepsEyebrow}
        headline={p3.stepsHeadline}
        steps={steps}
        details={p3.details as { you: string; we: string }[]}
        youLabel={p3.youLabel}
        weLabel={p3.weLabel}
      />
      <LabelCards eyebrow={p3.prepEyebrow} headline={p3.prepHeadline} cards={copy.sections as CopySection[]} />
      <Callout title={copy.noteTitle} text={copy.noteText} label="Hinweis" />
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
    </>
  );
}
