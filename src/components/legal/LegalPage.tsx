import type { Metadata } from 'next';
import { PageHero, Section } from '@/components/site/sections';
import { JsonLd } from '@/components/site/JsonLd';
import { RichText } from '@/components/ui/RichText';
import { getContent } from '@/lib/content';
import { getSession } from '@/lib/auth/session';
import { breadcrumbLd, buildMetadata, getBaseUrl } from '@/lib/seo';
import { getCompany } from '@/lib/settings';
import { buildDatenschutz, buildImpressum, requiredLegalFields } from '@/lib/legal/core';
import { loadLegalContext } from '@/lib/legal/context';
import { LegalDoc } from './LegalDoc';

type Key = 'legal.impressum' | 'legal.datenschutz';

const META: Record<Key, { path: string; name: string }> = {
  'legal.impressum': { path: '/impressum', name: 'Impressum' },
  'legal.datenschutz': { path: '/datenschutz', name: 'Datenschutz' },
};

/** Metadaten: Solange Pflichtangaben fehlen, wird die Seite nicht indexiert. */
export async function legalMetadata(key: Key): Promise<Metadata> {
  const [c, company] = await Promise.all([getContent(key), getCompany()]);
  return buildMetadata({
    path: META[key].path,
    title: c.metaTitle,
    description: c.metaDescription,
    ogImage: c.ogImage,
    noindex: c.noindex || requiredLegalFields(company).length > 0,
  });
}

export async function LegalPage({ pageKey }: { pageKey: Key }) {
  const [content, ctx, session, base] = await Promise.all([getContent(pageKey), loadLegalContext(), getSession(), getBaseUrl()]);
  const isDs = pageKey === 'legal.datenschutz';
  const doc = isDs ? buildDatenschutz(ctx) : buildImpressum(ctx);
  const missing = requiredLegalFields(ctx.company);
  const override = content.override.trim();
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: META[pageKey].name, path: META[pageKey].path },
  ];
  const isAdmin = !!session && !session.mfaPending;

  return (
    <>
      <PageHero eyebrow="Rechtliches" title={content.title} crumbs={crumbs} />
      <Section tone="white">
        {isAdmin && (
          <div role="note" className="mb-10 max-w-3xl border-l-4 border-gold-600 bg-gold-50 p-4 text-[0.95rem]">
            <p className="font-bold">Entwurf – nur für angemeldete Administratoren sichtbar</p>
            <p className="mt-1">
              Dieser Text wurde automatisch aus Ihren Einstellungen erzeugt und ist kein geprüfter Rechtstext. Bitte vor der Veröffentlichung von einer rechtskundigen Person prüfen lassen.
            </p>
            {missing.length > 0 ? (
              <>
                <p className="mt-2 font-semibold">Folgende Pflichtangaben fehlen (die Seite ist bis dahin für Suchmaschinen gesperrt):</p>
                <ul className="mt-1 list-disc pl-5">
                  {missing.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2">Alle Pflichtangaben sind hinterlegt.</p>
            )}
          </div>
        )}
        <div className={isDs && !override ? 'grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16' : ''}>
          {isDs && !override && (
            <nav aria-label="Inhaltsverzeichnis" className="lg:sticky lg:top-28 lg:self-start">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold-700">Inhalt</p>
              <ol className="mt-3 space-y-1.5 border-l-2 border-ink-200 pl-4 text-[0.92rem]">
                {doc.toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`} className="[overflow-wrap:anywhere] hover:text-gold-700 hover:underline">
                      {t.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
          <div className="min-w-0 [overflow-wrap:anywhere]">
            {override ? <RichText text={override} className="prose-ok" /> : <LegalDoc blocks={doc.blocks} />}
            {content.extra.trim() && <RichText text={content.extra} className="prose-ok mt-8" />}
            {content.stand.trim() && <p className="mt-10 text-sm text-ink-600">Stand: {content.stand}</p>}
          </div>
        </div>
      </Section>
      <JsonLd data={breadcrumbLd(base, crumbs)} />
    </>
  );
}
