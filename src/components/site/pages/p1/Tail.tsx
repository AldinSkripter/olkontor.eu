import type { ReactNode } from 'react';
import { JsonLd } from '@/components/site/JsonLd';
import { FinalCta } from '@/components/site/sections';
import { Callout, RelatedLinks, type CopyRelated } from '@/components/site/pages/parts';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { getConfirmedAreas } from '@/lib/data/public';
import { breadcrumbLd, getBaseUrl, serviceLd } from '@/lib/seo';

/**
 * Gemeinsamer Abschluss der gestalteten Leistungsseiten: Hinweis, weiterführende Links, Abschluss-CTA und JSON-LD.
 * `note` kann durch eine eigene Gestaltung ersetzt werden (z. B. Sicherheitshinweis).
 */
export async function P1Tail({
  path,
  crumbs,
  noteTitle,
  noteText,
  related,
  note,
  service,
}: {
  path: string;
  crumbs: { name: string; path: string }[];
  noteTitle?: string;
  noteText?: string;
  related: Record<string, string>[];
  note?: ReactNode | false;
  service?: { name: string; description: string };
}) {
  const [cta, company, base, areas] = await Promise.all([getContent('global.cta'), getCompany(), getBaseUrl(), getConfirmedAreas()]);
  return (
    <>
      {note === undefined ? noteTitle || noteText ? <Callout title={noteTitle ?? ''} text={noteText ?? ''} /> : null : note}
      <RelatedLinks links={related as CopyRelated[]} />
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
      {service && <JsonLd data={serviceLd(company, base, { ...service, path, areas: areas.map((a) => a.name) })} />}
    </>
  );
}
