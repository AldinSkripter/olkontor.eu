import type { ReactNode } from 'react';
import { HeroActions, Section } from '@/components/site/sections';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { ScaleArt } from '@/components/site/art';
import type { Company } from '@/lib/settings';
import { BigNum, Crumbs, FactorTrack, HairlineBg, Tick } from './bits';
import { parseSection, sentences, stripBold } from './util';
import { ContentSections, type CopySection } from '@/components/site/pages/parts';

type Sec = Record<string, string>;

export function AnkaufHero({
  copy,
  points,
  company,
  crumbs,
}: {
  copy: { eyebrow: string; title: string; intro: string };
  points: { text: string }[];
  company: Company;
  crumbs: { name: string; path: string }[];
}) {
  return (
    <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
      <HairlineBg />
      <div className="container-site relative grid items-center gap-8 py-12 md:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:py-20">
        <div className="min-w-0">
          <Crumbs crumbs={crumbs} />
          <p className="eyebrow mt-9">{copy.eyebrow}</p>
          <h1 className="mt-5 text-[clamp(2.2rem,4.8vw,4.4rem)] leading-[1.04]">
            <Headline text={copy.title} accent="text-gold-400" />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200">{copy.intro}</p>
          <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-2 border-y border-white/15 py-4 text-[0.95rem] font-semibold">
            {points.map((p) => (
              <li key={p.text} className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-2 w-2 bg-gold-500" />
                {p.text}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <HeroActions company={company} />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <ScaleArt />
        </div>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

/** Abschnitt 1: Aussage groß, zweiter Absatz als Randnotiz */
function Statement({ section }: { section: Sec }) {
  const p = parseSection(section.text).paragraphs;
  return (
    <Section tone="white" className="!py-14 lg:!py-24">
      <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-20">
        <Reveal>
          <p className="eyebrow">{section.heading}</p>
          <RichText text={p[0] ?? ''} className="mt-6 font-display text-[clamp(1.5rem,2.9vw,2.4rem)] font-bold leading-[1.22] tracking-[-0.015em] [&_p]:m-0" />
        </Reveal>
        {p.length > 1 && (
          <Reveal delay={90} className="self-end">
            <aside className="border-l-4 border-gold-500 bg-ivory-100 p-6 sm:p-8">
              <RichText text={p.slice(1).join('\n\n')} className="text-[1.02rem] leading-relaxed text-ink-800 [&_p]:mb-3 [&_p:last-child]:mb-0" />
            </aside>
          </Reveal>
        )}
      </div>
    </Section>
  );
}

const TRACK_POS = [72, 38, 56, 84, 30, 62];

/** Abschnitt 2: Faktoren als Karten mit „Regler“-Optik */
function Factors({ section, caption }: { section: Sec; caption: string }) {
  const parsed = parseSection(section.text);
  if (parsed.bullets.length < 2) return null;
  return (
    <Section tone="dark" ariaLabelledBy="faktoren">
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
        <div>
          <p className="eyebrow">Einflussfaktoren</p>
          <h2 id="faktoren" className="mt-4 max-w-2xl text-[clamp(1.9rem,3.8vw,3.1rem)]">
            {section.heading}
          </h2>
        </div>
        {parsed.lead[0] && <p className="max-w-xl text-lg leading-relaxed text-ink-300">{stripBold(parsed.lead[0])}</p>}
      </div>
      <ol className="mt-12 grid gap-px border border-white/15 bg-white/15 sm:grid-cols-2 xl:grid-cols-5">
        {parsed.bullets.map((b, i) => (
          <li key={b.strong ?? b.text} className="bg-ink-900">
            <Reveal delay={i * 70} className="h-full p-6">
              <BigNum n={i + 1} tone="gold" className="text-5xl" />
              <h3 className="mt-5 text-xl text-ivory-50">{b.strong ?? b.text}</h3>
              {b.strong && <p className="mt-2 text-[0.97rem] leading-relaxed text-ink-300">{b.text}</p>}
              <FactorTrack pos={TRACK_POS[i % TRACK_POS.length]} />
            </Reveal>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-col gap-2 border-t border-white/15 pt-6 text-[0.98rem] text-ink-300 sm:flex-row sm:items-start sm:justify-between sm:gap-10">
        <RichText text={parsed.tail.join('\n\n')} className="max-w-xl font-semibold text-ivory-100 [&_p]:m-0" />
        <p className="max-w-md">{caption}</p>
      </div>
    </Section>
  );
}

/** Abschnitt 3: vertikale Zeitleiste mit sticky Überschrift; Schritte entstehen aus den Sätzen des Textes */
function OfferTimeline({ section, labels }: { section: Sec; labels: { label: string }[] }) {
  const parsed = parseSection(section.text);
  let steps = parsed.paragraphs.flatMap(sentences);
  if (steps.length < 2) steps = parsed.paragraphs;
  return (
    <Section tone="ivory" ariaLabelledBy="angebot-ablauf">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow">Ablauf</p>
          <h2 id="angebot-ablauf" className="mt-4 text-[clamp(1.9rem,3.8vw,3.1rem)]">
            {section.heading}
          </h2>
        </div>
        <ol className="relative">
          <span aria-hidden="true" className="absolute bottom-3 left-[1.4rem] top-3 w-px bg-ink-300" />
          {steps.map((s, i) => (
            <li key={s} className="relative pb-10 pl-[4.4rem] last:pb-0">
              <Reveal delay={i * 80}>
                <span className="absolute left-0 top-0 grid h-11 w-11 place-items-center border-2 border-ink-950 bg-gold-500 font-display text-lg font-extrabold">{i + 1}</span>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">{labels[i]?.label ?? `Schritt ${i + 1}`}</p>
                <RichText text={s} className="mt-1.5 text-[1.15rem] leading-relaxed text-ink-900 sm:text-[1.25rem] [&_p]:m-0" />
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

/** Abschnitt 4: Checkliste „Welche Angaben uns helfen“ */
function Checklist({ section }: { section: Sec }) {
  const parsed = parseSection(section.text);
  if (parsed.bullets.length < 2) return <ContentSections sections={[section as CopySection]} startTone="white" />;
  return (
    <Section tone="white" ariaLabelledBy="angaben">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <p className="eyebrow">Checkliste</p>
          <h2 id="angaben" className="mt-4 text-[clamp(1.8rem,3.4vw,2.8rem)]">
            {section.heading}
          </h2>
          {parsed.lead.length > 0 && <RichText text={parsed.lead.join('\n\n')} className="mt-5 text-ink-700" />}
        </div>
        <ul className="grid gap-px border-2 border-ink-950 bg-ink-950 sm:grid-cols-2">
          {parsed.bullets.map((b, i) => (
            <li key={b.text} className="bg-white">
              <Reveal delay={i * 45} className="flex gap-3.5 p-5 sm:p-6">
                <Tick />
                <span className="text-[1rem] leading-snug">{b.strong ? `${b.strong}: ${b.text}` : b.text}</span>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/** Abschnitt 5: Schlussaussage als Zitatband */
function ClosingBand({ section }: { section: Sec }) {
  return (
    <section className="bg-gold-100">
      <div className="container-site py-12 lg:py-16">
        <div className="mx-auto grid max-w-5xl gap-4 border-l-[6px] border-ink-950 pl-6 lg:grid-cols-[0.5fr_1fr] lg:gap-14 lg:pl-10">
          <h2 className="font-display text-xl font-bold lg:text-2xl">{section.heading}</h2>
          <RichText text={section.text} className="text-[1.12rem] leading-relaxed text-ink-900 [&_p]:mb-3" />
        </div>
      </div>
    </section>
  );
}

export function AnkaufBody({ sections, caption, stepLabels }: { sections: Sec[]; caption: string; stepLabels: { label: string }[] }): ReactNode {
  const [s0, s1, s2, s3, s4, ...rest] = sections;
  return (
    <>
      {s0 && <Statement section={s0} />}
      {s1 && (parseSection(s1.text).bullets.length >= 2 ? <Factors section={s1} caption={caption} /> : <ContentSections sections={[s1 as CopySection]} startTone="ivory" />)}
      {s2 && <OfferTimeline section={s2} labels={stepLabels} />}
      {s3 && <Checklist section={s3} />}
      {s4 && <ClosingBand section={s4} />}
      {rest.length > 0 && <ContentSections sections={rest as CopySection[]} startTone="white" />}
    </>
  );
}
