import Link from 'next/link';
import { ContactForm } from '@/components/site/ContactForm';
import { db } from '@/lib/db';
import { resolveMediaUrl } from '@/lib/media-url';
import { buildMetadata } from '@/lib/seo';
import { getCompany } from '@/lib/settings';
import { euro, isTradeCategory, TRADE_CATEGORIES } from '@/lib/trade';

const path = '/fahrzeughandel';
const title = 'Fahrzeuge & Maschinen – An- und Verkauf | Öl-Kontor';
const description = 'An- und Verkauf von Pkw, Nutzfahrzeugen, Agrarfahrzeugen, Traktoren, Rasenmähern und Maschinen. Jetzt bei Öl-Kontor anfragen.';

export async function generateMetadata() {
  return buildMetadata({ path, title, description });
}

export default async function TradePage({ searchParams }: { searchParams: Promise<{ kategorie?: string; anfrage?: string; inserat?: string }> }) {
  const query = await searchParams;
  const category = isTradeCategory(query.kategorie) ? query.kategorie : undefined;
  const listingId = typeof query.inserat === 'string' && /^c[a-z0-9]{24}$/.test(query.inserat) ? query.inserat : undefined;
  const [listings, company, selected] = await Promise.all([
    db.tradeListing.findMany({ where: { published: true, category }, orderBy: { updatedAt: 'desc' } }),
    getCompany(),
    listingId ? db.tradeListing.findFirst({ where: { id: listingId, published: true } }) : null,
  ]);
  const cards = await Promise.all(listings.map(async (listing) => ({ ...listing, image: await resolveMediaUrl(listing.imageRef, 640) })));
  const direction = selected || query.anfrage === 'kaufen' ? 'buy' : 'sell';
  const formCategory = isTradeCategory(selected?.category) ? selected.category : category;

  return (
    <>
      <section className="on-dark border-b-4 border-gold-500 bg-ink-950 text-ivory-100">
        <div className="container-site py-14 md:py-20">
          <h1 className="max-w-3xl text-[clamp(2.4rem,6vw,4.7rem)] leading-tight">Fahrzeuge &amp; Maschinen kaufen und verkaufen</h1>
          <p className="mt-5 max-w-xl text-lg text-ink-200">Vom Pkw über Nutzfahrzeuge und Traktoren bis zu Rasenmähern und Maschinen. Besichtigung und Übergabe nach Absprache.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={path + '?anfrage=verkaufen#handelsanfrage'} className="btn btn-primary">Fahrzeug oder Maschine anbieten</Link>
            <a href="#bestand" className="btn btn-outline">Verkaufsangebote ansehen</a>
          </div>
        </div>
      </section>
      <section id="bestand" className="scroll-mt-24 bg-ivory-100">
        <div className="container-site py-14">
          <h2 className="text-3xl">Aktuelle Verkaufsangebote</h2>
          <nav aria-label="Fahrzeugkategorien" className="mt-6 flex flex-wrap gap-2">
            <Link href={path + '#bestand'} aria-current={!category ? 'true' : undefined} className={`btn btn-sm ${category ? 'btn-outline' : 'btn-primary'}`}>Alle</Link>
            {Object.entries(TRADE_CATEGORIES).map(([key, label]) => (
              <Link key={key} href={`${path}?kategorie=${key}#bestand`} aria-current={category === key ? 'true' : undefined}
                className={`btn btn-sm ${category === key ? 'btn-primary' : 'btn-outline'}`}>{label}</Link>
            ))}
          </nav>
          {cards.length ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((item) => (
                <article key={item.id} className="flex flex-col overflow-hidden border border-ink-200 bg-white">
                  {item.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt={item.title} loading="lazy" className="aspect-[16/10] w-full object-cover" />
                  )}
                  <div className="flex flex-1 flex-col items-start p-5">
                    <p className="text-sm font-bold text-gold-800">{isTradeCategory(item.category) ? TRADE_CATEGORIES[item.category] : 'Fahrzeuge & Maschinen'}</p>
                    <h3 className="mt-2 text-xl [overflow-wrap:anywhere]">{item.title}</h3>
                    <p className="mt-3 whitespace-pre-line text-sm text-ink-700 [overflow-wrap:anywhere]">{item.description}</p>
                    <p className="mt-auto pt-5 font-bold">{item.priceCents == null ? 'Preis auf Anfrage' : euro(item.priceCents)}</p>
                    <Link href={`${path}?anfrage=kaufen&inserat=${item.id}#handelsanfrage`} className="btn btn-primary btn-sm mt-4">Zum Angebot anfragen</Link>
                  </div>
                </article>
              ))}
            </div>
          ) : <p className="mt-8 text-ink-700">Aktuell sind {category ? 'in dieser Kategorie ' : ''}keine Angebote online.</p>}
        </div>
      </section>
      <section id="handelsanfrage" className="scroll-mt-24 bg-white">
        <div className="container-site grid gap-8 py-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <div>
            <h2 className="text-3xl">{direction === 'sell' ? 'Fahrzeug oder Maschine anbieten' : 'Kauf anfragen'}</h2>
            {selected ? <p className="mt-3 font-semibold">{selected.title}</p> : (
              <p className="mt-3 max-w-sm text-ink-700">{direction === 'sell'
                ? 'Nennen Sie uns Marke, Modell, Baujahr, Zustand und Ihre Preisvorstellung.'
                : 'Beschreiben Sie, welches Fahrzeug oder welche Maschine Sie suchen.'}</p>
            )}
            <Link href={`${path}?anfrage=${direction === 'sell' ? 'kaufen' : 'verkaufen'}#handelsanfrage`} className="link-arrow mt-5">
              {direction === 'sell' ? 'Ich möchte kaufen' : 'Ich möchte verkaufen'}
            </Link>
          </div>
          <ContactForm key={`${direction}:${selected?.id ?? category ?? ''}`} phone={company.phone} phoneHref={company.phoneHref}
            trade={{ direction, category: formCategory, listingId: formCategory ? selected?.id : undefined }} />
        </div>
      </section>
    </>
  );
}
