import Link from 'next/link';
import type { ReactNode } from 'react';
import { Headline } from '@/components/ui/RichText';
import { PhoneLink } from '@/components/site/PhoneLink';
import { IconArrow, IconClock, IconMail, IconPhone, IconPin } from '@/components/ui/icons';
import { Crumbs } from './Crumbs';

type Company = { name: string; street: string; postalCode: string; city: string; country: string; phone: string; phoneHref: string; email: string; openingHours: string; visitable: boolean };

/** Kontakt-Hero: große Telefonnummer als Gestaltungselement (Click-to-call) */
export function ContactHero({
  eyebrow,
  title,
  intro,
  crumbs,
  phone,
  phoneHref,
  phoneLabel,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  crumbs: { name: string; path: string }[];
  phone: string;
  phoneHref: string;
  phoneLabel: string;
}) {
  return (
    <section className="bg-ivory-200">
      <div className="container-site pb-12 pt-10 md:pb-16 md:pt-14">
        <Crumbs crumbs={crumbs} tone="light" />
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-14">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-4 text-[clamp(2.4rem,5.4vw,4.6rem)]">
              <Headline text={title} accent="text-gold-600" />
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-700">{intro}</p>
          </div>
          <div className="border-t-2 border-ink-950 pt-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-600">{phoneLabel}</p>
            <PhoneLink
              href={phoneHref}
              source="kontakt-hero"
              className="mt-2 inline-flex items-center gap-3 font-display text-[clamp(1.9rem,4.2vw,3.2rem)] font-bold leading-none tracking-tight underline decoration-gold-500 decoration-[3px] underline-offset-[10px] hover:text-gold-700"
            >
              <IconPhone width={34} height={34} className="shrink-0 text-gold-700" />
              <span className="whitespace-nowrap">{phone}</span>
            </PhoneLink>
          </div>
        </div>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}

function LabelCard({ icon, label, children, hint }: { icon: ReactNode; label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <li className="relative border border-ink-300 bg-ivory-50 p-1.5 shadow-[0_14px_30px_-20px_rgba(25,25,25,0.5)]">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gold-500" />
      <div className="flex gap-4 border border-dashed border-ink-300 px-5 pb-5 pt-6">
        <span className="mt-0.5 shrink-0 text-gold-700">{icon}</span>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-600">{label}</p>
          <div className="mt-1.5">{children}</div>
          {hint && <p className="mt-2 text-sm leading-relaxed text-ink-600">{hint}</p>}
        </div>
      </div>
    </li>
  );
}

/** Kontaktkarten im Etikett-Look. Adresse nur als „Firmensitz“, solange sie nicht als Standort mit Besucherverkehr bestätigt ist. */
export function ContactCards({
  company,
  copy,
}: {
  company: Company;
  copy: { phoneLabel: string; phoneHint: string; mailLabel: string; mailHint: string; addressTitle: string; addressNote: string };
}) {
  return (
    <ul className="space-y-5">
      <LabelCard icon={<IconPhone width={26} height={26} />} label={copy.phoneLabel} hint={copy.phoneHint}>
        <PhoneLink href={company.phoneHref} source="kontakt" className="font-display text-2xl font-bold underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-700">
          {company.phone}
        </PhoneLink>
      </LabelCard>
      {company.email && (
        <LabelCard icon={<IconMail width={26} height={26} />} label={copy.mailLabel} hint={copy.mailHint}>
          <a href={`mailto:${company.email}`} className="break-all font-display text-[1.05rem] font-bold underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-700 min-[420px]:text-xl sm:text-2xl">
            {company.email}
          </a>
        </LabelCard>
      )}
      <LabelCard icon={<IconPin width={26} height={26} />} label={company.visitable ? 'Standort' : copy.addressTitle} hint={!company.visitable ? copy.addressNote : undefined}>
        <address className="text-lg not-italic leading-snug">
          {company.name}
          <br />
          {company.street}
          <br />
          {company.postalCode} {company.city}, {company.country}
        </address>
      </LabelCard>
      {company.openingHours && (
        <LabelCard icon={<IconClock width={26} height={26} />} label="Erreichbarkeit">
          <p className="whitespace-pre-line text-lg">{company.openingHours}</p>
        </LabelCard>
      )}
    </ul>
  );
}

export function OfferHint({ title, text }: { title: string; text: string }) {
  return (
    <div className="on-dark mt-8 bg-ink-950 p-6 text-ivory-100 sm:p-7">
      <h3 className="text-xl text-gold-300">{title}</h3>
      <p className="mt-2 text-[0.97rem] leading-relaxed text-ink-200">{text}</p>
      <Link href="/angebot-anfordern" className="btn btn-primary mt-5">
        Angebot anfordern <IconArrow width={20} height={20} />
      </Link>
    </div>
  );
}
