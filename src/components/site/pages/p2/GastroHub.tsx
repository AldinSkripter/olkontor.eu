import Link from 'next/link';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { IconArrow } from '@/components/ui/icons';
import { Callout, RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { ProcessTimeline } from '@/components/site/blocks';
import { MiniForHref } from '@/components/site/art/p2-minis';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { BigNum, Crumbs, CtaPair, P2End } from './shared';

/** Betriebsart-Hub: heller Kopf, überlappende Wähler-Karten, gemeinsame Themen in Spalten, gemeinsamer Ablauf */
export async function GastroHub() {
  const [copy, p2, process, company] = await Promise.all([getContent('page.gastronomie'), getContent('p2.gastronomie'), getContent('home.process'), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Für Gastronomie', path: '/gastronomie' },
  ];
  const groups = copy.groups as CopyRelated[];
  const sections = copy.sections as CopySection[];
  const columns = sections.slice(0, 3);
  const other = sections[3];

  return (
    <>
      {/* HERO – hell */}
      <section className="bg-ivory-100">
        <div className="container-site pb-28 pt-8 md:pb-36 md:pt-10 lg:pb-44">
          <Crumbs crumbs={crumbs} tone="light" />
          <p className="eyebrow mt-10">{copy.eyebrow}</p>
          <h1 className="mt-5 max-w-5xl text-[clamp(2.7rem,8.4vw,6.6rem)] leading-[0.98]">
            <Headline text={copy.title} accent="text-gold-600" />
          </h1>
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <p className="max-w-2xl text-lg leading-relaxed text-ink-800 md:text-xl">{copy.intro}</p>
            <div className="lg:justify-self-end">
              <CtaPair company={company} tone="light" />
            </div>
          </div>
        </div>
      </section>

      {/* WÄHLER – überlappt Hero und Folgeabschnitt */}
      <section aria-labelledby="betriebsart" className="relative z-10 -mt-20 md:-mt-28 lg:-mt-36">
        <div className="container-site">
          <h2 id="betriebsart" className="sr-only">
            {p2.pickerLabel}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {groups.map((g, i) => (
              <li key={g.href + g.title}>
                <Reveal delay={i * 70} className="h-full">
                  <Link
                    href={g.href}
                    className="group flex h-full flex-col border border-ink-200 bg-white transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1.5 hover:border-ink-950 hover:shadow-pop focus-visible:-translate-y-1.5"
                  >
                    <span className="relative block h-40 overflow-hidden bg-ink-950 px-4 pt-4 sm:h-44">
                      <span className="num-tabular absolute left-4 top-3 z-10 text-xs font-bold tracking-[0.14em] text-gold-300">{String(i + 1).padStart(2, '0')}</span>
                      <span className="block h-full w-full transition-transform duration-500 group-hover:scale-[1.06]">
                        <MiniForHref href={g.href} />
                      </span>
                      <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-gold-500 transition-transform duration-300 group-hover:scale-x-100 group-focus-visible:scale-x-100" aria-hidden="true" />
                    </span>
                    <span className="flex flex-1 flex-col p-5 sm:p-6">
                      <span className="font-display text-xl font-bold leading-snug">{g.title}</span>
                      <span className="mt-2 flex-1 text-[0.95rem] leading-relaxed text-ink-700">{g.text}</span>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold">
                        {p2.cardCta}
                        <IconArrow width={18} height={18} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* GEMEINSAMKEITEN */}
      <section className="section bg-white" aria-labelledby="gemeinsam">
        <div className="container-site">
          <p className="eyebrow">{p2.commonEyebrow}</p>
          <h2 id="gemeinsam" className="mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3.2rem)]">
            <Headline text={p2.commonTitle} accent="text-gold-600" />
          </h2>
          <div className="mt-12 grid gap-px bg-ink-200 lg:grid-cols-3">
            {columns.map((s, i) => (
              <Reveal key={s.heading} delay={i * 80} className="bg-white">
                <div className="h-full border-t-[3px] border-gold-500 py-7 lg:px-8 lg:first:pl-0 lg:last:pr-0">
                  <BigNum n={i + 1} className="text-6xl" />
                  <h3 className="mt-5 text-xl leading-snug sm:text-2xl">{s.heading}</h3>
                  <RichText text={s.text} className="mt-4 space-y-3 text-[1rem] leading-relaxed text-ink-800" />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ABLAUF */}
      <section className="section bg-ivory-200" aria-labelledby="ablauf-hub">
        <div className="container-site">
          <p className="eyebrow">{p2.processEyebrow}</p>
          <h2 id="ablauf-hub" className="mb-14 mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3.2rem)]">
            <Headline text={p2.processTitle} accent="text-gold-600" />
          </h2>
          <ProcessTimeline steps={process.steps as { title: string; text: string }[]} />
        </div>
      </section>

      {/* WEITERE BETRIEBE */}
      {other && (
        <section className="on-dark bg-ink-950 text-ivory-100" aria-labelledby="weitere">
          <div className="container-site grid gap-10 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-20">
            <div>
              <p className="eyebrow">{p2.otherEyebrow}</p>
              <h2 id="weitere" className="mt-4 text-[clamp(1.7rem,3.2vw,2.6rem)] text-gold-300">
                {other.heading}
              </h2>
              <RichText text={other.text} className="mt-5 max-w-xl text-lg leading-relaxed text-ink-200" />
            </div>
            <ul className="flex flex-wrap content-center gap-3" aria-label={other.heading}>
              {(p2.otherTypes as { label: string }[]).map((t) => (
                <li key={t.label} className="border-[1.5px] border-gold-500/70 px-5 py-3 font-display text-lg font-bold">
                  {t.label}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <Callout title={copy.noteTitle} text={copy.noteText} label="Hinweis" />
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <P2End crumbs={crumbs} />
    </>
  );
}
