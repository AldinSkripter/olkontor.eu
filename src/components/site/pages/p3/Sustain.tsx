import type { ReactNode } from 'react';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { Section } from '@/components/site/sections';
import { ContainerDropArt, DrainArt, LoopArt } from '@/components/site/art/p3-sustain';
import { Crumbs } from './Crumbs';

/** Ruhiger, heller Editorial-Hero mit großer Zitatzeile und dünnen Linien */
export function EditorialHero({
  eyebrow,
  title,
  quote,
  intro,
  crumbs,
  actions,
}: {
  eyebrow: string;
  title: string;
  quote: string;
  intro: string;
  crumbs: { name: string; path: string }[];
  actions: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-ivory-100">
      <div className="container-site pb-12 pt-10 md:pb-20 md:pt-14">
        <Crumbs crumbs={crumbs} tone="light" />
        <div className="mt-10 flex items-center gap-4 md:mt-14">
          <span aria-hidden="true" className="h-px flex-1 bg-ink-300" />
          <p className="eyebrow !gap-0 before:hidden">{eyebrow}</p>
          <span aria-hidden="true" className="h-px flex-1 bg-ink-300" />
        </div>
        <p
          className="mx-auto mt-10 max-w-5xl text-center font-display text-[clamp(2.1rem,6.2vw,5.4rem)] font-bold leading-[1.04] tracking-tight text-ink-950 md:mt-14"
        >
          <span className="mr-1 align-top text-gold-500">„</span>
          <Headline text={quote} accent="text-gold-600" />
          <span className="ml-1 align-top text-gold-500">“</span>
        </p>
        <div className="mx-auto mt-12 grid max-w-5xl gap-8 border-t border-ink-300 pt-8 md:grid-cols-[1fr_1.2fr] md:gap-14">
          <h1 className="text-[clamp(1.4rem,2.4vw,1.9rem)] leading-snug">
            <Headline text={title} accent="text-gold-600" />
          </h1>
          <div>
            <p className="text-lg leading-relaxed text-ink-700">{intro}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Dreiteiliges Diagramm: Problem → Wertstoff → getrennte Sammlung */
export function FlowDiagram({ eyebrow, headline, parts }: { eyebrow: string; headline: string; parts: { title: string; text: string }[] }) {
  const arts = [DrainArt, ContainerDropArt, LoopArt];
  return (
    <Section tone="dark" ariaLabelledBy="fluss">
      <div className="mb-12 max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id="fluss" className="mt-4 text-[clamp(2rem,4.2vw,3.4rem)]">
          <Headline text={headline} accent="text-gold-400" />
        </h2>
      </div>
      <ol className="grid items-stretch gap-y-4 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:gap-x-4 lg:gap-x-8">
        {parts.slice(0, 3).flatMap((p, i) => {
          const Art = arts[i];
          const card = (
            <li key={p.title} className="flex flex-col items-center border border-white/15 bg-ink-900 px-6 pb-8 pt-9 text-center">
              <Reveal delay={i * 90} className="flex flex-col items-center">
                <div className="rounded-full bg-ivory-100 p-3 sm:p-4">
                  <Art />
                </div>
                <p className="num-tabular mt-6 text-xs font-bold tracking-[0.16em] text-gold-300">{String(i + 1).padStart(2, '0')}</p>
                <h3 className="mt-1 text-xl">{p.title}</h3>
                <p className="mt-3 max-w-xs leading-relaxed text-ink-300">{p.text}</p>
              </Reveal>
            </li>
          );
          if (i === 2) return [card];
          return [
            card,
            <li key={`a${i}`} aria-hidden="true" className="flex items-center justify-center text-gold-500">
              <svg viewBox="0 0 48 24" className="h-6 w-12 rotate-90 md:rotate-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12h40M32 4l10 8-10 8" />
              </svg>
            </li>,
          ];
        })}
      </ol>
    </Section>
  );
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

/** Essay-artige Kapitel in einer ruhigen Lesespalte; das letzte Kapitel erscheint als stille Anmerkung */
export function Chapters({ eyebrow, chapters }: { eyebrow: string; chapters: { heading: string; text: string }[] }) {
  const last = chapters.length > 2 ? chapters.length - 1 : -1;
  return (
    <Section tone="white" ariaLabelledBy="kapitel">
      <div className="mx-auto max-w-3xl">
        <h2 id="kapitel" className="eyebrow">
          {eyebrow}
        </h2>
        <div className="mt-8">
          {chapters.map((c, i) => {
            const note = i === last;
            return (
              <Reveal key={c.heading} className={note ? 'mt-12 border-l-4 border-gold-500 bg-ivory-100 p-6 sm:p-8' : 'border-t border-ink-300 py-10 first:border-t-0 first:pt-0'}>
                <p className="font-display text-sm font-bold tracking-[0.2em] text-gold-700">{note ? 'ANMERKUNG' : `KAPITEL ${ROMAN[i] ?? i + 1}`}</p>
                <h3 className="mt-3 text-[clamp(1.5rem,2.8vw,2.1rem)]">{c.heading}</h3>
                <RichText text={c.text} className="prose-ok mt-4 max-w-none text-[1.08rem] text-ink-800 [&_p]:leading-[1.75]" />
              </Reveal>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
