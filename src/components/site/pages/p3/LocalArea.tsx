import Link from 'next/link';
import type { ReactNode } from 'react';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { PhoneLink } from '@/components/site/PhoneLink';
import { IconArrow, IconPhone } from '@/components/ui/icons';
import { Crumbs } from './Crumbs';

/** Hero der lokalen Landingpage: Ortsname als riesige Kontur-Typo, H1 mit dem Ortsbezug darüber */
export function LocalHero({
  eyebrow,
  name,
  headline,
  crumbs,
  actions,
}: {
  eyebrow: string;
  name: string;
  headline: string;
  crumbs: { name: string; path: string }[];
  actions: ReactNode;
}) {
  return (
    <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
      <div className="container-site relative pb-6 pt-12 md:pt-16 lg:pt-20">
        <Crumbs crumbs={crumbs} className="mb-8" />
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 max-w-4xl text-[clamp(1.7rem,3.6vw,3rem)] leading-[1.12]">
          <Headline text={headline} accent="text-gold-400" />
        </h1>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div>
        <p
          aria-hidden="true"
          className="mt-10 select-none whitespace-nowrap font-display font-extrabold leading-[0.82] tracking-tight text-[#2e2c28] md:mt-14"
          style={{ fontSize: `min(15rem, calc(135vw / ${Math.max(name.length, 5)}))` }}
        >
          {name}
        </p>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

/** Seitliche, mitlaufende Anfragekarte (Etikett-Look) */
export function InquiryCard({
  ort,
  company,
  ctaLabel,
  services,
}: {
  ort: string;
  company: { phone: string; phoneHref: string };
  ctaLabel: string;
  services: { id: string; title: string; href: string | null }[];
}) {
  return (
    <aside aria-label={`Anfrage für ${ort}`} className="lg:sticky lg:top-28 lg:self-start">
      <div className="relative border border-ink-300 bg-ivory-50 p-1.5 shadow-[0_18px_36px_-20px_rgba(25,25,25,0.5)]">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gold-500" />
        <div className="border border-dashed border-ink-300 px-5 pb-6 pt-7">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">Ihr Betrieb in {ort}</p>
          <p className="mt-2 font-display text-2xl font-bold leading-tight">Altspeiseöl anbieten</p>
          <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-700">Nennen Sie uns Betrieb, Ölart und Menge – wir melden uns mit einem individuellen Angebot.</p>
          <Link href="/angebot-anfordern" className="btn btn-primary mt-5 w-full">
            {ctaLabel} <IconArrow width={20} height={20} />
          </Link>
          <PhoneLink href={company.phoneHref} source="lokal" className="btn btn-outline mt-3 w-full">
            <IconPhone width={20} height={20} />
            {company.phone}
          </PhoneLink>
        </div>
      </div>
      {services.length > 0 && (
        <nav aria-label={`Leistungen in ${ort}`} className="mt-8">
          <p className="eyebrow">Leistungen</p>
          <ul className="mt-4 divide-y divide-ink-200 border-y border-ink-200">
            {services
              .filter((s) => s.href)
              .map((s) => (
                <li key={s.id}>
                  <Link href={s.href!} className="group flex items-center justify-between gap-3 py-3 font-semibold hover:text-gold-700">
                    {s.title}
                    <IconArrow width={16} height={16} className="shrink-0 transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      )}
    </aside>
  );
}

/** Lesespalte: Intro als Lead, darunter Fließtext mit Zwischenüberschriften */
export function ReadingColumn({ intro, body }: { intro?: string | null; body?: string | null }) {
  return (
    <div className="min-w-0">
      {intro && <p className="max-w-[40rem] font-display text-[clamp(1.35rem,2.4vw,1.9rem)] font-semibold leading-snug tracking-tight">{intro}</p>}
      {body && (
        <RichText
          text={body}
          className="prose-ok mt-8 max-w-[40rem] text-[1.05rem] text-ink-800 [&_h2]:mt-10 [&_h2]:border-t [&_h2]:border-ink-200 [&_h2]:pt-6 [&_h2]:text-[1.6rem] [&_p]:leading-relaxed"
        />
      )}
    </div>
  );
}

/** Drei Schritte als nebeneinanderliegendes Hauptbuch (Ledger) */
export function LocalSteps({ headline, intro, steps }: { headline: string; intro: string; steps: { title: string; text: string }[] }) {
  return (
    <section aria-labelledby="lokal-ablauf" className="bg-ivory-200 py-14 lg:py-20">
      <div className="container-site">
        <div className="mb-10 grid gap-4 lg:grid-cols-2 lg:items-end">
          <h2 id="lokal-ablauf" className="text-[clamp(1.8rem,3.6vw,2.8rem)]">
            <Headline text={headline} accent="text-gold-600" />
          </h2>
          <p className="max-w-xl text-lg leading-relaxed text-ink-700">{intro}</p>
        </div>
        <ol className="grid border-t-2 border-ink-950 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="border-b border-ink-300 md:border-b-0 md:border-r md:last:border-r-0">
              <Reveal delay={i * 80} className="py-6 md:px-6 md:first:pl-0">
                <span className="num-tabular font-display text-5xl font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_#191919]" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-4 text-xl">
                  <span className="sr-only">Schritt {i + 1}: </span>
                  {s.title}
                </h3>
                <p className="mt-2 leading-relaxed text-ink-700">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
