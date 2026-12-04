import Link from 'next/link';
import { RingsArt } from '@/components/site/HeroArt';
import { IconArrow } from '@/components/ui/icons';

const LINKS = [
  { href: '/leistungen', label: 'Leistungen' },
  { href: '/so-funktionierts', label: "So funktioniert's" },
  { href: '/einsatzgebiet', label: 'Einsatzgebiet' },
  { href: '/faq', label: 'Häufige Fragen' },
  { href: '/kontakt', label: 'Kontakt' },
];

/** Inhalt der professionellen 404-Seite (wird im Seitenlayout gerendert). */
export function NotFoundContent() {
  return (
    <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
      <RingsArt className="pointer-events-none absolute -right-24 top-1/2 hidden h-[34rem] w-[34rem] -translate-y-1/2 text-gold-500/20 md:block" />
      <div className="container-site relative py-20 md:py-28">
        <p className="eyebrow">Fehler 404</p>
        <h1 className="mt-5 max-w-3xl text-[clamp(2.4rem,6vw,4.6rem)]">
          Diese Seite ist <span className="text-gold-400">nicht auffindbar.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200">
          Der Link ist vielleicht veraltet oder die Adresse wurde falsch eingegeben. Von hier aus kommen Sie schnell weiter.
        </p>
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="btn btn-primary">
            Zur Startseite <IconArrow width={20} height={20} />
          </Link>
          <Link href="/angebot-anfordern" className="btn btn-outline">
            Angebot anfordern
          </Link>
        </div>
        <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 font-semibold">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hover:text-gold-300">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="h-1 bg-gold-500" aria-hidden="true" />
    </section>
  );
}
