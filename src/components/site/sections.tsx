import Link from 'next/link';
import type { ReactNode } from 'react';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { IconArrow, IconMinus, IconPhone, IconPlus } from '@/components/ui/icons';
import { PhoneLink } from './PhoneLink';
import { RingsArt } from './HeroArt';
import { JsonLd } from './JsonLd';
import type { Company } from '@/lib/settings';

/** Beschriftung des Haupt-CTAs: „Kostenloses“ nur, wenn der Inhaber die kostenlose Angebotserstellung bestätigt hat. */
export const offerCtaLabel = (c: Pick<Company, 'offerIsFree'>) => (c.offerIsFree ? 'Kostenloses Angebot anfordern' : 'Unverbindliches Angebot anfordern');

export function SectionHead({
  eyebrow,
  headline,
  intro,
  tone = 'light',
  className = '',
  as: Tag = 'h2',
}: {
  eyebrow?: string;
  headline: string;
  intro?: string;
  tone?: 'light' | 'dark';
  className?: string;
  as?: 'h1' | 'h2';
}) {
  return (
    <div className={`max-w-3xl ${className}`}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <Tag className="mt-4 text-[clamp(2rem,4.2vw,3.5rem)]">
        <Headline text={headline} accent={tone === 'dark' ? 'text-gold-400' : 'text-gold-600'} />
      </Tag>
      {intro && <p className={`mt-5 text-lg leading-relaxed ${tone === 'dark' ? 'text-ink-300' : 'text-ink-700'}`}>{intro}</p>}
    </div>
  );
}

/** Kopfbereich der Unterseiten (dunkel) inkl. Brotkrumen und optionalen Aktionen */
export function PageHero({
  eyebrow,
  title,
  intro,
  crumbs,
  actions,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  crumbs: { name: string; path: string }[];
  actions?: ReactNode;
}) {
  return (
    <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
      <RingsArt className="pointer-events-none absolute -right-24 -top-20 hidden h-[34rem] w-[34rem] text-gold-500/20 md:block" />
      <div className="container-site relative py-14 md:py-20 lg:py-24">
        <nav aria-label="Brotkrumen" className="mb-8 text-sm text-ink-300">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">/</span>}
                {i === crumbs.length - 1 ? (
                  <span aria-current="page" className="text-ivory-100">
                    {c.name}
                  </span>
                ) : (
                  <Link href={c.path} className="hover:text-gold-300">
                    {c.name}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </nav>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-4 max-w-4xl text-[clamp(2.4rem,5.6vw,4.6rem)]">
          <Headline text={title} accent="text-gold-400" />
        </h1>
        {intro && <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-200 md:text-xl">{intro}</p>}
        {actions && <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">{actions}</div>}
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

export function HeroActions({ company, ctaLabel, callLabel = 'Jetzt anrufen' }: { company: Company; ctaLabel?: string; callLabel?: string }) {
  return (
    <>
      <Link href="/angebot-anfordern" className="btn btn-primary">
        {ctaLabel || offerCtaLabel(company)}
        <IconArrow width={20} height={20} />
      </Link>
      <PhoneLink href={company.phoneHref} source="hero" className="btn btn-outline">
        <IconPhone width={20} height={20} />
        {callLabel}: {company.phone}
      </PhoneLink>
    </>
  );
}

/** Nummerierte Liste mit Haarlinien (Vorteile u. ä.) */
export function NumberedGrid({ items }: { items: { title: string; text: string }[] }) {
  return (
    <ol className="grid border-t border-ink-200 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((it, i) => (
        <li key={it.title} className="border-b border-ink-200 sm:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r">
          <Reveal className="h-full p-6 sm:p-8" delay={i * 50}>
            <span className="num-tabular font-display text-sm font-bold text-gold-700">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="mt-3 text-xl leading-snug [overflow-wrap:anywhere] hyphens-auto">{it.title}</h3>
            <p className="mt-3 text-[0.98rem] leading-relaxed text-ink-700">{it.text}</p>
          </Reveal>
        </li>
      ))}
    </ol>
  );
}

/** Aufklappbare FAQ (native details/summary: ohne JavaScript bedienbar) */
export function FaqList({ items, ld = true }: { items: { question: string; answer: string }[]; ld?: boolean }) {
  return (
    <div className="divide-y divide-ink-200 border-y border-ink-200">
      {items.map((f) => (
        <details key={f.question} className="group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-left font-display text-lg font-bold leading-snug marker:hidden hover:text-gold-700 [&::-webkit-details-marker]:hidden sm:text-xl">
            {f.question}
            <span className="mt-1 shrink-0 text-gold-700">
              <IconPlus width={22} height={22} className="group-open:hidden" />
              <IconMinus width={22} height={22} className="hidden group-open:block" />
            </span>
          </summary>
          <RichText text={f.answer} className="prose-ok pb-6 pr-10 text-ink-700" />
        </details>
      ))}
      {ld && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: items.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer.replace(/\*\*/g, '') } })),
          }}
        />
      )}
    </div>
  );
}

/** Abschluss-CTA-Band in Öl-Gold */
export function FinalCta({ headline, text, button, company }: { headline: string; text: string; button: string; company: Company }) {
  return (
    <section className="bg-gold-500 text-ink-950">
      <div className="container-site grid gap-8 py-14 md:grid-cols-[1fr_auto] md:items-center md:gap-14 md:py-20">
        <div>
          <h2 className="max-w-3xl text-[clamp(2rem,4.4vw,3.6rem)]">
            <Headline text={headline} accent="text-ink-950 underline decoration-ink-950/30 decoration-4 underline-offset-[6px]" />
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-900">{text}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
          <Link href="/angebot-anfordern" className="btn btn-dark">
            {button}
            <IconArrow width={20} height={20} />
          </Link>
          <PhoneLink href={company.phoneHref} source="final-cta" className="btn border-ink-950 text-ink-950 hover:bg-ink-950 hover:text-ivory-50">
            <IconPhone width={20} height={20} />
            {company.phone}
          </PhoneLink>
        </div>
      </div>
    </section>
  );
}

/** Weißer/elfenbeinfarbener Inhaltsabschnitt */
export function Section({
  children,
  tone = 'ivory',
  id,
  className = '',
  ariaLabelledBy,
}: {
  children: ReactNode;
  tone?: 'ivory' | 'white' | 'sand' | 'dark' | 'darker';
  id?: string;
  className?: string;
  ariaLabelledBy?: string;
}) {
  const bg = { ivory: 'bg-ivory-100', white: 'bg-white', sand: 'bg-ivory-200', dark: 'bg-ink-900 on-dark text-ivory-100', darker: 'bg-ink-950 on-dark text-ivory-100' }[tone];
  return (
    <section id={id} aria-labelledby={ariaLabelledBy} className={`section ${bg} ${className}`}>
      <div className="container-site">{children}</div>
    </section>
  );
}
