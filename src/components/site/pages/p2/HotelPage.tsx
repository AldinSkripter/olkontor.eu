import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { HotelArt } from '@/components/site/art';
import { HotelFlowTall, HotelFlowWide } from '@/components/site/art/p2-diagrams';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { BigNum, Crumbs, CtaPair, P2End } from './shared';

/** Hotels: vollflächiger dunkler Kopf mit großer Fassade, Diagramm „Mehrere Küchen, eine Abholung“, drei Spalten */
export async function HotelPage() {
  const [copy, p2, company] = await Promise.all([getContent('page.hotels'), getContent('p2.hotels'), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Für Gastronomie', path: '/gastronomie' },
    { name: 'Hotels', path: '/hotels' },
  ];
  const sections = copy.sections as CopySection[];
  const flow = sections[0];
  const trio = sections.slice(1, 4);
  const kitchens = (p2.kitchens as { label: string }[]).map((k) => k.label);
  const flowProps = { kitchens, collect: p2.collectLabel, pickup: p2.pickupLabel, caption: p2.flowCaption };

  return (
    <>
      {/* HERO – vollflächig, Fassade bricht rechts an den Rand */}
      <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] bg-ink-900 lg:block" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-[3%] hidden w-[38%] lg:block xl:right-[6%]">
          <HotelArt />
        </div>
        <div className="container-site relative grid min-h-[34rem] items-center py-10 md:py-14 lg:min-h-[40rem] lg:grid-cols-[1.2fr_0.8fr] lg:py-20">
          <div className="max-w-2xl">
            <Crumbs crumbs={crumbs} />
            <p className="eyebrow mt-10">{copy.eyebrow}</p>
            <h1 className="mt-5 text-[clamp(2.4rem,5vw,4.3rem)] leading-[1.04]">
              <Headline text={copy.title} accent="text-gold-400" />
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200 md:text-xl">{copy.intro}</p>
            <div className="mt-9">
              <CtaPair company={company} />
            </div>
          </div>
          <div className="mx-auto mt-10 w-4/5 max-w-sm lg:hidden">
            <HotelArt />
          </div>
        </div>
        <div className="h-1 bg-gold-500" aria-hidden="true" />
      </section>

      {/* DIAGRAMM */}
      {flow && (
        <section className="on-dark bg-ink-900 text-ivory-100" aria-labelledby="diagramm">
          <div className="container-site py-14 md:py-20">
            <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr] lg:gap-14">
              <div>
                <p className="eyebrow">{p2.flowEyebrow}</p>
                <h2 id="diagramm" className="mt-4 text-[clamp(1.8rem,3.4vw,2.8rem)] text-gold-300">
                  {flow.heading}
                </h2>
                <RichText text={flow.text} className="mt-5 space-y-4 text-[1.05rem] leading-relaxed text-ink-200" />
              </div>
              <Reveal className="self-center border border-white/12 bg-ink-950 p-4 sm:p-8">
                <div className="hidden sm:block">
                  <HotelFlowWide {...flowProps} />
                </div>
                <div className="sm:hidden">
                  <HotelFlowTall {...flowProps} />
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      )}

      {/* DREI SPALTEN */}
      <section className="section bg-ivory-100" aria-labelledby="ablaeufe">
        <div className="container-site">
          <p className="eyebrow">{p2.trioEyebrow}</p>
          <h2 id="ablaeufe" className="mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3.2rem)]">
            <Headline text={p2.trioTitle} accent="text-gold-600" />
          </h2>
          <div className="mt-12 grid gap-0 border-y border-ink-300 lg:grid-cols-3">
            {trio.map((s, i) => (
              <Reveal key={s.heading} delay={i * 80} className="border-b border-ink-300 last:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0">
                <article className="h-full py-8 lg:px-8 lg:first:pl-0 lg:last:pr-0">
                  <BigNum n={i + 1} className="text-7xl" />
                  <h3 className="mt-5 text-xl leading-snug sm:text-2xl">{s.heading}</h3>
                  <RichText text={s.text} className="mt-4 space-y-3 text-[1rem] leading-relaxed text-ink-800 [&_li]:my-1 [&_ul]:ml-5 [&_ul]:list-disc" />
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ZITAT-HINWEIS */}
      <section className="bg-white py-14 md:py-20" aria-label={copy.noteTitle}>
        <div className="container-site">
          <blockquote className="mx-auto max-w-4xl border-l-[6px] border-gold-500 pl-6 sm:pl-10">
            <p className="font-display text-[clamp(1.7rem,3.6vw,3rem)] font-bold leading-tight tracking-tight">{copy.noteTitle}</p>
            <RichText text={copy.noteText} className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-700" />
          </blockquote>
        </div>
      </section>

      <RelatedLinks links={copy.related as CopyRelated[]} />
      <P2End crumbs={crumbs} />
    </>
  );
}
