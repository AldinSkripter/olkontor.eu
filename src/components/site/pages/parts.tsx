import Link from 'next/link';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { IconArrow } from '@/components/ui/icons';
import { Section, SectionHead } from '@/components/site/sections';

export type CopySection = { heading: string; text: string };
export type CopyRelated = { title: string; text: string; href: string };

/** Textabschnitte im Wechsel heller/elfenbeinfarbener Bänder: links sticky Überschrift, rechts Fließtext. */
export function ContentSections({ sections, startTone = 'white' }: { sections: CopySection[]; startTone?: 'white' | 'ivory' }) {
  return (
    <>
      {sections.map((s, i) => {
        const light = (i % 2 === 0) === (startTone === 'white');
        return (
          <Section key={s.heading} tone={light ? 'white' : 'ivory'} className="!py-12 lg:!py-[4.5rem]">
            <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
              <Reveal>
                <h2 className="text-[clamp(1.5rem,2.6vw,2.2rem)] lg:sticky lg:top-28">
                  <span className="num-tabular mb-3 block text-sm font-bold text-gold-700">{String(i + 1).padStart(2, '0')}</span>
                  {s.heading}
                </h2>
              </Reveal>
              <Reveal delay={60}>
                <RichText text={s.text} className="prose-ok max-w-none text-[1.05rem] text-ink-800 [&_li]:my-1.5 [&_p]:leading-relaxed" />
              </Reveal>
            </div>
          </Section>
        );
      })}
    </>
  );
}

/** Hinweisbox im Stil der Abgrenzung auf der Startseite (dunkel, scharfkantig) */
export function Callout({ title, text, label = 'Wichtig' }: { title: string; text: string; label?: string }) {
  if (!title && !text) return null;
  return (
    <Section tone="sand" className="!py-10 lg:!py-14">
      <div className="on-dark mx-auto max-w-4xl border-l-4 border-gold-500 bg-ink-950 p-7 text-ivory-100 sm:p-10">
        <p className="eyebrow">{label}</p>
        <h2 className="mt-4 text-2xl text-gold-300 sm:text-3xl">{title}</h2>
        <RichText text={text} className="mt-4 max-w-2xl text-[1.02rem] leading-relaxed text-ink-200 [&_p]:mb-3" />
      </div>
    </Section>
  );
}

export function RelatedLinks({ title = 'Weiterführend', links }: { title?: string; links: CopyRelated[] }) {
  if (!links.length) return null;
  return (
    <Section tone="ivory" className="!py-12 lg:!py-16">
      <SectionHead headline={`**${title}**`} className="mb-8" />
      <ul className="grid gap-px border border-ink-200 bg-ink-200 md:grid-cols-3">
        {links.map((l, i) => (
          <li key={l.href + l.title} className="bg-white">
            <Reveal delay={i * 60} className="h-full">
              <Link href={l.href} className="group flex h-full flex-col p-6 transition-colors hover:bg-gold-50 sm:p-7">
                <h3 className="text-xl">{l.title}</h3>
                <p className="mt-2 flex-1 text-[0.97rem] leading-relaxed text-ink-700">{l.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold">
                  Ansehen <IconArrow width={18} height={18} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Auswahlliste „Situation → passende Seite“ (Entscheidungshilfe, Betriebsarten-Hub) */
export function ChoiceList({ headline, choices, tone = 'ivory' }: { headline: string; choices: CopyRelated[]; tone?: 'ivory' | 'white' }) {
  return (
    <Section tone={tone}>
      <h2 className="max-w-3xl text-[clamp(1.8rem,3.6vw,2.8rem)]">
        <Headline text={headline} accent="text-gold-600" />
      </h2>
      <ul className="mt-10 border-t border-ink-300">
        {choices.map((c, i) => (
          <li key={c.href + c.title} className="border-b border-ink-300">
            <Reveal delay={i * 50}>
              <Link href={c.href} className="group grid items-center gap-2 py-5 transition-colors hover:bg-white/70 sm:grid-cols-[1fr_auto] sm:gap-8 sm:px-3 sm:py-6">
                <span>
                  <span className="block font-display text-xl font-bold sm:text-2xl">{c.title}</span>
                  <span className="mt-1 block max-w-2xl text-[0.98rem] text-ink-700">{c.text}</span>
                </span>
                <IconArrow width={22} height={22} className="hidden text-gold-700 transition-transform group-hover:translate-x-1 sm:block" />
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}

