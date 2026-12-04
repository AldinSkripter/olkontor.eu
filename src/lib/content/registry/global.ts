import { area, image, items, text, url } from '../types';

export const globalGroups = {
  'global.nav': {
    label: 'Hauptnavigation',
    page: 'Allgemein',
    description: 'Menüpunkte im Header (Desktop und Mobil).',
    fields: {
      items: items(
        'Menüpunkte',
        { label: { label: 'Bezeichnung', type: 'text' }, href: { label: 'Link (z. B. /kontakt)', type: 'text' } },
        [
          { label: 'Startseite', href: '/' },
          { label: 'Leistungen', href: '/leistungen' },
          { label: "So funktioniert's", href: '/so-funktionierts' },
          { label: 'Für Unternehmen', href: '/gastronomie' },
          { label: 'Über uns', href: '/ueber-uns' },
          { label: 'Kontakt', href: '/kontakt' },
        ],
        { itemLabel: 'Menüpunkt' },
      ),
      ctaLabel: text('Button im Header', 'Angebot anfordern'),
      mobileCall: text('Mobile Leiste: Anrufen', 'Anrufen'),
      mobileOffer: text('Mobile Leiste: Angebot', 'Angebot anfordern'),
    },
  },
  'global.footer': {
    label: 'Footer',
    page: 'Allgemein',
    fields: {
      description: area(
        'Kurzbeschreibung',
        'Öl-Kontor kauft gebrauchte Speiseöle und pflanzliche Fette von Gastronomie und Gewerbe an und holt sie nach Terminvereinbarung ab.',
        { rows: 3 },
      ),
      serviceLinks: items(
        'Leistungen (Links)',
        { label: { label: 'Bezeichnung', type: 'text' }, href: { label: 'Link', type: 'text' } },
        [
          { label: 'Altspeiseöl-Ankauf', href: '/altspeiseoel-ankauf' },
          { label: 'Frittieröl-Abholung', href: '/frittieroel-abholung' },
          { label: 'Pflanzliche Öle und Fette', href: '/pflanzliche-fette' },
          { label: 'Altspeiseöl verkaufen', href: '/altspeiseoel-verkaufen' },
        ],
        { itemLabel: 'Link' },
      ),
      companyLinks: items(
        'Unternehmen (Links)',
        { label: { label: 'Bezeichnung', type: 'text' }, href: { label: 'Link', type: 'text' } },
        [
          { label: "So funktioniert's", href: '/so-funktionierts' },
          { label: 'Für Gastronomie', href: '/gastronomie' },
          { label: 'Nachhaltigkeit', href: '/nachhaltigkeit' },
          { label: 'Über uns', href: '/ueber-uns' },
          { label: 'Häufige Fragen', href: '/faq' },
          { label: 'Kontakt', href: '/kontakt' },
        ],
        { itemLabel: 'Link' },
      ),
    },
  },
  'global.cta': {
    label: 'Abschluss-CTA (wiederverwendbar)',
    page: 'Allgemein',
    fields: {
      headline: text('Überschrift', 'Machen Sie mehr aus Ihrem **Altspeiseöl.**'),
      text: area(
        'Text',
        'Fragen Sie jetzt Ihr individuelles Angebot an und finden Sie eine passende Lösung für Ihren Gastronomiebetrieb.',
        { rows: 3 },
      ),
      button: text('Button', 'Jetzt Angebot anfordern'),
    },
  },
  'global.brand': {
    label: 'Marke (Logo, Favicon, Social Image)',
    page: 'Allgemein',
    description: 'Leer lassen, um die mitgelieferten Markendateien zu verwenden.',
    fields: {
      logo: image('Logo (heller Hintergrund)', '', { help: 'Wird im Header verwendet. SVG oder PNG mit Transparenz.' }),
      logoDark: image('Logo (dunkler Hintergrund)', '', { help: 'Wird im Footer verwendet.' }),
      favicon: image('Favicon', '', { help: 'Quadratisch, mind. 512 × 512 px (PNG).' }),
      ogImage: image('Standard-Open-Graph-Bild', '', { help: '1200 × 630 px.' }),
    },
  },
  'global.notice': {
    label: 'Hinweisleiste (optional)',
    page: 'Allgemein',
    description: 'Schmale Leiste über dem Header, z. B. für Betriebsferien. Leer = ausgeblendet.',
    fields: {
      text: text('Hinweistext', ''),
      link: url('Link (optional)', ''),
    },
  },
} as const;
