import type { Metadata } from 'next';
import Link from 'next/link';
import { Headline, RichText } from '@/components/ui/RichText';
import { HeroArt } from '@/components/site/HeroArt';
import { AreaChips, AudienceRows, OilLists, ProcessTimeline, ServiceRows } from '@/components/site/blocks';
import { FaqList, FinalCta, HeroActions, NumberedGrid, Section, SectionHead } from '@/components/site/sections';
import { RingsArt } from '@/components/site/HeroArt';
import { IconArrow } from '@/components/ui/icons';
import { getContent } from '@/lib/content';
import { getConfirmedAreas, getFaqs, getOilTypes, getServices, getTargetGroups } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { buildMetadata } from '@/lib/seo';
import { resolveMedia, resolveMediaUrl } from '@/lib/media-url';
import { offerCtaLabel } from '@/components/site/sections';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('home.hero');
  return buildMetadata({ path: '/', title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default async function HomePage() {
  const [hero, benefits, servicesHead, audienceHead, process, oilsHead, sustain, areasHead, faqHead, cta, company] = await Promise.all([
    getContent('home.hero'),
    getContent('home.benefits'),
    getContent('home.services'),
    getContent('home.audience'),
    getContent('home.process'),
    getContent('home.oils'),
    getContent('home.sustain'),
    getContent('home.areas'),
    getContent('home.faq'),
    getContent('global.cta'),
    getCompany(),
  ]);
  const [services, groups, oils, areas, faqs] = await Promise.all([getServices(), getTargetGroups(), getOilTypes(), getConfirmedAreas(), getFaqs()]);
  const photo = await resolveMedia(hero.photo);
  const photoUrl = await resolveMediaUrl(hero.photo, 960);

  return (
    <>
      {/* HERO */}
      <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
        <div className="container-site grid items-center gap-8 py-12 md:py-16 lg:grid-cols-[1.12fr_0.88fr] lg:gap-6 lg:py-20">
          <div className="relative z-10">
            <p className="eyebrow">Altspeiseöl-Ankauf &amp; Abholung · Baden-Württemberg</p>
            <h1 className="mt-5 text-[clamp(2.6rem,6.6vw,5.6rem)] leading-[1.02]">
              <Headline text={hero.headline} accent="text-gold-400" />
            </h1>
            <p className="mt-6 max-w-xl text-xl leading-snug text-ivory-50 md:text-[1.4rem]">{hero.subline}</p>
            <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-ink-300">{hero.body}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <HeroActions company={company} ctaLabel={hero.ctaPrimary || offerCtaLabel(company)} callLabel={hero.ctaSecondary} />
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-2 border-t border-white/15 pt-5 text-sm font-semibold text-ink-200">
              <li>Für Gastronomie &amp; Gewerbe</li>
              <li>Individuelle Ankaufskonditionen</li>
              <li>Abholung nach Terminvereinbarung</li>
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            {photoUrl && photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photoUrl}
                alt={hero.photoAlt || photo.alt || ''}
                width={photo.width ?? 960}
                height={photo.height ?? 720}
                className="aspect-[4/5] w-full border border-white/10 object-cover"
                fetchPriority="high"
              />
            ) : (
              <HeroArt className="mx-auto h-auto max-h-[24rem] w-full lg:max-h-[40rem]" />
            )}
          </div>
        </div>
        <div className="h-1 bg-gold-500" aria-hidden="true" />
      </section>

      <section className="border-b border-ink-100 bg-ivory-100">
        <div className="container-site flex flex-col gap-5 py-9 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl">An- und Verkauf von Fahrzeugen &amp; Maschinen</h2>
            <p className="mt-2 text-ink-700">Pkw, Nutzfahrzeuge, Traktoren, Rasenmäher und weitere Maschinen.</p>
          </div>
          <Link href="/fahrzeughandel" className="btn btn-outline shrink-0 self-start md:self-auto">Zum Fahrzeughandel</Link>
        </div>
      </section>

      {/* VORTEILE */}
      <Section tone="white" ariaLabelledBy="vorteile">
        <SectionHead eyebrow={benefits.eyebrow} headline={benefits.headline} className="mb-12" />
        <NumberedGrid items={benefits.items as { title: string; text: string }[]} />
        {benefits.note && <p className="mt-6 text-sm text-ink-600">{benefits.note}</p>}
      </Section>

      {/* LEISTUNGEN */}
      <Section tone="ivory" ariaLabelledBy="leistungen">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead eyebrow={servicesHead.eyebrow} headline={servicesHead.headline} intro={servicesHead.intro} />
            <Link href="/leistungen" className="link-arrow mt-8">
              Alle Leistungen <IconArrow width={18} height={18} />
            </Link>
          </div>
          <ServiceRows services={services} />
        </div>
      </Section>

      {/* ZIELGRUPPEN */}
      <Section tone="dark" ariaLabelledBy="zielgruppen">
        <div className="mb-12 grid gap-6 lg:grid-cols-2 lg:items-end">
          <SectionHead eyebrow={audienceHead.eyebrow} headline={audienceHead.headline} tone="dark" />
          <p className="max-w-xl text-lg leading-relaxed text-ink-300">{audienceHead.intro}</p>
        </div>
        <AudienceRows groups={groups} />
      </Section>

      {/* ABLAUF */}
      <Section tone="white" ariaLabelledBy="ablauf">
        <div className="mb-14 grid gap-6 lg:grid-cols-2 lg:items-end">
          <SectionHead eyebrow={process.eyebrow} headline={process.headline} />
          <p className="max-w-xl text-lg leading-relaxed text-ink-700">{process.intro}</p>
        </div>
        <ProcessTimeline steps={process.steps as { title: string; text: string }[]} />
        <p className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-ink-200 pt-6 font-semibold">
          {process.followUp}
          <Link href="/so-funktionierts" className="link-arrow">
            Ablauf im Detail <IconArrow width={18} height={18} />
          </Link>
        </p>
      </Section>

      {/* WAS WIR ABHOLEN */}
      <Section tone="sand" ariaLabelledBy="abholung">
        <SectionHead eyebrow={oilsHead.eyebrow} headline={oilsHead.headline} intro={oilsHead.intro} className="mb-12" />
        <OilLists oils={oils} notTitle={oilsHead.notTitle} notText={oilsHead.notText} />
        <p className="mt-6 text-sm text-ink-600">Welche Sorten im Einzelfall angenommen werden, bestätigen wir vorab im Gespräch.</p>
      </Section>

      {/* NACHHALTIGKEIT */}
      <section className="on-dark relative overflow-hidden bg-ink-950 text-ivory-100">
        <RingsArt className="pointer-events-none absolute -left-32 top-1/2 hidden h-[30rem] w-[30rem] -translate-y-1/2 text-gold-500/15 lg:block" />
        <div className="container-site relative grid gap-10 py-16 lg:grid-cols-[1fr_1fr] lg:py-24">
          <SectionHead eyebrow={sustain.eyebrow} headline={sustain.headline} tone="dark" className="lg:col-start-1" />
          <div>
            <RichText text={sustain.text} className="space-y-4 text-lg leading-relaxed text-ink-200" />
            <Link href="/nachhaltigkeit" className="link-arrow mt-8">
              {sustain.link} <IconArrow width={18} height={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* EINSATZGEBIET */}
      <Section tone="white" ariaLabelledBy="einsatzgebiet">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <SectionHead eyebrow={areasHead.eyebrow} headline={areasHead.headline} intro={areasHead.intro} />
          <div className="self-center">
            <AreaChips areas={areas} />
            <Link href="/einsatzgebiet" className="link-arrow mt-8">
              Zum Einsatzgebiet <IconArrow width={18} height={18} />
            </Link>
          </div>
        </div>
      </Section>

      {/* FAQ */}
      <Section tone="ivory" ariaLabelledBy="faq">
        <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead eyebrow={faqHead.eyebrow} headline={faqHead.headline} />
            <Link href="/faq" className="link-arrow mt-8">
              Alle Fragen <IconArrow width={18} height={18} />
            </Link>
          </div>
          <FaqList items={faqs.slice(0, 6).map((f) => ({ question: f.question, answer: f.answer }))} />
        </div>
      </Section>

      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
    </>
  );
}
