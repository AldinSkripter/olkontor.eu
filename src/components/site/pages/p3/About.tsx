import Link from 'next/link';
import type { ReactNode } from 'react';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { PhoneLink } from '@/components/site/PhoneLink';
import { Section } from '@/components/site/sections';
import { BrandWordmarkArt } from '@/components/site/art/p3-brand';
import { IconArrow, IconMail, IconPhone, IconPin } from '@/components/ui/icons';
import { Crumbs } from './Crumbs';

type Sec = { heading: string; text: string };

/** Dunkler Hero mit der großen Wortmarke als Gestaltungselement */
export function AboutHero({
  eyebrow,
  title,
  intro,
  crumbs,
  actions,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  crumbs: { name: string; path: string }[];
  actions: ReactNode;
}) {
  return (
    <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
      <div className="container-site relative grid gap-10 py-14 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-8 lg:py-24">
        <div>
          <Crumbs crumbs={crumbs} className="mb-8" />
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 text-[clamp(2.3rem,5vw,4.3rem)]">
            <Headline text={title} accent="text-gold-400" />
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200">{intro}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div>
        </div>
        <div className="relative border-l border-white/15 pl-6 sm:pl-10 lg:pl-12">
          <BrandWordmarkArt className="mx-auto h-auto w-full max-w-md lg:max-w-none" />
        </div>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

/** Erster Abschnitt als große Aussage (Lead) */
export function LeadStatement({ section }: { section: Sec }) {
  return (
    <Section tone="white" ariaLabelledBy="lead">
      <div className="grid gap-6 lg:grid-cols-[0.5fr_1.5fr] lg:gap-16">
        <h2 id="lead" className="eyebrow self-start">
          {section.heading}
        </h2>
        <Reveal>
          <RichText
            text={section.text}
            className="max-w-3xl font-display text-[clamp(1.35rem,2.5vw,2rem)] font-semibold leading-snug tracking-tight [&_p]:mb-5 [&_p:last-child]:text-[0.55em] [&_p:last-child]:font-normal [&_p:last-child]:leading-relaxed [&_p:last-child]:text-ink-700"
          />
        </Reveal>
      </div>
    </Section>
  );
}

/** „Wofür wir stehen“: Aufzählung „**Titel:** Text“ als nummerierte Grundsätze */
export function parsePrinciples(text: string): { title: string; text: string }[] | null {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length || !lines.every((l) => l.startsWith('- '))) return null;
  const out = lines.map((l) => {
    const m = /^- \*\*(.+?):?\*\*:?\s*(.*)$/.exec(l);
    return m ? { title: m[1].replace(/:$/, ''), text: m[2] } : null;
  });
  return out.every(Boolean) ? (out as { title: string; text: string }[]) : null;
}

export function Principles({ eyebrow, headline, items, fallback }: { eyebrow: string; headline: string; items: { title: string; text: string }[] | null; fallback?: Sec }) {
  return (
    <section aria-labelledby="grundsaetze" className="on-dark bg-ink-900 py-16 text-ivory-100 lg:py-24">
      <div className="container-site">
        <div className="mb-12 max-w-3xl">
          <p className="eyebrow">{eyebrow}</p>
          <h2 id="grundsaetze" className="mt-4 text-[clamp(2rem,4.2vw,3.4rem)]">
            <Headline text={headline} accent="text-gold-400" />
          </h2>
        </div>
        {items ? (
          <ol className="grid border-t border-white/20 md:grid-cols-2">
            {items.map((p, i) => (
              <li key={p.title} className="border-b border-white/15 md:[&:nth-child(odd)]:border-r">
                <Reveal delay={(i % 2) * 70} className="flex gap-5 p-6 sm:gap-7 sm:p-9">
                  <span className="num-tabular font-display text-5xl font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_#f2cc60] sm:text-6xl" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="text-xl sm:text-2xl">{p.title}</h3>
                    <p className="mt-2 leading-relaxed text-ink-300">{p.text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        ) : (
          fallback && <RichText text={fallback.text} className="prose-ok max-w-3xl text-ink-200" />
        )}
      </div>
    </section>
  );
}

/** Übrige Abschnitte: zweispaltig, ruhig, mit dünner Kopflinie */
export function EditorialPairs({ sections }: { sections: Sec[] }) {
  if (!sections.length) return null;
  return (
    <Section tone="sand">
      <div className="grid gap-10 md:grid-cols-2 md:gap-0">
        {sections.map((s, i) => (
          <Reveal key={s.heading} delay={i * 70} className={`border-t-2 border-ink-950 pt-6 ${i % 2 ? 'md:pl-12' : 'md:pr-12'}`}>
            <h2 className="text-[clamp(1.5rem,2.6vw,2.1rem)]">{s.heading}</h2>
            <RichText text={s.text} className="prose-ok mt-4 max-w-none text-[1.04rem] text-ink-800 [&_p]:leading-relaxed" />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

/** Firmensitz-Block (Etikett): Adresse nur als „Firmensitz“, Inhaber/in nur wenn eingetragen */
export function SeatBlock({
  eyebrow,
  headline,
  company,
  ownerLabel,
  ctaTitle,
  ctaText,
}: {
  eyebrow: string;
  headline: string;
  company: { name: string; street: string; postalCode: string; city: string; country: string; phone: string; phoneHref: string; email: string; ownerName: string };
  ownerLabel: string;
  ctaTitle: string;
  ctaText: string;
}) {
  return (
    <Section tone="white" ariaLabelledBy="firmensitz">
      <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:gap-16">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id="firmensitz" className="mt-4 text-[clamp(2rem,4vw,3.2rem)]">
            <Headline text={headline} accent="text-gold-600" />
          </h2>
          <div className="relative mt-8 border border-ink-300 bg-ivory-50 p-1.5 shadow-[0_18px_36px_-22px_rgba(25,25,25,0.5)]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gold-500" />
            <div className="border border-dashed border-ink-300 p-6 pt-8">
              <ul className="space-y-5">
                <li className="flex gap-4">
                  <IconPin width={22} height={22} className="mt-1 shrink-0 text-gold-700" />
                  <address className="not-italic leading-relaxed">
                    <span className="block text-xs font-bold uppercase tracking-[0.16em] text-ink-600">Firmensitz</span>
                    {company.name}
                    <br />
                    {company.street}
                    <br />
                    {company.postalCode} {company.city}, {company.country}
                    {company.ownerName && (
                      <span className="mt-2 block text-[0.95rem] text-ink-700">
                        {ownerLabel}: {company.ownerName}
                      </span>
                    )}
                  </address>
                </li>
                <li className="flex gap-4">
                  <IconPhone width={22} height={22} className="mt-1 shrink-0 text-gold-700" />
                  <PhoneLink href={company.phoneHref} source="ueber-uns" className="font-display text-xl font-bold underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-700">
                    {company.phone}
                  </PhoneLink>
                </li>
                {company.email && (
                  <li className="flex gap-4">
                    <IconMail width={22} height={22} className="mt-1 shrink-0 text-gold-700" />
                    <a href={`mailto:${company.email}`} className="break-all font-semibold underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-700">
                      {company.email}
                    </a>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
        <div className="on-dark flex flex-col justify-center self-stretch bg-ink-950 p-8 text-ivory-100 sm:p-12">
          <h3 className="text-[clamp(1.6rem,3vw,2.3rem)] text-gold-300">{ctaTitle}</h3>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-200">{ctaText}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/angebot-anfordern" className="btn btn-primary">
              Angebot anfordern <IconArrow width={20} height={20} />
            </Link>
            <Link href="/kontakt" className="btn btn-outline">
              Kontakt
            </Link>
          </div>
          <p className="mt-6 text-sm text-ink-300">
            Alle Pflichtangaben finden Sie im{' '}
            <Link href="/impressum" className="font-semibold underline decoration-gold-500 underline-offset-4">
              Impressum
            </Link>
            .
          </p>
        </div>
      </div>
    </Section>
  );
}
