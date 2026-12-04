import Link from 'next/link';
import type { ReactNode } from 'react';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { Section } from '@/components/site/sections';
import { RegionMap } from '@/components/site/art/p3-region';
import { IconArrow } from '@/components/ui/icons';
import { Crumbs } from './Crumbs';

export type AreaItem = { id: string; slug: string; name: string; kind: string; landingEnabled: boolean };

/** Hero Einsatzgebiet: heller Textbereich links, dunkle „Karten“-Tafel mit Höhenlinien rechts */
export function RegionHero({
  eyebrow,
  title,
  intro,
  crumbs,
  actions,
  cityNames,
  region,
  note,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  crumbs: { name: string; path: string }[];
  actions: ReactNode;
  cityNames: string[];
  region: string;
  note: string;
}) {
  return (
    <section className="relative overflow-hidden bg-ivory-100">
      <div className="container-site grid gap-10 py-12 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:py-20">
        <div className="flex flex-col justify-center">
          <Crumbs crumbs={crumbs} tone="light" className="mb-8" />
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 text-[clamp(2.4rem,5.4vw,4.6rem)]">
            <Headline text={title} accent="text-gold-600" />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-700">{intro}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div>
        </div>
        <figure className="on-dark relative m-0 border border-ink-950 bg-ink-950 p-5 text-ivory-100 shadow-pop sm:p-7">
          <div className="mx-auto max-w-md lg:max-w-none">
            <RegionMap names={cityNames} region={region} />
          </div>
          <figcaption className="mt-2 border-t border-white/15 pt-3 text-[0.78rem] text-ink-300">{note}</figcaption>
        </figure>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

/** Große Typo-Liste der bestätigten Gebiete */
export function AreaTypeList({ areas, eyebrow, headline, regionLabel, cityLabel, pageLink }: { areas: AreaItem[]; eyebrow: string; headline: string; regionLabel: string; cityLabel: string; pageLink: string }) {
  return (
    <Section tone="white" ariaLabelledBy="gebiete">
      <div className="mb-10 max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id="gebiete" className="mt-4 text-[clamp(1.8rem,3.6vw,2.8rem)]">
          <Headline text={headline} accent="text-gold-600" />
        </h2>
      </div>
      <ul className="border-t-2 border-ink-950">
        {areas.map((a, i) => {
          const inner = (
            <>
              <span className="num-tabular w-9 shrink-0 pt-2 text-sm font-bold text-gold-700 sm:w-14">{String(i + 1).padStart(2, '0')}</span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-display text-[clamp(2rem,6.5vw,5rem)] font-bold leading-[1.02] tracking-tight [hyphens:auto]">{a.name}</span>
                <span className="mt-1 block text-xs font-bold uppercase tracking-[0.16em] text-ink-600">{a.kind === 'REGION' ? regionLabel : cityLabel}</span>
              </span>
              {a.landingEnabled && (
                <span className="mt-3 hidden shrink-0 items-center gap-2 text-sm font-bold sm:inline-flex">
                  {pageLink} <IconArrow width={18} height={18} className="transition-transform group-hover:translate-x-1" />
                </span>
              )}
            </>
          );
          return (
            <li key={a.id} className="border-b border-ink-300">
              <Reveal delay={i * 50}>
                {a.landingEnabled ? (
                  <Link href={`/einsatzgebiet/${a.slug}`} className="group flex items-start gap-4 py-6 transition-colors hover:bg-gold-50 sm:gap-6 sm:px-3 sm:py-8">
                    {inner}
                  </Link>
                ) : (
                  <div className="flex items-start gap-4 py-6 sm:gap-6 sm:px-3 sm:py-8">{inner}</div>
                )}
              </Reveal>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Ruhiger Hinweis, wenn bisher nur die Region bestätigt ist – mit klaren nächsten Schritten */
export function AreaEmptyNote({ title, text, actions }: { title: string; text: string; actions: ReactNode }) {
  return (
    <section className="on-dark bg-ink-950 text-ivory-100">
      <div className="container-site grid gap-8 py-14 md:grid-cols-[1.2fr_auto] md:items-center md:gap-14 md:py-20">
        <div>
          <p className="eyebrow">Ihr Standort</p>
          <h2 className="mt-4 max-w-2xl text-[clamp(1.7rem,3.4vw,2.7rem)]">{title}</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-200">{text}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row md:flex-col">{actions}</div>
      </div>
    </section>
  );
}

/** Zwei gleichwertige Textfelder nebeneinander (z. B. „So handhaben wir Gebiete“ / „Nicht aufgeführt?“) */
export function PairPanels({ items }: { items: { heading: string; text: string }[] }) {
  return (
    <Section tone="ivory" className="!py-12 lg:!py-[4.5rem]">
      <div className="grid gap-px border border-ink-300 bg-ink-300 lg:grid-cols-2">
        {items.map((s, i) => (
          <article key={s.heading} className={`p-7 sm:p-10 ${i % 2 ? 'bg-white' : 'bg-ivory-50'}`}>
            <p className="num-tabular text-xs font-bold tracking-[0.16em] text-gold-700">{String(i + 1).padStart(2, '0')}</p>
            <h2 className="mt-3 text-[clamp(1.4rem,2.4vw,1.9rem)]">{s.heading}</h2>
            <RichText text={s.text} className="prose-ok mt-4 max-w-none text-ink-800 [&_li]:my-1.5 [&_p]:leading-relaxed" />
          </article>
        ))}
      </div>
    </Section>
  );
}
