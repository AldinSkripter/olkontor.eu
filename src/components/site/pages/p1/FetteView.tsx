import Link from 'next/link';
import type { OilType } from '@/generated/prisma/client';
import { HeroActions, Section } from '@/components/site/sections';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { ContainersArt } from '@/components/site/art';
import { IconClose, IconInfo } from '@/components/ui/icons';
import type { Company } from '@/lib/settings';
import { Crumbs, Tick } from './bits';
import { parseSection } from './util';

type Sec = Record<string, string>;

/** Sand-farbener Hero: Kunstkarte links (dunkel mit goldener Kante), Text rechts */
export function FetteHero({ copy, company, crumbs }: { copy: { eyebrow: string; title: string; intro: string }; company: Company; crumbs: { name: string; path: string }[] }) {
  return (
    <section className="relative overflow-hidden bg-ivory-200">
      <div className="container-site grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:py-20">
        <div className="on-dark order-2 mx-auto w-full max-w-md border-t-[10px] border-gold-500 bg-ink-950 p-3 sm:p-5 lg:order-1 lg:max-w-none">
          <ContainersArt />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <Crumbs crumbs={crumbs} tone="light" />
          <p className="eyebrow mt-9">{copy.eyebrow}</p>
          <h1 className="mt-5 text-[clamp(2.2rem,4.8vw,4.4rem)] leading-[1.04]">
            <Headline text={copy.title} accent="text-gold-600" />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-800 md:text-xl">{copy.intro}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <HeroActions company={company} />
          </div>
        </div>
      </div>
      <div className="h-1 bg-ink-950" aria-hidden="true" />
    </section>
  );
}

type Labels = {
  colAccepted: string;
  colAsk: string;
  colNo: string;
  askItems: Record<string, string>[];
  noItems: Record<string, string>[];
  noHint: string;
};

/** Dreispaltige Gegenüberstellung: angenommen / nach Rücksprache / nicht angenommen */
export function OilMatrix({ headline, intro, oils, labels, noteTitle, noteText }: { headline: string; intro: string; oils: OilType[]; labels: Labels; noteTitle: string; noteText: string }) {
  const accepted = oils.filter((o) => o.acceptedHint);
  const noTexts = labels.noItems.map((n) => n.title.toLowerCase());
  const extraNo = oils.filter((o) => !o.acceptedHint && !noTexts.some((t) => o.label.toLowerCase().includes(t)));
  return (
    <Section tone="white" ariaLabelledBy="matrix">
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
        <h2 id="matrix" className="max-w-2xl text-[clamp(1.9rem,3.8vw,3.1rem)]">
          <Headline text={headline} accent="text-gold-600" />
        </h2>
        <p className="max-w-xl text-lg leading-relaxed text-ink-700">{intro}</p>
      </div>

      <div className="mt-12 grid gap-px border-2 border-ink-950 bg-ink-950 lg:grid-cols-3">
        {/* 1 – angenommen */}
        <Reveal className="bg-white">
          <div className="h-full border-t-8 border-gold-500 p-6 sm:p-8">
            <h3 className="flex items-center gap-3 text-xl">
              <Tick /> {labels.colAccepted}
            </h3>
            <ul className="mt-6 space-y-4">
              {accepted.map((o) => (
                <li key={o.id} className="border-t border-ink-200 pt-4 first:border-t-0 first:pt-0">
                  <p className="font-display text-lg font-bold leading-snug">{o.label}</p>
                  {o.description && <p className="mt-0.5 text-[0.95rem] text-ink-600">{o.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        {/* 2 – Rücksprache */}
        <Reveal delay={80} className="bg-ivory-100">
          <div className="h-full border-t-8 border-ink-400 p-6 sm:p-8">
            <h3 className="flex items-center gap-3 text-xl">
              <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center bg-ink-400 text-ink-950">
                <IconInfo width={16} height={16} />
              </span>
              {labels.colAsk}
            </h3>
            <ul className="mt-6 space-y-4">
              {labels.askItems.map((a) => (
                <li key={a.title} className="border-t border-ink-300 pt-4 first:border-t-0 first:pt-0">
                  <p className="font-display text-lg font-bold leading-snug">{a.title}</p>
                  {a.text && <p className="mt-0.5 text-[0.95rem] text-ink-700">{a.text}</p>}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
        {/* 3 – nicht angenommen */}
        <Reveal delay={160} className="on-dark bg-ink-950 text-ivory-100">
          <div className="h-full border-t-8 border-danger-600 p-6 sm:p-8">
            <h3 className="flex items-center gap-3 text-xl text-ivory-50">
              <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center bg-danger-600 text-white">
                <IconClose width={15} height={15} strokeWidth={2.6} />
              </span>
              {labels.colNo}
            </h3>
            <ul className="mt-6 space-y-4">
              {[...labels.noItems.map((n) => n.title), ...extraNo.map((o) => o.label)].map((t) => (
                <li key={t} className="border-t border-white/15 pt-4 font-display text-lg font-bold leading-snug first:border-t-0 first:pt-0">
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[0.92rem] leading-relaxed text-ink-300">{labels.noHint}</p>
          </div>
        </Reveal>
      </div>

      {(noteTitle || noteText) && (
        <div className="mt-8 flex flex-col gap-1 border-l-[6px] border-gold-500 bg-ivory-100 px-6 py-5 sm:flex-row sm:items-baseline sm:gap-6">
          <p className="font-display text-lg font-bold">{noteTitle}</p>
          <p className="text-[0.98rem] text-ink-800">{noteText}</p>
        </div>
      )}
    </Section>
  );
}

/** Lesespalte mit Randnotizen: links Nummer + Überschrift, rechts der Text in angenehmer Zeilenlänge */
export function ReadingColumn({ sections, label }: { sections: Sec[]; label: string }) {
  return (
    <section className="bg-ivory-100 py-12 lg:py-20" aria-label="Hintergrundwissen">
      <div className="container-site">
        <div className="mx-auto max-w-5xl divide-y divide-ink-300 border-y border-ink-300">
          {sections.map((s, i) => {
            const parsed = parseSection(s.text);
            const [first, ...others] = parsed.paragraphs;
            return (
              <Reveal key={s.heading} className="grid gap-4 py-9 md:grid-cols-[13rem_1fr] md:gap-12 lg:py-12">
                <div className="md:sticky md:top-28 md:self-start">
                  <p className="num-tabular text-xs font-bold uppercase tracking-[0.16em] text-gold-700">
                    {label} {String(i + 1).padStart(2, '0')}
                  </p>
                  <h2 className="mt-2 border-t-2 border-gold-500 pt-3 text-xl leading-snug">{s.heading}</h2>
                </div>
                <div className="max-w-[40rem]">
                  {first && <RichText text={first} className="text-[1.2rem] font-medium leading-snug text-ink-950 [&_p]:mb-4" />}
                  {parsed.bullets.length > 0 && (
                    <ul className="mb-4 space-y-2 text-[1.02rem]">
                      {parsed.bullets.map((b) => (
                        <li key={b.text} className="flex gap-3">
                          <span aria-hidden="true" className="mt-2.5 h-2 w-2 shrink-0 bg-gold-500" />
                          {b.strong ? `${b.strong}: ${b.text}` : b.text}
                        </li>
                      ))}
                    </ul>
                  )}
                  {others.length > 0 && <RichText text={others.join('\n\n')} className="text-[1.02rem] leading-relaxed text-ink-800 [&_p]:mb-3" />}
                </div>
              </Reveal>
            );
          })}
        </div>
        <p className="mx-auto mt-6 max-w-5xl text-sm text-ink-600">
          Fragen zu Einzelfällen?{' '}
          <Link href="/faq" className="font-bold underline decoration-gold-500 decoration-2 underline-offset-4">
            Häufige Fragen ansehen
          </Link>
        </p>
      </div>
    </section>
  );
}
