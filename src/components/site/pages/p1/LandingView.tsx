import type { ReactNode } from 'react';
import { PhoneLink } from '@/components/site/PhoneLink';
import { Section, SectionHead } from '@/components/site/sections';
import { Headline } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { IconArrow, IconPhone } from '@/components/ui/icons';
import type { Company } from '@/lib/settings';
import type { TargetGroup } from '@/generated/prisma/client';
import { BigNum, HairlineBg, Tick } from './bits';

/** Konversions-Hero: links Nutzen + Telefon, rechts das Formular in weißer Karte mit Goldkante (Mobil: Formular direkt nach der Headline) */
export function LandingHero({
  eyebrow,
  title,
  intro,
  bullets,
  formTitle,
  formNote,
  company,
  form,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  bullets: { text: string }[];
  formTitle: string;
  formNote: string;
  company: Company;
  form: ReactNode;
}) {
  return (
    <section className="on-dark relative bg-ink-950 text-ivory-100">
      <HairlineBg />
      <div className="container-site relative grid gap-9 py-9 md:py-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14 lg:py-16">
        <div className="min-w-0 lg:pt-4">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 text-[clamp(2rem,3.35vw,3.1rem)] leading-[1.06]">
            <Headline text={title} accent="text-gold-400" />
          </h1>
          <p className="mt-5 max-w-xl text-[1.05rem] leading-relaxed text-ink-200 lg:text-lg">{intro}</p>

          {/* Mobil: sofortige Aktionen vor dem Formular */}
          <div className="mt-6 grid grid-cols-2 gap-3 lg:hidden">
            <a href="#anfrage" className="btn btn-primary !min-h-12 !px-3 text-[0.95rem]">
              Zum Formular
              <IconArrow width={18} height={18} className="rotate-90" />
            </a>
            <PhoneLink href={company.phoneHref} source="lp-hero-mobile" className="btn btn-outline !min-h-12 !px-3 text-[0.95rem]">
              <IconPhone width={18} height={18} />
              Anrufen
            </PhoneLink>
          </div>

          <ul className="mt-7 space-y-3 lg:mt-8">
            {bullets.map((b) => (
              <li key={b.text} className="flex items-start gap-3.5 text-[1.02rem] font-semibold">
                <Tick />
                {b.text}
              </li>
            ))}
          </ul>

          <div className="mt-8 hidden border-t border-white/15 pt-6 lg:block">
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-gold-300">Lieber telefonisch?</p>
            <PhoneLink href={company.phoneHref} source="lp-hero" className="mt-2 inline-flex items-center gap-3 font-display text-3xl font-bold hover:text-gold-300">
              <IconPhone width={28} height={28} />
              {company.phone}
            </PhoneLink>
          </div>
        </div>

        <div id="anfrage" className="scroll-mt-24 border-t-[6px] border-gold-500 bg-white p-5 text-ink-950 shadow-pop sm:p-8 [&_*:focus-visible]:outline-ink-950">
          <h2 className="text-2xl sm:text-3xl">{formTitle}</h2>
          <p className="mb-7 mt-1 text-sm text-ink-600">{formNote}</p>
          {form}
        </div>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

/** Vorteile als vier Karten mit Goldkante */
export function LandingBenefits({ headline, items }: { headline: string; items: { title: string; text: string }[] }) {
  return (
    <Section tone="white" ariaLabelledBy="lp-vorteile">
      <SectionHead headline={headline} className="mb-10" />
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((b, i) => (
          <li key={b.title}>
            <Reveal delay={i * 70} className="h-full border border-ink-200 border-t-4 border-t-gold-500 bg-ivory-100 p-6">
              <BigNum n={i + 1} className="text-4xl" />
              <h3 className="mt-4 text-xl leading-snug">{b.title}</h3>
              <p className="mt-2.5 text-[0.98rem] leading-relaxed text-ink-700">{b.text}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** Schlanke Zwischen-CTA (springt zum Formular, kein Seitenwechsel) */
export function AnchorBar({ company, text = 'Bereit für Ihr Angebot?' }: { company: Company; text?: string }) {
  return (
    <section className="on-dark bg-ink-950">
      <div className="container-site flex flex-col items-start justify-between gap-5 py-7 md:flex-row md:items-center">
        <p className="font-display text-2xl font-bold text-ivory-50">{text}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a href="#anfrage" className="btn btn-primary">
            Anfrage starten
            <IconArrow width={20} height={20} className="-rotate-90" />
          </a>
          <PhoneLink href={company.phoneHref} source="lp-bar" className="btn btn-outline">
            <IconPhone width={20} height={20} />
            {company.phone}
          </PhoneLink>
        </div>
      </div>
    </section>
  );
}

export function LandingAudience({ headline, text, groups }: { headline: string; text: string; groups: TargetGroup[] }) {
  return (
    <Section tone="sand" ariaLabelledBy="lp-zielgruppen">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <SectionHead headline={headline} intro={text} />
        <ul className="flex flex-wrap content-start gap-3">
          {groups.map((g) => (
            <li key={g.id} className="inline-flex min-h-11 items-center gap-2.5 border-[1.5px] border-ink-950 bg-white px-4 py-2 font-semibold">
              <span aria-hidden="true" className="h-2 w-2 bg-gold-500" />
              {g.title}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/** Ablauf in drei Schritten, horizontal mit Verbindungslinie */
export function LandingSteps({ headline, steps }: { headline: string; steps: { title: string; text: string }[] }) {
  return (
    <Section tone="white" ariaLabelledBy="lp-ablauf">
      <SectionHead headline={headline} className="mb-12" />
      <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
        <span aria-hidden="true" className="absolute left-[1.35rem] top-2 hidden h-[calc(100%-1rem)] w-px bg-ink-300 max-md:block md:left-0 md:right-0 md:top-[1.35rem] md:h-px md:w-auto" />
        {steps.map((s, i) => (
          <li key={s.title} className="relative pl-16 md:pl-0">
            <Reveal delay={i * 90}>
              <span className="absolute left-0 top-0 grid h-11 w-11 place-items-center border-2 border-ink-950 bg-gold-500 font-display text-lg font-extrabold md:relative">{i + 1}</span>
              <h3 className="text-xl md:mt-6">
                <span className="sr-only">Schritt {i + 1}: </span>
                {s.title}
              </h3>
              <p className="mt-2.5 leading-relaxed text-ink-700">{s.text}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </Section>
  );
}
