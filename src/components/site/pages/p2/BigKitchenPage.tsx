import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { Callout, RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { BigKitchenWide, EventTimeline, SchoolCalendar } from '@/components/site/art/p2-diagrams';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { BigNum, Crumbs, CtaPair, P2End } from './shared';

type Row = { label: string; question: string };

/** Großküchen: heller, ruhiger Kopf mit breitem Küchenband, Planungsraster (Tabelle/Karten), Kalender-Panels */
export async function BigKitchenPage() {
  const [copy, p2, company] = await Promise.all([getContent('page.grosskuechen'), getContent('p2.grosskuechen'), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Für Gastronomie', path: '/gastronomie' },
    { name: 'Großküchen', path: '/grosskuechen' },
  ];
  const s = copy.sections as CopySection[];
  const rows = p2.gridRows as Row[];
  // Details je Zeile: Rhythmus ← Abschnitt 1, Behälter ← 4, Zugang ← eigener Text, Ansprechpartner ← 5
  const detail: ({ heading?: string; text: string } | undefined)[] = [s[0], s[3], { text: p2.accessText }, s[4]];
  const canteen = s[1];
  const catering = s[2];

  return (
    <>
      {/* HERO – hell, darunter ein breites Küchenband */}
      <section className="bg-ivory-200">
        <div className="container-site pb-12 pt-8 md:pb-16 md:pt-10">
          <Crumbs crumbs={crumbs} tone="light" />
          <div className="mt-10 grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end lg:gap-16">
            <div>
              <p className="eyebrow">{copy.eyebrow}</p>
              <h1 className="mt-5 text-[clamp(2.5rem,6vw,5rem)] leading-[1]">
                <Headline text={copy.title} accent="text-gold-600" />
              </h1>
            </div>
            <div>
              <p className="max-w-md text-lg leading-relaxed text-ink-800">{copy.intro}</p>
              <div className="mt-7">
                <CtaPair company={company} tone="light" />
              </div>
            </div>
          </div>
        </div>
        <div className="border-t-4 border-gold-500">
          <BigKitchenWide />
        </div>
      </section>

      {/* PLANUNGSRASTER */}
      <section className="section bg-white" aria-labelledby="raster">
        <div className="container-site">
          <p className="eyebrow">{p2.gridEyebrow}</p>
          <h2 id="raster" className="mb-12 mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3.2rem)]">
            <Headline text={p2.gridTitle} accent="text-gold-600" />
          </h2>

          {/* Tabelle ab Tablet */}
          <div className="hidden overflow-hidden border border-ink-300 md:block">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">{p2.gridTitle.replace(/\*\*/g, '')}</caption>
              <thead>
                <tr className="bg-gold-500 text-ink-950">
                  <th scope="col" className="w-[17%] px-6 py-4 text-xs font-bold uppercase tracking-[0.14em]">{p2.gridHead1}</th>
                  <th scope="col" className="w-[28%] px-6 py-4 text-xs font-bold uppercase tracking-[0.14em]">{p2.gridHead2}</th>
                  <th scope="col" className="px-6 py-4 text-xs font-bold uppercase tracking-[0.14em]">{p2.gridHead3}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const d = detail[i];
                  return (
                    <tr key={r.label} className="border-t border-ink-300 align-top odd:bg-white even:bg-ivory-100">
                      <th scope="row" className="px-6 py-6 text-left">
                        <BigNum n={i + 1} className="block text-3xl" />
                        <span className="mt-2 block font-display text-xl font-bold">{r.label}</span>
                      </th>
                      <td className="px-6 py-6 font-semibold leading-snug text-ink-900">{r.question}</td>
                      <td className="px-6 py-6 text-[0.98rem] leading-relaxed text-ink-800">
                        {d?.heading && <p className="mb-1 text-sm font-bold text-gold-700">{d.heading}</p>}
                        {d ? <RichText text={d.text} className="space-y-2" /> : '–'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Karten auf dem Smartphone */}
          <ol className="space-y-4 md:hidden">
            {rows.map((r, i) => {
              const d = detail[i];
              return (
                <li key={r.label} className="border border-ink-300 bg-ivory-100">
                  <div className="flex items-center justify-between gap-3 bg-gold-500 px-4 py-3">
                    <span className="font-display text-lg font-bold text-ink-950">{r.label}</span>
                    <BigNum n={i + 1} className="text-3xl" />
                  </div>
                  <div className="space-y-3 p-4">
                    <p className="font-semibold leading-snug">{r.question}</p>
                    {d?.heading && <p className="text-sm font-bold text-gold-700">{d.heading}</p>}
                    {d && <RichText text={d.text} className="space-y-2 text-[0.97rem] leading-relaxed text-ink-800" />}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* SPITZEN UND PAUSEN */}
      {(canteen || catering) && (
        <section className="section bg-ivory-100" aria-labelledby="spitzen">
          <div className="container-site">
            <p className="eyebrow">{p2.peakEyebrow}</p>
            <h2 id="spitzen" className="mb-12 mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3.2rem)]">
              <Headline text={p2.peakTitle} accent="text-gold-600" />
            </h2>
            <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
              {[
                { s: canteen, label: p2.canteenLabel, art: <SchoolCalendar />, caption: p2.calendarCaption },
                { s: catering, label: p2.cateringLabel, art: <EventTimeline />, caption: p2.eventsCaption },
              ].map(
                (p, i) =>
                  p.s && (
                    <Reveal key={p.label} delay={i * 90}>
                      <article className="flex h-full flex-col border border-ink-300 bg-white">
                        <div className="flex items-center justify-between border-b border-ink-200 bg-ink-950 px-5 py-3 text-ivory-100">
                          <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold-300">{p.label}</span>
                          <span className="h-2 w-2 bg-gold-500" aria-hidden="true" />
                        </div>
                        <div className="grid flex-1 gap-6 p-6 sm:p-8 sm:grid-cols-[1fr_13rem] sm:items-start">
                          <div>
                            <h3 className="text-xl leading-snug sm:text-2xl">{p.s.heading}</h3>
                            <RichText text={p.s.text} className="mt-4 space-y-3 text-[1rem] leading-relaxed text-ink-800" />
                          </div>
                          <figure className="order-first sm:order-none">
                            <div className="border border-ink-200 bg-ivory-100 p-3">{p.art}</div>
                            <figcaption className="mt-2 text-xs leading-snug text-ink-600">{p.caption}</figcaption>
                          </figure>
                        </div>
                      </article>
                    </Reveal>
                  ),
              )}
            </div>
          </div>
        </section>
      )}

      <Callout title={copy.noteTitle} text={copy.noteText} label="Schriftlich" />
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <P2End crumbs={crumbs} />
    </>
  );
}
