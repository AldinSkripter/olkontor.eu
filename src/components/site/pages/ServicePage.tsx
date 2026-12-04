import type { ReactNode } from 'react';
import { PageHero, HeroActions, FinalCta, offerCtaLabel } from '@/components/site/sections';
import { JsonLd } from '@/components/site/JsonLd';
import { Callout, ContentSections, RelatedLinks, type CopyRelated, type CopySection } from './parts';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { getConfirmedAreas } from '@/lib/data/public';
import { breadcrumbLd, getBaseUrl, serviceLd } from '@/lib/seo';

export type BaseCopy = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: Record<string, string>[];
  noteTitle: string;
  noteText: string;
  related: Record<string, string>[];
};

/**
 * Gemeinsames Gerüst der Inhaltsseiten: dunkler Kopf, Textabschnitte, optionale Zusatzbausteine,
 * Hinweisbox, weiterführende Links, Abschluss-CTA sowie Breadcrumb-/Service-JSON-LD.
 */
export async function ServicePage({
  copy,
  path,
  name,
  parent,
  service,
  before,
  after,
  note = true,
  startTone = 'white',
}: {
  copy: BaseCopy;
  path: string;
  /** Kurzname für Brotkrumen */
  name: string;
  parent?: { name: string; path: string };
  /** Service-JSON-LD (Leistungsseiten) */
  service?: { name: string; description: string };
  /** Zusatzbausteine vor den Textabschnitten (z. B. Auswahlliste) */
  before?: ReactNode;
  /** Zusatzbausteine nach den Textabschnitten (z. B. Ölarten-Liste) */
  after?: ReactNode;
  note?: boolean;
  startTone?: 'white' | 'ivory';
}) {
  const [cta, company, base, areas] = await Promise.all([getContent('global.cta'), getCompany(), getBaseUrl(), getConfirmedAreas()]);
  const crumbs = [{ name: 'Startseite', path: '/' }, ...(parent ? [parent] : []), { name, path }];
  return (
    <>
      <PageHero eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro} crumbs={crumbs} actions={<HeroActions company={company} ctaLabel={offerCtaLabel(company)} />} />
      {before}
      <ContentSections sections={copy.sections as CopySection[]} startTone={startTone} />
      {after}
      {note && <Callout title={copy.noteTitle} text={copy.noteText} />}
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
      {service && <JsonLd data={serviceLd(company, base, { ...service, path, areas: areas.map((a) => a.name) })} />}
    </>
  );
}
