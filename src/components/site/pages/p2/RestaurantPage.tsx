import Link from 'next/link';
import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { Callout, RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { KitchenArt } from '@/components/site/art';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { BigNum, Crumbs, CtaPair, P2End } from './shared';

type Phase = { title: string; text: string; here: string };

/** Restaurants: dunkler Split-Kopf mit Rahmen-Panel, Zeitstrahl „Tag in der Küche“, Karten + Checkliste */
export async function RestaurantPage() {
  const [copy, p2, company] = await Promise.all([getContent('page.restaurants'), getContent('p2.restaurants'), getCompany()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Für Gastronomie', path: '/gastronomie' },
    { name: 'Restaurants', path: '/restaurants' },
  ];
  const sections = copy.sections as CopySection[];
  const cards = sections.slice(0, 3);
  const checklist = sections[3];
  const phases = p2.phases as Phase[];
  const marked = phases.map((p, i) => (p.here ? i : -1)).filter((i) => i >= 0);
  const first = marked.length ? marked[0] : -1;
  const span = marked.length ? marked[marked.length - 1] - first + 1 : 0;
  const cols = phases.length;

  return (
    <>
      {/* HERO – dunkel, links Text, rechts gerahmte Illustration */}
      <section className="on-dark relative bg-ink-900 text-ivory-100">
        <div className="container-site grid items-center gap-10 py-10 md:py-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:py-20">
          <div>
            <Crumbs crumbs={crumbs} />
            <p className="eyebrow mt-10">{copy.eyebrow}</p>
            <h1 className="mt-5 text-[clamp(2.3rem,5.2vw,4.4rem)] leading-[1.03]">
              <Headline text={copy.title} accent="text-gold-400" />
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200 md:text-xl">{copy.intro}</p>
            <div className="mt-9">
              <CtaPair company={company} />
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            {/* Rahmen mit Eckmarken */}
            <div className="relative border border-white/12 bg-ink-950 px-4 pb-6 pt-8 sm:px-8">
              <span aria-hidden="true" className="absolute -left-px -top-px h-6 w-6 border-l-[3px] border-t-[3px] border-gold-500" />
              <span aria-hidden="true" className="absolute -right-px -top-px h-6 w-6 border-r-[3px] border-t-[3px] border-gold-500" />
              <span aria-hidden="true" className="absolute -bottom-px -left-px h-6 w-6 border-b-[3px] border-l-[3px] border-gold-500" />
              <span aria-hidden="true" className="absolute -bottom-px -right-px h-6 w-6 border-b-[3px] border-r-[3px] border-gold-500" />
              <p className="absolute left-4 top-3 text-[0.68rem] font-bold uppercase tracking-[0.18em] text-gold-300 sm:left-8">Restaurantküche</p>
              <KitchenArt />
            </div>
          </div>
        </div>
        <div className="h-1 bg-gold-500" aria-hidden="true" />
      </section>

      {/* ZEITSTRAHL */}
      <section className="section bg-ivory-100" aria-labelledby="zeitstrahl">
        <div className="container-site">
          <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr] lg:items-end">
            <div>
              <p className="eyebrow">{p2.timelineEyebrow}</p>
              <h2 id="zeitstrahl" className="mt-4 text-[clamp(1.9rem,4vw,3.2rem)]">
                <Headline text={p2.timelineTitle} accent="text-gold-600" />
              </h2>
            </div>
            <p className="max-w-lg text-lg leading-relaxed text-ink-700">{p2.timelineIntro}</p>
          </div>

          <div className="mt-14">
            {/* Klammer über den Phasen, an denen wir ansetzen (ab Tablet) */}
            {span > 0 && (
              <div className="mb-3 hidden md:grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} aria-hidden="true">
                <div style={{ gridColumn: `${first + 1} / span ${span}` }} className="border-t-[3px] border-gold-500 pt-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-700">
                  {p2.markerLabel}
                </div>
              </div>
            )}
            <ol className={`relative grid gap-8 md:gap-0 ${cols === 4 ? 'md:grid-cols-4' : cols === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
              <span aria-hidden="true" className="absolute left-[0.7rem] top-2 h-[calc(100%-1rem)] w-0.5 bg-ink-300 md:left-0 md:top-[0.7rem] md:h-0.5 md:w-full" />
              {phases.map((p, i) => (
                <li key={p.title} className="relative pl-10 md:pl-0 md:pr-6 md:pt-10">
                  <Reveal delay={i * 90}>
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-1 grid h-6 w-6 place-items-center border-2 md:top-0 ${p.here ? 'border-gold-600 bg-gold-500' : 'border-ink-400 bg-ivory-100'}`}
                    >
                      <span className={`h-2 w-2 ${p.here ? 'bg-ink-950' : 'bg-ink-400'}`} />
                    </span>
                    <BigNum n={i + 1} className="text-5xl" />
                    <h3 className="mt-3 text-xl sm:text-2xl">{p.title}</h3>
                    {p.here && <p className="mt-2 text-xs font-bold uppercase tracking-[0.14em] text-gold-700 md:hidden">{p2.markerLabel}</p>}
                    <p className="mt-3 text-[0.97rem] leading-relaxed text-ink-700">{p.text}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* DETAILS + CHECKLISTE */}
      <section className="section bg-white" aria-labelledby="details">
        <div className="container-site">
          <p className="eyebrow">{p2.cardsEyebrow}</p>
          <h2 id="details" className="mb-12 mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3.2rem)]">
            <Headline text={p2.cardsTitle} accent="text-gold-600" />
          </h2>
          <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
            <div className="space-y-px bg-ink-200">
              {cards.map((s, i) => (
                <Reveal key={s.heading} delay={i * 70} className="bg-white">
                  <article className="grid gap-4 border-l-[3px] border-gold-500 bg-ivory-100 p-6 sm:grid-cols-[4.5rem_1fr] sm:gap-6 sm:p-8">
                    <BigNum n={i + 1} className="text-5xl" />
                    <div>
                      <h3 className="text-xl sm:text-2xl">{s.heading}</h3>
                      <RichText text={s.text} className="mt-3 space-y-3 text-[1rem] leading-relaxed text-ink-800 [&_li]:my-1 [&_ul]:ml-5 [&_ul]:list-disc" />
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
            {checklist && (
              <aside className="on-dark self-start bg-ink-950 p-7 text-ivory-100 sm:p-9 lg:sticky lg:top-28">
                <p className="eyebrow">{p2.checklistLabel}</p>
                <h3 className="mt-4 text-2xl text-gold-300">{checklist.heading}</h3>
                <RichText text={checklist.text} className="p2-check mt-5 text-[1rem] leading-relaxed text-ink-100 [&_p]:mt-5 [&_p]:text-ink-300" />
                <Link href="/angebot-anfordern" className="btn btn-primary mt-7 w-full">
                  Angebot anfordern
                </Link>
              </aside>
            )}
          </div>
        </div>
      </section>

      <Callout title={copy.noteTitle} text={copy.noteText} label="Konditionen" />
      <RelatedLinks links={copy.related as CopyRelated[]} />
      <P2End crumbs={crumbs} />
    </>
  );
}
