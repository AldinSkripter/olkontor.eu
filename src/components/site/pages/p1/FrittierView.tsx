import { HeroActions, Section } from '@/components/site/sections';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { FryerArt } from '@/components/site/art';
import { IconAlert, IconArrow } from '@/components/ui/icons';
import { PhoneLink } from '@/components/site/PhoneLink';
import { offerCtaLabel } from '@/components/site/sections';
import Link from 'next/link';
import type { Company } from '@/lib/settings';
import { BigNum, Crumbs, Tick } from './bits';
import { parseSection, sentences } from './util';
import { ContentSections, type CopySection } from '@/components/site/pages/parts';

type Sec = Record<string, string>;

/** Goldener Hero: Text links, FryerArt auf dunkler Karte mit hartem Versatzschatten rechts */
export function FrittierHero({ copy, company, crumbs }: { copy: { eyebrow: string; title: string; intro: string }; company: Company; crumbs: { name: string; path: string }[] }) {
  return (
    <section className="relative overflow-hidden bg-gold-500 text-ink-950">
      <div className="container-site grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <Crumbs crumbs={crumbs} tone="gold" />
          <p className="mt-9 inline-flex items-center gap-3 text-[0.8125rem] font-bold uppercase tracking-[0.14em] before:h-0.5 before:w-8 before:bg-ink-950 before:content-['']">{copy.eyebrow}</p>
          <h1 className="mt-5 text-[clamp(2.2rem,4.9vw,4.5rem)] leading-[1.03]">
            <Headline text={copy.title} accent="text-ink-950 underline decoration-ink-950/35 decoration-[5px] underline-offset-[8px]" />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-900 md:text-xl">{copy.intro}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link href="/angebot-anfordern" className="btn btn-dark">
              {offerCtaLabel(company)}
              <IconArrow width={20} height={20} />
            </Link>
            <PhoneLink href={company.phoneHref} source="frittier-hero" className="btn border-ink-950 text-ink-950 hover:bg-ink-950 hover:text-ivory-50">
              {company.phone}
            </PhoneLink>
          </div>
        </div>
        <div className="on-dark relative mx-auto w-full max-w-md bg-ink-950 p-3 shadow-[10px_10px_0_0_#191919] sm:p-5 lg:max-w-none lg:shadow-[14px_14px_0_0_#f2cc60]">
          <FryerArt />
        </div>
      </div>
    </section>
  );
}

/** Abschnitt 0: Alltagsfall – erster Absatz groß, zweiter als Randnotiz */
function LeadBlock({ section }: { section: Sec }) {
  const p = parseSection(section.text).paragraphs;
  return (
    <Section tone="white" className="!py-14 lg:!py-20">
      <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
        <Reveal>
          <p className="eyebrow">Praxis</p>
          <h2 className="mt-4 text-[clamp(1.7rem,3vw,2.5rem)]">{section.heading}</h2>
        </Reveal>
        <Reveal delay={70}>
          <RichText text={p[0] ?? ''} className="text-[clamp(1.2rem,2vw,1.6rem)] font-semibold leading-snug [&_p]:mb-5" />
          {p.length > 1 && <RichText text={p.slice(1).join('\n\n')} className="border-l-4 border-gold-500 pl-5 text-[1.05rem] leading-relaxed text-ink-700 [&_p]:mb-3" />}
        </Reveal>
      </div>
    </Section>
  );
}

/** Abschnitt 1 + p1-Schritte: horizontale Zeitleiste „Ölwechsel → Abholung“ */
function Timeline({ section, title, steps }: { section: Sec | undefined; title: string; steps: { title: string; text: string }[] }) {
  const parsed = section ? parseSection(section.text) : null;
  return (
    <section className="on-dark bg-ink-950 text-ivory-100" aria-labelledby="zeitleiste">
      <div className="container-site py-14 lg:py-20">
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <p className="eyebrow">{section?.heading ?? 'Ablauf'}</p>
            <h2 id="zeitleiste" className="mt-4 text-[clamp(1.9rem,3.8vw,3.1rem)]">
              <Headline text={title} accent="text-gold-400" />
            </h2>
          </div>
          {parsed && <RichText text={parsed.paragraphs.join('\n\n')} className="max-w-xl text-[1.05rem] leading-relaxed text-ink-300 [&_p]:mb-3" />}
        </div>
      </div>
      <div className="relative border-t border-white/15">
        <div className="overflow-x-auto pb-2 [scrollbar-color:#d4a017_transparent] [scrollbar-width:thin]" tabIndex={0} role="region" aria-label="Zeitleiste vom Ölwechsel zur Abholung">
          <ol className="container-site flex min-w-max snap-x gap-0 pb-12 pt-12 md:grid md:min-w-0 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="relative w-[17rem] shrink-0 snap-start pr-6 md:w-auto">
                <span aria-hidden="true" className="absolute left-0 right-0 top-[1.15rem] h-px bg-gold-500/60" />
                <Reveal delay={i * 90}>
                  <span className="relative z-10 grid h-9 w-9 place-items-center border-2 border-gold-500 bg-ink-950 font-display text-sm font-extrabold text-gold-400">{i + 1}</span>
                  <BigNum n={i + 1} tone="gold" className="absolute -top-1 right-8 text-[3.6rem] opacity-30 md:right-10" />
                  <h3 className="mt-6 text-xl text-ivory-50">{s.title}</h3>
                  <p className="mt-2 text-[0.97rem] leading-relaxed text-ink-300">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Abschnitt 2: Checkliste (vorbereiten) vs. gemeinsam klären */
function PrepareClarify({
  section,
  prepareTitle,
  clarifyTitle,
  clarifyLead,
  clarify,
}: {
  section: Sec;
  prepareTitle: string;
  clarifyTitle: string;
  clarifyLead: string;
  clarify: { text: string }[];
}) {
  const parsed = parseSection(section.text);
  if (parsed.bullets.length < 2) return <ContentSections sections={[section as CopySection]} startTone="white" />;
  return (
    <Section tone="sand" ariaLabelledBy="sammeln">
      <div className="max-w-3xl">
        <p className="eyebrow">Empfehlungen</p>
        <h2 id="sammeln" className="mt-4 text-[clamp(1.9rem,3.8vw,3.1rem)]">
          {section.heading}
        </h2>
      </div>
      <div className="mt-10 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <Reveal className="border-2 border-ink-950 bg-white p-6 sm:p-9">
          <h3 className="text-2xl">{prepareTitle}</h3>
          {parsed.lead.length > 0 && <p className="mt-2 text-[0.97rem] text-ink-600">{parsed.lead.join(' ')}</p>}
          <ul className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {parsed.bullets.map((b) => (
              <li key={b.text} className="flex gap-3.5">
                <Tick />
                <span className="leading-snug">{b.strong ? `${b.strong}: ${b.text}` : b.text}</span>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={100} className="on-dark bg-ink-950 p-6 text-ivory-100 sm:p-9">
          <h3 className="text-2xl text-gold-300">{clarifyTitle}</h3>
          <p className="mt-2 text-[0.97rem] text-ink-300">{clarifyLead}</p>
          <ul className="mt-6 space-y-4">
            {clarify.map((c) => (
              <li key={c.text} className="flex gap-3 border-t border-white/15 pt-4 first:border-t-0 first:pt-0">
                <IconArrow width={20} height={20} className="mt-0.5 shrink-0 text-gold-400" />
                <span className="leading-snug">{c.text}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
      {parsed.tail.length > 0 && <RichText text={parsed.tail.join('\n\n')} className="mt-6 text-sm text-ink-700" />}
    </Section>
  );
}

/** Abschnitt 3: Bratöl, kompakt */
function BratoelBand({ section }: { section: Sec }) {
  return (
    <Section tone="white" className="!py-12 lg:!py-16">
      <div className="grid items-start gap-6 border-y-2 border-ink-950 py-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16 lg:py-10">
        <h2 className="text-[clamp(1.5rem,2.6vw,2.2rem)]">{section.heading}</h2>
        <RichText text={section.text} className="text-[1.05rem] leading-relaxed text-ink-800 [&_p]:mb-3" />
      </div>
    </Section>
  );
}

/** Abschnitt 4: Rhythmus – zwei Optionen als Karten (Sätze des Textes) */
function Rhythm({ section, labels }: { section: Sec; labels: { label: string }[] }) {
  const s = parseSection(section.text).paragraphs.flatMap(sentences);
  if (s.length < 2) return <ContentSections sections={[section as CopySection]} startTone="ivory" />;
  return (
    <Section tone="ivory" ariaLabelledBy="rhythmus">
      <h2 id="rhythmus" className="max-w-3xl text-[clamp(1.8rem,3.4vw,2.8rem)]">
        {section.heading}
      </h2>
      <div className="mt-9 grid gap-px border-2 border-ink-950 bg-ink-950 md:grid-cols-2">
        {s.map((t, i) => (
          <Reveal key={t} delay={i * 80} className="bg-white p-7 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">{labels[i]?.label ?? `Option ${i + 1}`}</p>
            <p className="mt-3 text-[1.15rem] leading-relaxed">{t}</p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

/** Sicherheitshinweis: eigene Gestaltung (Warnstreifen in Gold) */
export function SafetyNotice({ title, text }: { title: string; text: string }) {
  if (!title && !text) return null;
  return (
    <section className="bg-white py-10 lg:py-14">
      <div className="container-site">
        <div className="relative mx-auto flex max-w-4xl gap-5 border-2 border-ink-950 bg-gold-50 p-6 sm:p-9">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-2 bg-[repeating-linear-gradient(135deg,#191919_0_14px,#d4a017_14px_28px)]" />
          <span className="mt-2 grid h-12 w-12 shrink-0 place-items-center bg-ink-950 text-gold-400">
            <IconAlert width={26} height={26} />
          </span>
          <div className="pt-1">
            <h2 className="text-xl sm:text-2xl">{title}</h2>
            <RichText text={text} className="mt-2 max-w-2xl text-[1.02rem] leading-relaxed text-ink-800 [&_p]:mb-2" />
          </div>
        </div>
      </div>
    </section>
  );
}

export function FrittierBody({
  sections,
  p1,
}: {
  sections: Sec[];
  p1: {
    timelineTitle: string;
    timeline: Record<string, string>[];
    prepareTitle: string;
    clarifyTitle: string;
    clarifyLead: string;
    clarify: Record<string, string>[];
    optionLabels: Record<string, string>[];
  };
}) {
  const [s0, s1, s2, s3, s4, ...rest] = sections;
  return (
    <>
      {s0 && <LeadBlock section={s0} />}
      <Timeline section={s1} title={p1.timelineTitle} steps={p1.timeline as { title: string; text: string }[]} />
      {s2 && <PrepareClarify section={s2} prepareTitle={p1.prepareTitle} clarifyTitle={p1.clarifyTitle} clarifyLead={p1.clarifyLead} clarify={p1.clarify as { text: string }[]} />}
      {s3 && <BratoelBand section={s3} />}
      {s4 && <Rhythm section={s4} labels={p1.optionLabels as { label: string }[]} />}
      {rest.length > 0 && <ContentSections sections={rest as CopySection[]} startTone="white" />}
    </>
  );
}

export { HeroActions };
