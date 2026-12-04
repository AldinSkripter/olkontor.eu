import Link from 'next/link';
import type { Service } from '@/generated/prisma/client';
import { HeroActions, Section } from '@/components/site/sections';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { IconArrow } from '@/components/ui/icons';
import type { Company } from '@/lib/settings';
import { BigNum, Crumbs } from './bits';
import type { CopySection } from '@/components/site/pages/parts';

type Decision = { title: string; text: string; href: string };

export type LeistungenCopy = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: Record<string, string>[];
  decisionTitle: string;
  decisions: Record<string, string>[];
};
export type LeistungenLabels = { indexLabel: string; matrixTitle: string; matrixService: string; principlesTitle: string };

/** Heller, editorialer Hero: riesige Typografie links, „Leistungs-Index“ rechts */
export function LeistungenHero({
  copy,
  labels,
  services,
  company,
  crumbs,
}: {
  copy: LeistungenCopy;
  labels: LeistungenLabels;
  services: Service[];
  company: Company;
  crumbs: { name: string; path: string }[];
}) {
  return (
    <section className="relative overflow-hidden border-b border-ink-200 bg-ivory-100">
      <div className="container-site grid gap-12 py-12 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
        <div className="min-w-0">
          <Crumbs crumbs={crumbs} tone="light" />
          <p className="eyebrow mt-10">{copy.eyebrow}</p>
          <h1 className="mt-5 text-[clamp(2.3rem,5.4vw,5rem)] leading-[1] tracking-[-0.03em] [hyphens:auto] lg:[hyphens:manual]">
            <Headline text={copy.title} accent="text-gold-600" />
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink-700 md:text-xl">{copy.intro}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <HeroActions company={company} />
          </div>
        </div>

        <aside aria-labelledby="leistungs-index" className="min-w-0 self-end">
          <div className="flex items-baseline justify-between border-b-2 border-ink-950 pb-3">
            <h2 id="leistungs-index" className="font-sans text-xs font-bold uppercase tracking-[0.18em]">
              {labels.indexLabel}
            </h2>
            <span className="num-tabular text-xs font-bold text-ink-600" aria-hidden="true">
              {String(services.length).padStart(2, '0')}
            </span>
          </div>
          <ol>
            {services.map((s, i) => {
              const inner = (
                <>
                  <BigNum n={i + 1} className="w-[3.2rem] shrink-0 text-[2.6rem] sm:w-[4.2rem] sm:text-[3.4rem]" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg font-bold leading-snug sm:text-xl">{s.title}</span>
                    <span className="mt-1 hidden text-sm leading-relaxed text-ink-700 sm:block">{s.summary}</span>
                  </span>
                  {s.href && <IconArrow width={22} height={22} className="shrink-0 text-gold-700 transition-transform duration-300 group-hover:translate-x-1.5" />}
                </>
              );
              return (
                <li key={s.id} className="border-b border-ink-300">
                  {s.href ? (
                    <Link href={s.href} className="group flex items-center gap-4 py-4 transition-[padding,background-color] duration-300 hover:bg-white hover:pl-3 sm:gap-5 sm:py-5">
                      {inner}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-4 py-4 sm:gap-5 sm:py-5">{inner}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </section>
  );
}

/** Grundsätze (die Textabschnitte der Seite) als dreispaltiger Editorial-Block */
export function Principles({ sections, title }: { sections: CopySection[]; title: string }) {
  return (
    <Section tone="white" ariaLabelledBy="grundsaetze">
      <h2 id="grundsaetze" className="max-w-3xl text-[clamp(2rem,4vw,3.2rem)]">
        <Headline text={title} accent="text-gold-600" />
      </h2>
      <div className="mt-12 grid gap-px bg-ink-200 lg:grid-cols-3">
        {sections.map((s, i) => (
          <Reveal key={s.heading} delay={i * 80} className="bg-white pb-2 pr-0 pt-0 lg:pr-8">
            <div className="border-t-4 border-gold-500 pt-6 lg:pt-7">
              <BigNum n={i + 1} className="text-6xl" />
              <h3 className="mt-5 text-xl leading-snug sm:text-2xl">{s.heading}</h3>
              <RichText text={s.text} className="mt-4 text-[1rem] leading-relaxed text-ink-700 [&_p]:mb-3 [&_ul]:my-3" />
            </div>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

/** Entscheidungshilfe als Matrix „Situation → Leistung“ */
export function DecisionMatrix({
  headline,
  decisions,
  labels,
  services,
  related,
  linkLabels,
}: {
  headline: string;
  decisions: Decision[];
  labels: LeistungenLabels;
  services: Service[];
  related: Record<string, string>[];
  /** weitere bekannte Link-Beschriftungen (z. B. Footer-Leistungslinks) */
  linkLabels: Record<string, string>[];
}) {
  const target = (href: string) =>
    services.find((s) => s.href === href)?.title ?? linkLabels.find((r) => r.href === href)?.label ?? related.find((r) => r.href === href)?.title ?? href;
  return (
    <Section tone="sand" ariaLabelledBy="entscheidung">
      <h2 id="entscheidung" className="max-w-3xl text-[clamp(1.9rem,3.8vw,3rem)]">
        <Headline text={headline} accent="text-gold-600" />
      </h2>
      <div className="mt-10 border-2 border-ink-950 bg-white">
        <div className="hidden grid-cols-[1.1fr_1.3fr_0.9fr] border-b-2 border-ink-950 bg-ink-950 px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-gold-300 md:grid">
          <span>{labels.matrixTitle}</span>
          <span>Was dann hilft</span>
          <span>{labels.matrixService}</span>
        </div>
        <ul className="divide-y divide-ink-200">
          {decisions.map((d, i) => (
            <li key={d.href + d.title}>
              <Reveal delay={i * 50}>
                <Link
                  href={d.href}
                  className="group grid gap-3 px-5 py-5 transition-colors hover:bg-gold-50 md:grid-cols-[1.1fr_1.3fr_0.9fr] md:items-center md:gap-6 md:px-6 md:py-6"
                >
                  <span className="font-display text-lg font-bold leading-snug sm:text-xl">
                    <span className="num-tabular mr-3 text-sm font-bold text-gold-700" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {d.title}
                  </span>
                  <span className="text-[0.98rem] leading-relaxed text-ink-700">{d.text}</span>
                  <span className="inline-flex items-center gap-3 font-bold md:justify-between">
                    <span className="inline-flex items-center gap-2 border-b-2 border-gold-500 pb-0.5">{target(d.href)}</span>
                    <IconArrow width={22} height={22} className="shrink-0 text-gold-700 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
