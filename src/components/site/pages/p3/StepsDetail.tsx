import Link from 'next/link';
import type { ReactNode } from 'react';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { Section } from '@/components/site/sections';
import { IconArrow } from '@/components/ui/icons';
import { Crumbs } from './Crumbs';

type Step = { title: string; text: string };
type Detail = { you: string; we: string };

/** Hero „So funktioniert’s“: Titel links, vier riesige Outline-Ziffern als grafisches Element rechts */
export function StepsHero({
  eyebrow,
  title,
  intro,
  crumbs,
  steps,
  actions,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  crumbs: { name: string; path: string }[];
  steps: Step[];
  actions: ReactNode;
}) {
  return (
    <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
      <div className="container-site relative grid gap-10 py-14 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-24">
        <div className="relative z-10">
          <Crumbs crumbs={crumbs} className="mb-8" />
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 text-[clamp(2.3rem,5.2vw,4.4rem)]">
            <Headline text={title} accent="text-gold-400" />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200">{intro}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div>
        </div>
        <ol aria-hidden="true" className="relative grid grid-cols-2 gap-x-6 gap-y-2 select-none">
          {steps.slice(0, 4).map((s, i) => (
            <li key={s.title} className={`relative border-t border-white/15 pb-3 pt-4 ${i % 2 ? 'sm:translate-y-8' : ''}`}>
              <span className="num-tabular block font-display text-[clamp(4.5rem,11vw,8.5rem)] font-extrabold leading-[0.9] text-transparent [-webkit-text-stroke:1.5px_#f2cc60]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="mt-2 block text-[0.78rem] font-bold uppercase tracking-[0.14em] text-ink-300">{s.title}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

/** Vertikale Detail-Zeitleiste: Ziffer bleibt per CSS-sticky im Blick, rechts „Das tun Sie“ / „Das tun wir“ */
export function StepsTimeline({
  eyebrow,
  headline,
  steps,
  details,
  youLabel,
  weLabel,
}: {
  eyebrow: string;
  headline: string;
  steps: Step[];
  details: Detail[];
  youLabel: string;
  weLabel: string;
}) {
  return (
    <Section tone="white" ariaLabelledBy="zeitleiste">
      <div className="mb-12 max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id="zeitleiste" className="mt-4 text-[clamp(2rem,4.2vw,3.4rem)]">
          <Headline text={headline} accent="text-gold-600" />
        </h2>
      </div>
      <ol>
        {steps.map((s, i) => {
          const d = details[i];
          return (
            <li key={s.title} className="relative grid grid-cols-[3.4rem_1fr] gap-x-4 sm:grid-cols-[6.5rem_1fr] sm:gap-x-8 lg:grid-cols-[10rem_1fr] lg:gap-x-12">
              {/* Spalte mit Ziffer + durchgehender Linie */}
              <div className="relative">
                <span aria-hidden="true" className="absolute inset-y-0 left-0 w-px bg-ink-300" />
                <div className="sticky top-24 pl-4 sm:pl-6 lg:top-28">
                  <span className="num-tabular block font-display text-[clamp(2.6rem,7vw,6rem)] font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_#191919]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <svg viewBox="0 0 48 69" aria-hidden="true" className="mt-3 hidden h-8 w-auto sm:block">
                    <path d="M32 3C38 14 56 28 56 48A24 24 0 0 1 8 48C8 28 26 14 32 3Z" transform="translate(-8 -3)" fill="#d4a017" />
                  </svg>
                </div>
              </div>
              <Reveal className="pb-14 pt-1 lg:pb-20">
                <h3 className="text-[clamp(1.5rem,2.6vw,2.2rem)]">
                  <span className="sr-only">Schritt {i + 1}: </span>
                  {s.title}
                </h3>
                <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink-700">{s.text}</p>
                {d && (
                  <div className="mt-7 grid gap-px border border-ink-300 bg-ink-300 md:grid-cols-2">
                    <div className="bg-ivory-100 p-5 sm:p-6">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">{youLabel}</p>
                      <p className="mt-2.5 leading-relaxed text-ink-800">{d.you}</p>
                    </div>
                    <div className="on-dark bg-ink-950 p-5 text-ivory-100 sm:p-6">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-300">{weLabel}</p>
                      <p className="mt-2.5 leading-relaxed text-ink-100">{d.we}</p>
                    </div>
                  </div>
                )}
              </Reveal>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

/** Hinweiskarten im Etikett-Look (Goldkante, gestrichelter Innenrahmen) */
export function LabelCards({ eyebrow, headline, cards }: { eyebrow: string; headline: string; cards: { heading: string; text: string }[] }) {
  return (
    <Section tone="sand" ariaLabelledBy="hinweise">
      <div className="mb-10 max-w-3xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id="hinweise" className="mt-4 text-[clamp(2rem,4.2vw,3.2rem)]">
          <Headline text={headline} accent="text-gold-600" />
        </h2>
      </div>
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
        {cards.map((c, i) => (
          <li key={c.heading} className={i < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}>
            <Reveal delay={i * 60} className="h-full">
              <article className="relative h-full border border-ink-300 bg-ivory-50 p-1.5 shadow-[0_14px_30px_-18px_rgba(25,25,25,0.45)]">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gold-500" />
                <div className="h-full border border-dashed border-ink-300 px-5 pb-6 pt-7 sm:px-6">
                  <p className="num-tabular text-xs font-bold tracking-[0.16em] text-gold-700">NR. {String(i + 1).padStart(2, '0')}</p>
                  <h3 className="mt-2 text-xl leading-snug">{c.heading}</h3>
                  <RichText text={c.text} className="mt-3 text-[0.98rem] text-ink-800 [&_li]:my-1 [&_p]:mb-2.5 [&_p]:leading-relaxed [&_ul]:ml-5 [&_ul]:list-disc" />
                </div>
              </article>
            </Reveal>
          </li>
        ))}
      </ul>
      <p className="mt-8">
        <Link href="/faq" className="link-arrow">
          Weitere Antworten in den häufigen Fragen <IconArrow width={18} height={18} />
        </Link>
      </p>
    </Section>
  );
}
