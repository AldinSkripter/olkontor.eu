import { Headline, RichText } from '@/components/ui/RichText';
import { Reveal } from '@/components/ui/Reveal';
import { FaqList } from '@/components/site/sections';
import { RelatedLinks, type CopyRelated, type CopySection } from '@/components/site/pages/parts';
import { SnackArt } from '@/components/site/art';
import { getContent } from '@/lib/content';
import { getFaqs } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { Crumbs, CtaPair, P2End } from './shared';

const FAQ_FILTER = /mindest|behälter|regelmäßig|abholung funktioniert|einmalig/i;
const TILTS = ['lg:-rotate-[1.2deg]', 'lg:rotate-[0.9deg]', 'lg:rotate-[0.7deg]', 'lg:-rotate-[1deg]'];

/** Imbisse: Gold-Kopf mit Sticker-Panel, Etiketten-Karten auf Anthrazit, FAQ-Auszug */
export async function SnackPage() {
  const [copy, p2, company, faqs] = await Promise.all([getContent('page.imbisse'), getContent('p2.imbisse'), getCompany(), getFaqs()]);
  const crumbs = [
    { name: 'Startseite', path: '/' },
    { name: 'Für Gastronomie', path: '/gastronomie' },
    { name: 'Imbisse', path: '/imbisse' },
  ];
  const sections = copy.sections as CopySection[];
  const faqPick = faqs.filter((f) => FAQ_FILTER.test(f.question)).slice(0, 4);

  return (
    <>
      {/* HERO – Gold */}
      <section className="relative overflow-hidden bg-gold-500 text-ink-950">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full border-[3px] border-ink-950/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 top-10 h-[20rem] w-[20rem] rounded-full border-[3px] border-ink-950/10" />
        <div className="container-site relative grid items-center gap-12 py-10 md:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
          <div>
            <Crumbs crumbs={crumbs} tone="light" />
            <p className="mt-9 inline-flex items-center gap-3 text-[0.8rem] font-bold uppercase tracking-[0.14em] before:h-0.5 before:w-8 before:bg-ink-950">{copy.eyebrow}</p>
            <h1 className="mt-5 text-[clamp(2.6rem,7vw,5.6rem)] leading-[0.98]">
              <Headline text={copy.title} accent="text-ink-950 underline decoration-ink-950/35 decoration-[6px] underline-offset-[8px]" />
            </h1>
            <p className="mt-6 max-w-xl text-lg font-medium leading-relaxed text-ink-900 md:text-xl">{copy.intro}</p>
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Betriebsarten">
              {(p2.chips as { label: string }[]).map((c) => (
                <li key={c.label} className="border-2 border-ink-950 px-3.5 py-1.5 text-sm font-bold">
                  {c.label}
                </li>
              ))}
            </ul>
            <div className="mt-9">
              <CtaPair company={company} tone="gold" />
            </div>
          </div>
          <div className="mx-auto w-full max-w-sm lg:max-w-md">
            <div className="relative -rotate-2 border-[3px] border-ink-950 bg-ink-950 px-3 pb-4 pt-8 shadow-[10px_10px_0_rgba(25,25,25,0.9)]">
              <span aria-hidden="true" className="absolute -top-3.5 left-1/2 h-7 w-24 -translate-x-1/2 rotate-[-3deg] bg-gold-300/90" />
              <SnackArt />
            </div>
          </div>
        </div>
      </section>

      {/* ETIKETTEN-KARTEN */}
      <section className="on-dark bg-ink-900 py-16 text-ivory-100 lg:py-24" aria-labelledby="sticker">
        <div className="container-site">
          <p className="eyebrow">{p2.stickerEyebrow}</p>
          <h2 id="sticker" className="mb-14 mt-4 max-w-3xl text-[clamp(1.9rem,4vw,3.2rem)]">
            <Headline text={p2.stickerTitle} accent="text-gold-400" />
          </h2>
          <div className="grid gap-x-8 gap-y-12 md:grid-cols-2 lg:gap-x-12">
            {sections.slice(0, 4).map((s, i) => (
              <Reveal key={s.heading} delay={i * 70}>
                <article className={`relative bg-ivory-100 pb-7 text-ink-950 shadow-[0_18px_30px_-14px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:rotate-0 ${TILTS[i % TILTS.length]}`}>
                  <span aria-hidden="true" className="absolute -top-3 left-8 h-6 w-20 rotate-[-4deg] bg-gold-300/85" />
                  <div className="h-3 bg-gold-500" aria-hidden="true" />
                  <div className="px-6 pt-6 sm:px-8">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-xl leading-snug sm:text-2xl">{s.heading}</h3>
                      <span className="num-tabular grid h-9 w-9 shrink-0 place-items-center bg-ink-950 text-sm font-bold text-gold-300">{i + 1}</span>
                    </div>
                    <div className="my-4 h-0.5 w-12 bg-gold-500" aria-hidden="true" />
                    <RichText text={s.text} className="space-y-3 text-[1rem] leading-relaxed text-ink-800" />
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + HINWEIS */}
      <section className="section bg-ivory-100" aria-labelledby="imbiss-faq">
        <div className="container-site grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow">{p2.faqEyebrow}</p>
            <h2 id="imbiss-faq" className="mt-4 text-[clamp(1.8rem,3.4vw,2.8rem)]">
              <Headline text={p2.faqTitle} accent="text-gold-600" />
            </h2>
            <div className="relative mt-8 rotate-[-1deg] border-2 border-ink-950 bg-white p-6 shadow-[6px_6px_0_#191919]">
              <p className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-gold-700">Hinweis</p>
              <p className="mt-2 font-display text-xl font-bold">{copy.noteTitle}</p>
              <RichText text={copy.noteText} className="mt-2 text-[0.97rem] leading-relaxed text-ink-700" />
            </div>
          </div>
          <div>{faqPick.length > 0 ? <FaqList items={faqPick.map((f) => ({ question: f.question, answer: f.answer }))} ld={false} /> : null}</div>
        </div>
      </section>

      <RelatedLinks links={copy.related as CopyRelated[]} />
      <P2End crumbs={crumbs} />
    </>
  );
}
