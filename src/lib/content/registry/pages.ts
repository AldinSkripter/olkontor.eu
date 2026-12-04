import { area, items, pageFields, text, type FieldDef } from '../types';

/**
 * Inhaltsgruppen der öffentlichen Unterseiten (deutsche Standardtexte, im Admin unter „Inhalte“ editierbar).
 * Leitplanken für alle Texte: keine erfundenen Zahlen, Preise, Fristen, Zertifikate, Referenzen oder Garantien;
 * konkrete Konditionen werden „individuell vereinbart“ und im Angebot festgehalten.
 */

type Section = { heading: string; text: string };
type Related = { title: string; text: string; href: string };

const sectionFields = {
  heading: { label: 'Überschrift', type: 'text' as const },
  text: { label: 'Text (Absätze mit Leerzeile, Listen mit „- “)', type: 'textarea' as const },
};
const relatedFields = {
  title: { label: 'Titel', type: 'text' as const },
  text: { label: 'Kurztext', type: 'textarea' as const },
  href: { label: 'Link (z. B. /faq)', type: 'text' as const },
};

/** Gemeinsame Struktur der Inhaltsseiten: Kopf, Abschnitte, Hinweis, weiterführende Links + SEO-Felder. */
function contentPage<X extends Record<string, FieldDef> = Record<never, never>>(o: {
  label: string;
  page: string;
  path: string;
  seo: { title: string; description: string };
  eyebrow: string;
  title: string;
  intro: string;
  sections: Section[];
  noteTitle: string;
  noteText: string;
  related: Related[];
  extra?: X;
}) {
  return {
    label: o.label,
    page: o.page,
    path: o.path,
    fields: pageFields(
      {
        eyebrow: text('Marke (kleine Zeile über der H1)', o.eyebrow),
        title: text('Überschrift (H1)', o.title, { help: 'Text zwischen ** ** wird golden hervorgehoben.' }),
        intro: area('Einleitung', o.intro, { rows: 4 }),
        sections: items('Inhaltsabschnitte', sectionFields, o.sections, { itemLabel: 'Abschnitt' }),
        noteTitle: text('Hinweisbox – Titel', o.noteTitle),
        noteText: area('Hinweisbox – Text', o.noteText, { rows: 4 }),
        related: items('Weiterführende Links', relatedFields, o.related, { itemLabel: 'Link' }),
        ...((o.extra ?? {}) as X),
      },
      o.seo,
    ),
  };
}


export const pageGroups = {
  // ───────────────────────── Leistungen ─────────────────────────
  'page.leistungen': contentPage({
    label: 'Seite: Leistungen',
    page: 'Leistungen',
    path: '/leistungen',
    seo: {
      title: 'Leistungen: Altspeiseöl-Ankauf & Abholung | Öl-Kontor',
      description: 'Ankauf und Abholung von gebrauchtem Speiseöl, Frittieröl und pflanzlichen Fetten für Gastronomie und Gewerbe. Individuelle Konditionen, Abholung nach Termin.',
    },
    eyebrow: 'Leistungen',
    title: 'Ankauf und Abholung – **für Ihren Küchenbetrieb**',
    intro:
      'Öl-Kontor kauft gebrauchte pflanzliche Speiseöle und Fette von Gastronomie und Gewerbe an und holt sie nach Terminvereinbarung bei Ihnen ab. Auf dieser Seite sehen Sie, welche Leistung wann passt.',
    sections: [
      {
        heading: 'Eine Anfrage, ein Ansprechpartner',
        text: 'Sie schildern uns einmal, was in Ihrem Betrieb anfällt. Daraus entsteht ein individuelles Angebot, in dem Konditionen und Abholung festgehalten sind.\n\nSie müssen keine mehreren Stellen koordinieren: Ankauf, Terminabsprache und Abholung laufen über uns.',
      },
      {
        heading: 'Individuell statt pauschal',
        text: 'Ein Imbiss mit einer Fritteuse hat andere Anforderungen als ein Hotel mit mehreren Küchen. Deshalb legen wir Konditionen, Behälter und Abholrhythmus gemeinsam mit Ihnen fest und nennen keine Pauschalpreise.\n\nWas vereinbart wird, steht schriftlich im Angebot.',
      },
      {
        heading: 'Was nicht zu unseren Leistungen gehört',
        text: 'Wir nehmen ausschließlich gebrauchte Speiseöle und Speisefette pflanzlicher Herkunft an. Motoröl, Schmieröl, Hydrauliköl und andere Mineralöle gehören nicht dazu – auch nicht in kleinen Mengen.\n\nAbfälle anderer Art nehmen wir bei der Abholung nicht mit.',
      },
    ],
    noteTitle: 'Konditionen werden individuell vereinbart',
    noteText:
      'Ob und zu welchen Bedingungen wir Ihr Altspeiseöl ankaufen, hängt vom Einzelfall ab. Fragen Sie unverbindlich an – wir besprechen alles Weitere persönlich mit Ihnen.',
    related: [
      { title: 'Für Gastronomie und Gewerbe', text: 'Orientierung nach Betriebsart: Restaurant, Hotel, Imbiss, Großküche.', href: '/gastronomie' },
      { title: "So funktioniert's", text: 'Der Ablauf von der Anfrage bis zur Abholung im Detail.', href: '/so-funktionierts' },
      { title: 'Häufige Fragen', text: 'Antworten zu Ölarten, Behältern und Abholung.', href: '/faq' },
    ],
    extra: {
      decisionTitle: text('Entscheidungshilfe – Überschrift', 'Welche Leistung passt zu **Ihrem Betrieb?**'),
      decisions: items(
        'Entscheidungshilfe – Einträge',
        { title: { label: 'Situation', type: 'text' }, text: { label: 'Erläuterung', type: 'textarea' }, href: { label: 'Link', type: 'text' } },
        [
          { title: 'Sie möchten wissen, wie der Ankauf funktioniert', text: 'Was den Wert Ihres Altöls beeinflusst und wie ein Angebot entsteht.', href: '/altspeiseoel-ankauf' },
          { title: 'In Ihrer Küche wird frittiert', text: 'Abholung des verbrauchten Frittieröls nach Ihrem Ölwechsel.', href: '/frittieroel-abholung' },
          { title: 'Sie haben weitere Öle oder Fette', text: 'Pflanzliche Speiseöle und -fette neben dem Frittieröl, inklusive Abgrenzung.', href: '/pflanzliche-fette' },
          { title: 'Sie möchten direkt anbieten', text: 'Kurzer Weg zur Anfrage – mit Formular und Telefon.', href: '/altspeiseoel-verkaufen' },
        ],
        { itemLabel: 'Situation' },
      ),
    },
  }),

  // ───────────────────────── Altspeiseöl-Ankauf ─────────────────────────
  'page.altspeiseoel-ankauf': contentPage({
    label: 'Seite: Altspeiseöl-Ankauf',
    page: 'Leistungen',
    path: '/altspeiseoel-ankauf',
    seo: {
      title: 'Altspeiseöl Ankauf für Gastronomie & Gewerbe | Öl-Kontor',
      description: 'Altspeiseöl-Ankauf: Was den Wert Ihres gebrauchten Speiseöls beeinflusst und wie Sie ein individuelles Angebot von Öl-Kontor erhalten.',
    },
    eyebrow: 'Altspeiseöl-Ankauf',
    title: 'Altspeiseöl-Ankauf: **fair und transparent** vereinbart',
    intro:
      'Gebrauchtes Speiseöl ist mehr als Abfall: Es ist ein pflanzlicher Rohstoff. Wir bieten Ihnen an, ihn anzukaufen und abzuholen – zu Konditionen, die wir gemeinsam mit Ihnen festlegen.',
    sections: [
      {
        heading: 'Was Ankauf bei uns bedeutet',
        text: 'Sie bieten uns Ihr gebrauchtes Speiseöl an, wir prüfen Ihre Angaben und machen Ihnen ein Angebot. Wird man sich einig, holen wir das Öl zum vereinbarten Termin ab.\n\nOb und zu welchem Preis angekauft wird, hängt vom Einzelfall ab. Deshalb gibt es bei uns keine Preisliste, sondern ein persönliches Angebot.',
      },
      {
        heading: 'Was den Wert Ihres Altöls beeinflusst',
        text: 'Mehrere Faktoren spielen zusammen:\n\n- **Menge:** Wie viel fällt über einen Zeitraum an?\n- **Ölart:** Frittieröl, Bratöl oder Speisefett – und welche Sorte?\n- **Zustand und Reinheit:** Frei von Fremdstoffen, Wasser und Speiseresten?\n- **Abholrhythmus:** Einmalig oder regelmäßig?\n- **Standort:** Wie gut ist Ihr Betrieb erreichbar?\n\nBewusst nennen wir hier keine Preise – sie wären für Ihre Situation nicht aussagekräftig.',
      },
      {
        heading: 'So kommt ein Angebot zustande',
        text: 'Sie senden uns eine unverbindliche Anfrage mit den wichtigsten Angaben. Wir melden uns, klären offene Fragen und erstellen ein schriftliches Angebot mit Ankaufskonditionen und Abholvereinbarung.\n\nErst wenn Sie dem Angebot zustimmen, wird die Abholung verbindlich eingeplant.',
      },
      {
        heading: 'Welche Angaben uns helfen',
        text: '- Art Ihres Betriebs (z. B. Restaurant, Imbiss, Hotel)\n- ungefähre monatliche Menge – auch eine Schätzung genügt\n- Art des Öls oder Fetts\n- ob Sie bereits einen Sammelbehälter haben\n- Standort und Zugang zum Lagerplatz\n- gewünschter Rhythmus: einmalig oder regelmäßig',
      },
      {
        heading: 'Abrechnung und Zahlung',
        text: 'Wie abgerechnet und bezahlt wird, vereinbaren wir individuell und halten es im Angebot fest. So haben Sie alles Wesentliche schriftlich vorliegen, bevor die erste Abholung stattfindet.',
      },
    ],
    noteTitle: 'Unverbindlich anfragen',
    noteText: 'Die Anfrage verpflichtet Sie zu nichts. Sie entscheiden erst, wenn Sie das Angebot kennen.',
    related: [
      { title: 'Frittieröl-Abholung', text: 'Wenn in Ihrer Küche regelmäßig Frittieröl gewechselt wird.', href: '/frittieroel-abholung' },
      { title: 'Pflanzliche Öle und Fette', text: 'Welche weiteren Sorten infrage kommen – und welche nicht.', href: '/pflanzliche-fette' },
      { title: 'Altspeiseöl verkaufen', text: 'Direkt zum Formular für Ihre Anfrage.', href: '/altspeiseoel-verkaufen' },
    ],
  }),

  // ───────────────────────── Frittieröl-Abholung ─────────────────────────
  'page.frittieroel-abholung': contentPage({
    label: 'Seite: Frittieröl-Abholung',
    page: 'Leistungen',
    path: '/frittieroel-abholung',
    seo: {
      title: 'Frittieröl Abholung für Restaurants & Imbisse | Öl-Kontor',
      description: 'Verbrauchtes Frittieröl aus Fritteusen abholen lassen: Termin nach Ihrem Ölwechsel, Hinweise zum sicheren Sammeln, individuelle Konditionen.',
    },
    eyebrow: 'Frittieröl-Abholung',
    title: 'Frittieröl-Abholung – **abgestimmt auf Ihren Ölwechsel**',
    intro:
      'Wo frittiert wird, wird irgendwann das Öl gewechselt. Wir holen das verbrauchte Frittieröl zum vereinbarten Termin bei Ihnen ab, damit es nicht lange im Betrieb gelagert werden muss.',
    sections: [
      {
        heading: 'Frittieröl: der Alltagsfall in der Gastronomie',
        text: 'Fritteusen laufen im Tagesgeschäft fast ununterbrochen. Wie oft das Öl gewechselt wird, hängt von Speisen, Auslastung und Ihren Qualitätsansprüchen ab – und damit auch, wie viel verbrauchtes Öl anfällt.\n\nDiese Menge ist für uns der Ausgangspunkt: Wir richten die Abholung nach Ihrem Rhythmus, nicht umgekehrt.',
      },
      {
        heading: 'Abholung nach Ihrem Ölwechsel planen',
        text: 'Am besten stimmen wir den Abholtermin auf Ihren Ölwechsel ab. So steht das Altöl nur kurz im Betrieb, und Ihr Lagerplatz bleibt frei.\n\nBei wechselnden Mengen – etwa in Saisonzeiten – sprechen wir flexible Termine ab.',
      },
      {
        heading: 'Frittieröl sicher sammeln',
        text: 'Einige Hinweise aus der Praxis (Details klären wir im Gespräch):\n\n- Öl vollständig abkühlen lassen, bevor Sie es umfüllen – Verbrühungsgefahr.\n- Grobe Speisereste möglichst vorher aussieben.\n- Dichte, standsichere Behälter verwenden und eindeutig beschriften.\n- Kein Wasser, keine Reinigungsmittel und keine Mineralöle beimischen.\n- Behälter so lagern, dass nichts auslaufen kann.',
      },
      {
        heading: 'Frittieröl und Bratöl',
        text: 'Neben Fritteusenöl fällt in vielen Küchen auch Bratöl an, etwa aus Pfannen oder Kippbratpfannen. Ob und wie wir es mitnehmen, besprechen wir vorab – schildern Sie uns einfach, was bei Ihnen anfällt.',
      },
      {
        heading: 'Regelmäßig oder einmalig',
        text: 'Fällt laufend Frittieröl an, vereinbaren wir einen festen Abholrhythmus. Für Umbauten, Betriebsübergaben oder größere Einmalmengen ist auch eine einmalige Abholung möglich.',
      },
    ],
    noteTitle: 'Sicherheit geht vor',
    noteText: 'Heißes Öl nie umfüllen oder transportieren. Warten Sie, bis es vollständig abgekühlt ist – das schützt Ihr Team und verhindert Unfälle beim Umfüllen.',
    related: [
      { title: 'Altspeiseöl-Ankauf', text: 'Wie der Ankauf funktioniert und was den Wert beeinflusst.', href: '/altspeiseoel-ankauf' },
      { title: 'Für Imbisse', text: 'Kleine Mengen, wenig Platz, feste Öffnungszeiten.', href: '/imbisse' },
      { title: 'Für Restaurants', text: 'Abholung, die den Service nicht stört.', href: '/restaurants' },
    ],
  }),

  // ───────────────────────── Pflanzliche Öle und Fette ─────────────────────────
  'page.pflanzliche-fette': contentPage({
    label: 'Seite: Pflanzliche Öle und Fette',
    page: 'Leistungen',
    path: '/pflanzliche-fette',
    seo: {
      title: 'Pflanzliche Öle & Fette abholen lassen | Öl-Kontor',
      description: 'Welche pflanzlichen Speiseöle und Speisefette Öl-Kontor abholt – und welche nicht. Klare Abgrenzung zu Motoröl und Mineralöl, Einzelfälle nach Absprache.',
    },
    eyebrow: 'Pflanzliche Öle und Fette',
    title: 'Pflanzliche Öle und Fette – **was infrage kommt**',
    intro:
      'Nicht nur Frittieröl: In Küchen fallen verschiedene gebrauchte Öle und Fette an. Hier erfahren Sie, welche pflanzlichen Sorten wir anfragen können und wo die Grenze liegt.',
    sections: [
      {
        heading: 'Mehr als Frittieröl',
        text: 'Küchen verwenden Öle und Fette für ganz unterschiedliche Zwecke: zum Frittieren, Braten und Backen. Entsprechend verschieden sind die Rückstände.\n\nWenn Sie neben Frittieröl weitere pflanzliche Speiseöle oder -fette sammeln, nennen Sie uns diese in Ihrer Anfrage.',
      },
      {
        heading: 'Feste Fette und Mischungen',
        text: 'Manche pflanzlichen Speisefette werden bei Raumtemperatur fest. Dafür eignen sich Behälter mit weiter Öffnung, aus denen sich das Fett gut entnehmen lässt.\n\nFallen mehrere pflanzliche Öle gemischt an, ist das kein Ausschlusskriterium – sprechen Sie uns darauf an, damit wir es bei der Abstimmung berücksichtigen.',
      },
      {
        heading: 'Tierische Fette und Sonderfälle',
        text: 'Schmalz, Bratenfett und andere tierische Fette gehören nicht automatisch zu unserem Angebot. Fragen Sie bitte vorab an; ob wir sie im Einzelfall mitnehmen können, klären wir individuell.',
      },
      {
        heading: 'Eindeutige Abgrenzung zu Mineralöl',
        text: 'Wir sind kein Abnehmer für Motoröl, Schmieröl, Hydrauliköl oder andere Mineralöle. Diese Stoffe dürfen nicht mit Speiseölen vermischt werden – schon kleine Beimengungen machen eine Charge für uns unbrauchbar.\n\nTrennen Sie deshalb Behälter und Lagerorte konsequent.',
      },
    ],
    noteTitle: 'Kein Motoröl. Kein Mineralöl.',
    noteText:
      'Angenommen werden nur gebrauchte Speiseöle und Speisefette pflanzlicher Herkunft aus der Küche. Alles andere nehmen wir nicht mit.',
    related: [
      { title: 'Frittieröl-Abholung', text: 'Der Standardfall in der Gastronomie.', href: '/frittieroel-abholung' },
      { title: 'Altspeiseöl-Ankauf', text: 'Wie Konditionen zustande kommen.', href: '/altspeiseoel-ankauf' },
      { title: 'Häufige Fragen', text: 'Welche Speiseöle werden angekauft?', href: '/faq' },
    ],
    extra: {
      listTitle: text('Liste – Überschrift', 'Diese pflanzlichen Öle und Fette **sprechen wir an**'),
      listIntro: area('Liste – Einleitung', 'Welche Sorten im Einzelfall angenommen werden, bestätigen wir vorab im Gespräch.', { rows: 3 }),
    },
  }),

  // ───────────────────────── Landingpage: Altspeiseöl verkaufen ─────────────────────────
  'page.lp-verkaufen': {
    label: 'Seite: Altspeiseöl verkaufen (Google-Ads-Landingpage)',
    page: 'Landingpage',
    path: '/altspeiseoel-verkaufen',
    description: 'Conversion-orientierte Seite für Anzeigen. Das Anfrageformular steht direkt neben der Einleitung.',
    fields: pageFields(
      {
        eyebrow: text('Marke', 'Für Gastronomie und Gewerbe'),
        title: text('Überschrift (H1)', 'Gebrauchtes Speiseöl verkaufen – **individuelles Angebot** anfordern.'),
        intro: area(
          'Kurzbeschreibung der Leistung',
          'Öl-Kontor kauft gebrauchte Speiseöle und pflanzliche Fette von Betrieben an und holt sie nach Terminvereinbarung ab. Senden Sie uns Ihre Angaben – wir melden uns mit einem persönlichen Angebot.',
          { rows: 4 },
        ),
        bullets: items(
          'Kernpunkte neben der Überschrift',
          { text: { label: 'Text', type: 'text' } },
          [
            { text: 'Individuelle Ankaufskonditionen statt Pauschalpreis' },
            { text: 'Abholung bei Ihnen im Betrieb – nach Terminvereinbarung' },
            { text: 'Einmalig oder regelmäßig, je nach Menge' },
            { text: 'Anfrage unverbindlich, schriftliches Angebot' },
          ],
          { itemLabel: 'Punkt' },
        ),
        formTitle: text('Formular – Titel', 'Jetzt Angebot anfragen'),
        formNote: text('Formular – Hinweis', 'Dauert nur wenige Minuten. Pflichtfelder sind markiert.'),
        benefitsHeadline: text('Vorteile – Überschrift', 'Warum Betriebe bei uns **anfragen**'),
        benefits: items(
          'Vorteile',
          { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' } },
          [
            { title: 'Persönliches Angebot', text: 'Menge, Ölart und Rhythmus fließen in ein individuelles Angebot ein – ohne Standardpreisliste.' },
            { title: 'Abholung vor Ort', text: 'Sie müssen nichts anliefern. Das gesammelte Öl wird nach Absprache in Ihrem Betrieb abgeholt.' },
            { title: 'Passend zum Küchenalltag', text: 'Termine richten wir nach Ölwechsel, Öffnungszeiten und Lagerplatz.' },
            { title: 'Klare Abgrenzung', text: 'Wir nehmen nur pflanzliche Speiseöle und -fette an – kein Motoröl, kein Mineralöl.' },
          ],
          { itemLabel: 'Vorteil' },
        ),
        audienceHeadline: text('Zielgruppen – Überschrift', 'Für wen die Anfrage **gedacht ist**'),
        audienceText: area('Zielgruppen – Text', 'Unser Angebot richtet sich an gewerbliche Betriebe, in denen gebrauchtes Speiseöl anfällt. Eine Auswahl:', { rows: 2 }),
        stepsHeadline: text('Ablauf – Überschrift', 'So läuft Ihre Anfrage **ab**'),
        steps: items(
          'Ablauf',
          { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' } },
          [
            { title: 'Formular ausfüllen', text: 'Betrieb, Ölart und ungefähre Menge angeben – mehr brauchen wir zunächst nicht.' },
            { title: 'Wir melden uns', text: 'Wir klären Rückfragen und besprechen Konditionen und Abholung mit Ihnen.' },
            { title: 'Abholung vereinbaren', text: 'Nach Ihrer Zustimmung legen wir den Termin fest und holen das Öl bei Ihnen ab.' },
          ],
          { itemLabel: 'Schritt' },
        ),
        faqHeadline: text('FAQ – Überschrift', 'Kurz beantwortet'),
        faqs: items(
          'FAQ der Landingpage',
          { question: { label: 'Frage', type: 'text' }, answer: { label: 'Antwort', type: 'textarea' } },
          [
            { question: 'Ist die Anfrage verbindlich?', answer: 'Nein. Mit der Anfrage entstehen keine Verpflichtungen. Erst wenn Sie ein Angebot erhalten und ihm zustimmen, wird die Abholung vereinbart.' },
            { question: 'Welche Öle können Sie verkaufen?', answer: 'Gebrauchte pflanzliche Speiseöle und Speisefette aus der Küche, zum Beispiel Frittieröl. Motoröl und andere Mineralöle sind ausgeschlossen.' },
            { question: 'Muss ich das Öl selbst anliefern?', answer: 'Nein. Die Abholung erfolgt bei Ihnen im Betrieb zum vereinbarten Termin.' },
            { question: 'Wie viel bekomme ich für mein Öl?', answer: 'Das hängt unter anderem von Menge, Ölart, Zustand und Rhythmus ab. Wir nennen deshalb keine Pauschalpreise, sondern erstellen ein individuelles Angebot.' },
            { question: 'Brauche ich einen speziellen Behälter?', answer: 'Geeignet sind dicht verschließbare, saubere und standsichere Behälter. Ob Ihr vorhandener Behälter passt, klären wir mit Ihnen vorab.' },
          ],
          { itemLabel: 'Frage' },
        ),
        serviceDescription: area(
          'Beschreibung für Suchmaschinen (Service-Daten)',
          'Ankauf und Abholung von gebrauchtem Speiseöl und pflanzlichen Fetten bei Gastronomie und Gewerbe nach Terminvereinbarung.',
          { rows: 2 },
        ),
      },
      {
        title: 'Gebrauchtes Speiseöl verkaufen – Angebot anfordern | Öl-Kontor',
        description: 'Gebrauchtes Speiseöl verkaufen: Öl-Kontor kauft Frittieröl und pflanzliche Fette von Gastronomie und Gewerbe an. Jetzt individuelles Angebot anfordern.',
      },
    ),
  },

  // ───────────────────────── Gastronomie (Hub) ─────────────────────────
  'page.gastronomie': contentPage({
    label: 'Seite: Für Gastronomie',
    page: 'Zielgruppen',
    path: '/gastronomie',
    seo: {
      title: 'Altspeiseöl für Gastronomie & Gewerbe | Öl-Kontor',
      description: 'Altspeiseöl-Abholung für Restaurants, Hotels, Imbisse, Großküchen, Catering und Lebensmittelbetriebe: Orientierung nach Betriebsart.',
    },
    eyebrow: 'Für Gastronomie und Gewerbe',
    title: 'Eine Lösung, **viele Küchen**',
    intro:
      'Ob Restaurant, Hotel, Imbiss oder Großküche: Überall, wo gebraten und frittiert wird, fällt gebrauchtes Speiseöl an. Wählen Sie Ihre Betriebsart und sehen Sie, worauf es dort ankommt.',
    sections: [
      {
        heading: 'Was alle Küchen verbindet',
        text: 'Das Öl fällt im laufenden Betrieb an – oft zu Zeiten, in denen niemand Zeit hat, sich darum zu kümmern. Deshalb muss die Abholung planbar sein und darf den Betrieb nicht stören.\n\nDazu gehört eine klare Absprache: Wann ist jemand vor Ort? Wo steht der Behälter? Wie kommt man dorthin?',
      },
      {
        heading: 'Behälter und Lagerplatz',
        text: 'Wie viel Platz hat Ihr Betrieb für Sammelbehälter – im Innenhof, im Keller, im Lagerraum? Das beeinflusst, wie oft abgeholt werden sollte und welche Behälter sinnvoll sind.\n\nWir besprechen das mit Ihnen, bevor der erste Termin feststeht.',
      },
      {
        heading: 'Abholung planen, ohne Ihren Alltag zu stören',
        text: 'Küchen haben Stoßzeiten, Ruhetage und Ferien. Ein Abholtermin soll dazu passen, nicht dagegen arbeiten. Teilen Sie uns Ihre Zeitfenster mit – wir richten uns danach, soweit es organisatorisch möglich ist.',
      },
      {
        heading: 'Weitere Betriebe: Pizzerien, Lebensmittelbetriebe, Catering',
        text: 'Auch Pizzerien, Bäckereien mit Fritteuse, Lebensmittelhersteller oder Cateringunternehmen können anfragen, sofern pflanzliche Speiseöle oder -fette anfallen. Schildern Sie uns Ihre Situation einfach im Anfrageformular.',
      },
    ],
    noteTitle: 'Ihr Betrieb ist nicht dabei?',
    noteText: 'Fragen Sie trotzdem an. Entscheidend ist, dass es sich um gebrauchte pflanzliche Speiseöle oder -fette handelt und wir die Abholung organisatorisch einrichten können.',
    related: [
      { title: 'Leistungen im Überblick', text: 'Ankauf, Frittieröl-Abholung und weitere pflanzliche Fette.', href: '/leistungen' },
      { title: 'Einsatzgebiet', text: 'Wo wir derzeit tätig sind.', href: '/einsatzgebiet' },
      { title: 'Angebot anfordern', text: 'Kurzes Formular, unverbindlich.', href: '/angebot-anfordern' },
    ],
    extra: {
      groupsTitle: text('Betriebsarten – Überschrift', 'Nach Betriebsart **orientieren**'),
      groups: items(
        'Betriebsarten',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' }, href: { label: 'Link', type: 'text' } },
        [
          { title: 'Restaurants', text: 'Frittieren, Braten, Servicezeiten: Abholung ohne Störung der Küche.', href: '/restaurants' },
          { title: 'Hotels', text: 'Mehrere Küchen, Bankett, Gäste im Haus: koordinierte Abholung.', href: '/hotels' },
          { title: 'Imbisse, Dönerläden, Fast-Food', text: 'Intensive Fritteusennutzung, wenig Platz, kleine bis mittlere Mengen.', href: '/imbisse' },
          { title: 'Großküchen, Kantinen, Catering', text: 'Größere Mengen, fester Rhythmus, Betriebs- und Veranstaltungsplanung.', href: '/grosskuechen' },
        ],
        { itemLabel: 'Betriebsart' },
      ),
    },
  }),

  // ───────────────────────── Restaurants ─────────────────────────
  'page.restaurants': contentPage({
    label: 'Seite: Restaurants',
    page: 'Zielgruppen',
    path: '/restaurants',
    seo: {
      title: 'Altspeiseöl für Restaurants: Ankauf & Abholung | Öl-Kontor',
      description: 'Restaurants können gebrauchtes Frittier- und Bratöl anbieten. Abholung abgestimmt auf Service, Ölwechsel und Lagerplatz – mit individuellen Konditionen.',
    },
    eyebrow: 'Für Restaurants',
    title: 'Altspeiseöl aus dem Restaurant – **ohne Störung im Service**',
    intro:
      'Im Restaurant kommt das Öl nicht nur aus der Fritteuse: Auch beim Braten und Backen fällt es an. Wir stimmen die Abholung so ab, dass Küche und Service ungestört bleiben.',
    sections: [
      {
        heading: 'Öl im Restaurantalltag',
        text: 'Je nach Speisekarte laufen Fritteuse, Pfannen und Bräter in unterschiedlicher Intensität. Wie viel gebrauchtes Öl anfällt, kann von Woche zu Woche schwanken – etwa mit Reservierungen, Veranstaltungen oder Saison.\n\nGeben Sie uns eine realistische Schätzung; wir passen den Rhythmus an.',
      },
      {
        heading: 'Zwischen Stoßzeiten und Ölwechsel',
        text: 'Ein Ölwechsel passiert meist außerhalb der Stoßzeiten. Genau dort setzen wir an: Der Abholtermin sollte zeitlich zum Wechsel passen, damit das Altöl nicht tagelang in der Küche steht.\n\nGibt es Ruhetage oder Betriebsferien? Dann planen wir diese gleich mit ein.',
      },
      {
        heading: 'Lagerplatz, Geruch, Zugang',
        text: 'Gerade in Innenstadtlagen ist der Platz knapp. Wir klären mit Ihnen:\n\n- Wo kann der Behälter stehen – innen oder außen?\n- Wie ist der Zugang für die Abholung (Hof, Durchfahrt, Treppen)?\n- Wie verhindern Sie Geruchsbelästigung und Verschmutzung?\n\nDichte, saubere Behälter sind hier die einfachste Lösung.',
      },
      {
        heading: 'Was Sie uns vorab sagen sollten',
        text: '- Art der Küche und eingesetzte Öle\n- ungefähre Menge pro Monat\n- Zeitfenster, in denen eine Abholung gut passt\n- vorhandene Behälter\n\nAlles Weitere klären wir im persönlichen Gespräch.',
      },
    ],
    noteTitle: 'Individuelle Konditionen',
    noteText: 'Ob Ankauf und zu welchen Bedingungen, hängt von Ihrer Menge, Ölart und Ihrem Standort ab. Fragen Sie unverbindlich an.',
    related: [
      { title: 'Frittieröl-Abholung', text: 'Hinweise zum sicheren Sammeln und zum Abholtermin.', href: '/frittieroel-abholung' },
      { title: 'Für Hotels', text: 'Wenn mehrere Küchen und Bankettbetrieb im Haus sind.', href: '/hotels' },
      { title: 'Häufige Fragen', text: 'Behälter, Mengen, Abholrhythmus.', href: '/faq' },
    ],
  }),

  // ───────────────────────── Hotels ─────────────────────────
  'page.hotels': contentPage({
    label: 'Seite: Hotels',
    page: 'Zielgruppen',
    path: '/hotels',
    seo: {
      title: 'Altspeiseöl-Abholung für Hotels | Öl-Kontor',
      description: 'Hotels mit Küche, Bankett und Frühstücksbetrieb: koordinierte Abholung von gebrauchtem Speiseöl, abgestimmt auf Haustechnik, Anlieferzonen und Gäste.',
    },
    eyebrow: 'Für Hotels',
    title: 'Altspeiseöl im Hotel – **koordiniert abgeholt**',
    intro:
      'Im Hotel läuft das Öl an mehreren Stellen zusammen: Hauptküche, Bankett, Restaurant, Frühstück. Wir sprechen mit Ihnen ab, wie die Abholung dazu passt – ohne den Gästebetrieb zu berühren.',
    sections: [
      {
        heading: 'Mehrere Küchen, ein Termin',
        text: 'Wenn an verschiedenen Stellen im Haus Öl anfällt, ist es sinnvoll, es zentral zu sammeln. Dann genügt ein Ansprechpartner und ein gemeinsamer Abholtermin.\n\nWir besprechen mit Ihnen, wo der Sammelplatz sein kann und wie das Öl dorthin gelangt.',
      },
      {
        heading: 'Saison, Veranstaltungen, Schwankungen',
        text: 'Hotels kennen Hochphasen: Feiertage, Tagungen, Hochzeiten. Entsprechend schwankt auch die Altölmenge.\n\nWir planen deshalb nicht starr, sondern abgestimmt auf Ihre Auslastung – bei Bedarf mit zusätzlichen Terminen.',
      },
      {
        heading: 'Anlieferzone und Haustechnik',
        text: 'Die Abholung läuft am besten über den Wirtschaftshof oder die Anlieferzone, nicht durch Gästebereiche. Klären Sie mit der Haustechnik:\n\n- Wo steht der Behälter?\n- Wer schließt auf, wer begleitet?\n- Gibt es Zeitfenster, in denen die Zufahrt frei ist?\n\nSo bleibt der Ablauf für alle Beteiligten einfach.',
      },
      {
        heading: 'Verantwortlichkeiten im Haus',
        text: 'Je nach Haus kümmern sich Küchenchef, Einkauf oder Haustechnik um Entsorgungsthemen. Nennen Sie uns die richtige Kontaktperson – dann laufen Terminabsprachen direkt zum richtigen Ansprechpartner.',
      },
    ],
    noteTitle: 'Gäste bleiben unberührt',
    noteText: 'Abholung über Wirtschaftswege, außerhalb sensibler Zeiten: Das besprechen wir mit Ihnen, bevor der erste Termin feststeht.',
    related: [
      { title: 'Für Großküchen', text: 'Wenn größere Mengen mit festem Rhythmus anfallen.', href: '/grosskuechen' },
      { title: "So funktioniert's", text: 'Der Ablauf von der Anfrage bis zur Abholung.', href: '/so-funktionierts' },
      { title: 'Angebot anfordern', text: 'Hotelbetrieb kurz schildern.', href: '/angebot-anfordern' },
    ],
  }),

  // ───────────────────────── Imbisse ─────────────────────────
  'page.imbisse': contentPage({
    label: 'Seite: Imbisse, Dönerläden, Fast-Food',
    page: 'Zielgruppen',
    path: '/imbisse',
    seo: {
      title: 'Altöl für Imbisse, Dönerläden & Fast-Food | Öl-Kontor',
      description: 'Imbisse, Dönerläden und Fast-Food-Betriebe: Gebrauchtes Frittieröl anbieten, Abholung außerhalb der Öffnungszeiten absprechen – individuelle Konditionen.',
    },
    eyebrow: 'Für Imbisse, Dönerläden und Fast-Food',
    title: 'Kleine Küche, **volle Fritteuse**',
    intro:
      'Imbisse und Schnellrestaurants frittieren intensiv – bei oft begrenztem Platz. Wir holen das verbrauchte Öl ab, wenn es für Sie passt, und halten den Aufwand für Ihren Betrieb klein.',
    sections: [
      {
        heading: 'Intensive Fritteusennutzung, kleiner Platz',
        text: 'In einem Imbiss gibt es selten einen eigenen Lagerraum. Gesammeltes Altöl muss deshalb so untergebracht sein, dass es nicht im Weg steht und sicher verschlossen ist.\n\nHandliche Behälter sind dafür oft praktischer als große Fässer. Welche Größe passt, klären wir mit Ihnen.',
      },
      {
        heading: 'Dönerläden und Fast-Food-Betriebe',
        text: 'Auch wenn die Karte verschieden ist, ist die Lage ähnlich: Die Fritteuse läuft den ganzen Tag, das Öl wird regelmäßig gewechselt, und die Zeit für zusätzliche Aufgaben ist knapp.\n\nGenau deshalb kommen wir zu einem vereinbarten Termin und holen das Öl direkt bei Ihnen ab.',
      },
      {
        heading: 'Termine außerhalb der Öffnungszeiten',
        text: 'Viele Imbisse haben lange Öffnungszeiten. Teilen Sie uns mit, wann jemand vor Ort ist – auch vormittags vor der Öffnung oder am Ruhetag. Wir stimmen den Termin darauf ab, soweit organisatorisch möglich.',
      },
      {
        heading: 'Auch kleine Mengen anfragen',
        text: 'Sie müssen keine große Menge nachweisen, um anzufragen. Nennen Sie uns einfach, wie viel bei Ihnen ungefähr anfällt. Ob und wie sich eine Abholung einrichten lässt, besprechen wir im Gespräch.',
      },
    ],
    noteTitle: 'Behälter-Frage offen?',
    noteText: 'Im Formular geben Sie an, ob Sie schon einen Sammelbehälter haben. Falls nicht, klären wir gemeinsam, welche Lösung zu Ihrem Platzangebot passt.',
    related: [
      { title: 'Frittieröl-Abholung', text: 'Tipps zum sicheren Sammeln und zur Terminplanung.', href: '/frittieroel-abholung' },
      { title: 'Altspeiseöl verkaufen', text: 'Direkt zur Anfrage.', href: '/altspeiseoel-verkaufen' },
      { title: 'Häufige Fragen', text: 'Mindestmenge, Behälter, Abholrhythmus.', href: '/faq' },
    ],
  }),

  // ───────────────────────── Großküchen ─────────────────────────
  'page.grosskuechen': contentPage({
    label: 'Seite: Großküchen, Kantinen, Catering',
    page: 'Zielgruppen',
    path: '/grosskuechen',
    seo: {
      title: 'Altspeiseöl für Großküchen, Kantinen & Catering | Öl-Kontor',
      description: 'Großküchen, Kantinen und Caterer: regelmäßige oder einmalige Abholung von gebrauchtem Speiseöl, abgestimmt auf Menge, Betriebsplan und Veranstaltungen.',
    },
    eyebrow: 'Für Großküchen, Kantinen und Catering',
    title: 'Größere Mengen, **planbare Abholung**',
    intro:
      'Wo für viele gekocht wird, fällt kontinuierlich Altöl an. Wir richten mit Ihnen einen Abholrhythmus ein, der zu Küchenplan, Betriebsferien oder Veranstaltungskalender passt.',
    sections: [
      {
        heading: 'Planbare Mengen, fester Rhythmus',
        text: 'In Großküchen sind Menge und Ölwechsel meist besser vorhersehbar als in kleinen Betrieben. Das erleichtert die Planung: Statt Einzelterminen vereinbaren wir einen festen Rhythmus, den wir bei Bedarf anpassen.',
      },
      {
        heading: 'Kantinen: Betriebsplan und Schließzeiten',
        text: 'Betriebs- und Schulkantinen haben Ferien, Brückentage und Schließzeiten. Bringen Sie uns den Kalender mit ein, damit Abholtermine nicht ins Leere laufen und der Behälter nicht überläuft.',
      },
      {
        heading: 'Catering: Abholung nach Veranstaltung',
        text: 'Cateringunternehmen kochen oft projektbezogen. Dann bietet sich eine Abholung nach größeren Veranstaltungen an – einmalig oder in loser Folge. Sprechen Sie uns auf Ihre Planung an.',
      },
      {
        heading: 'Behälterkonzept und Lagerung',
        text: 'Größere Mengen erfordern geeignete Behälter und einen sicheren Standort. Wir klären mit Ihnen vorab, welche Behälter vorhanden sind, was gegebenenfalls zusätzlich nötig ist und wie die Zufahrt zur Abholung aussieht.',
      },
      {
        heading: 'Ansprechpartner und schriftliches Angebot',
        text: 'Meist entscheiden Küchenleitung oder Einkauf. Nennen Sie uns die zuständige Person, dann laufen Terminabsprachen und das schriftliche Angebot direkt dorthin.',
      },
    ],
    noteTitle: 'Alles Wesentliche schriftlich',
    noteText: 'Konditionen, Abholrhythmus und Behälterfragen halten wir in Ihrem individuellen Angebot fest – damit Ihre Einkaufs- und Küchenleitung eine verlässliche Grundlage hat.',
    related: [
      { title: 'Für Restaurants', text: 'Wenn die Küche kleiner ist, aber ebenso gut abgestimmt sein soll.', href: '/restaurants' },
      { title: 'Altspeiseöl-Ankauf', text: 'Was den Wert größerer Mengen beeinflusst.', href: '/altspeiseoel-ankauf' },
      { title: 'Angebot anfordern', text: 'Betrieb und Menge kurz beschreiben.', href: '/angebot-anfordern' },
    ],
  }),

  // ───────────────────────── So funktioniert's ─────────────────────────
  'page.so-funktionierts': contentPage({
    label: "Seite: So funktioniert's",
    page: 'Ablauf',
    path: '/so-funktionierts',
    seo: {
      title: "So funktioniert's: Altspeiseöl verkaufen & abholen lassen | Öl-Kontor",
      description: 'Der Ablauf bei Öl-Kontor: Anfrage, Konditionen, Bereitstellung, Abholung. Mit Hinweisen, was Sie vorbereiten können und was wir vorab klären.',
    },
    eyebrow: "So funktioniert's",
    title: 'Von der Anfrage bis zur Abholung – **Schritt für Schritt**',
    intro:
      'Der Ablauf ist bewusst einfach: Sie melden sich, wir sprechen die Details ab, Sie stellen das Öl bereit, und wir holen es zum vereinbarten Termin ab. Hier sehen Sie, was dazwischen passiert.',
    sections: [
      {
        heading: 'Vor der Anfrage: Was Sie vorbereiten können',
        text: 'Mit wenigen Angaben geht es schneller:\n\n- Welche Öle oder Fette fallen an?\n- Wie viel ungefähr pro Monat?\n- Gibt es schon einen Sammelbehälter?\n- Wo steht er, und wie erreicht man ihn?\n- Welche Zeitfenster passen für eine Abholung?\n\nSchätzungen reichen – Genaues klären wir gemeinsam.',
      },
      {
        heading: 'Im Gespräch: Was wir klären',
        text: '- Passen Ölart und Zustand zu dem, was wir abholen?\n- Welche Menge und welcher Rhythmus sind realistisch?\n- Welche Behälter eignen sich für Ihren Platz?\n- Welche Konditionen gelten für Ihren Fall?\n\nDas Ergebnis halten wir in einem schriftlichen Angebot fest.',
      },
      {
        heading: 'Bereitstellung: So stellen Sie das Öl bereit',
        text: 'Sammeln Sie das gebrauchte Öl in einem sauberen, dicht verschließbaren und standsicheren Behälter. Lassen Sie das Öl vorher vollständig abkühlen und mischen Sie keine fremden Stoffe bei. Details dazu bekommen Sie bei der Terminabsprache.',
      },
      {
        heading: 'Am Abholtag',
        text: 'Zum vereinbarten Termin holen wir das Öl ab. Damit es reibungslos läuft, sollte der Behälter zugänglich stehen und klar zugeordnet sein. Falls sich etwas ändert, geben Sie uns bitte rechtzeitig telefonisch Bescheid.',
      },
      {
        heading: 'Danach: einmalig oder regelmäßig',
        text: 'Bei einer einmaligen Abholung ist der Vorgang damit abgeschlossen. Fällt laufend Altöl an, vereinbaren wir gern eine regelmäßige Zusammenarbeit mit festem Rhythmus.',
      },
    ],
    noteTitle: 'Verbindlich erst nach Ihrer Zustimmung',
    noteText: 'Die Anfrage ist unverbindlich. Konkrete Termine und Konditionen werden erst nach Ihrer Zustimmung zum Angebot festgelegt.',
    related: [
      { title: 'Häufige Fragen', text: 'Antworten zu Mengen, Behältern und Terminen.', href: '/faq' },
      { title: 'Leistungen', text: 'Welche Leistung passt zu Ihrem Betrieb?', href: '/leistungen' },
      { title: 'Kontakt', text: 'Lieber persönlich sprechen?', href: '/kontakt' },
    ],
  }),

  // ───────────────────────── Einsatzgebiet ─────────────────────────
  'page.einsatzgebiet': contentPage({
    label: 'Seite: Einsatzgebiet',
    page: 'Einsatzgebiet',
    path: '/einsatzgebiet',
    seo: {
      title: 'Einsatzgebiet: Altspeiseöl-Abholung in Baden-Württemberg | Öl-Kontor',
      description: 'Wo Öl-Kontor gebrauchtes Speiseöl abholt: Zielmarkt Baden-Württemberg. Hier finden Sie die bestätigten Einsatzgebiete und Ansprechmöglichkeiten.',
    },
    eyebrow: 'Einsatzgebiet',
    title: 'Tätig in **Baden-Württemberg**',
    intro:
      'Unser Zielmarkt ist Baden-Württemberg. Auf dieser Seite sehen Sie die Gebiete, die wir derzeit bestätigt abdecken. Ob Ihr Standort dazugehört, klären wir gern kurz im Gespräch.',
    sections: [
      {
        heading: 'Wie wir Einsatzgebiete handhaben',
        text: 'Wir führen hier nur Gebiete auf, die wir tatsächlich bedienen. Die Liste kann sich erweitern; wir pflegen sie laufend und veröffentlichen keine Orte, in denen wir nicht tätig sind.',
      },
      {
        heading: 'Ihr Standort ist nicht aufgeführt?',
        text: 'Fragen Sie trotzdem an. Je nach Lage und Menge können wir im Einzelfall prüfen, ob eine Abholung organisatorisch möglich ist. Schildern Sie uns dazu Ihren Standort im Anfrageformular oder rufen Sie uns an.',
      },
    ],
    noteTitle: 'Region zuerst, Details im Gespräch',
    noteText: 'Entscheidend für die Abholung sind Standort, Menge und Rhythmus. Diese Punkte klären wir mit Ihnen, bevor ein Termin festgelegt wird.',
    related: [
      { title: 'Angebot anfordern', text: 'Standort und Menge angeben.', href: '/angebot-anfordern' },
      { title: 'Kontakt', text: 'Telefonisch oder per Formular.', href: '/kontakt' },
      { title: 'Häufige Fragen', text: 'In welchen Regionen sind Sie tätig?', href: '/faq' },
    ],
    extra: {
      areasTitle: text('Gebietsliste – Überschrift', 'Bestätigte **Einsatzgebiete**'),
      areasEmpty: area('Hinweis, wenn nur die Region bestätigt ist', 'Aktuell ist Baden-Württemberg als Region bestätigt. Einzelne Städte und Landkreise ergänzen wir, sobald sie bestätigt sind.', { rows: 3 }),
    },
  }),

  // ───────────────────────── Nachhaltigkeit ─────────────────────────
  'page.nachhaltigkeit': contentPage({
    label: 'Seite: Nachhaltigkeit',
    page: 'Nachhaltigkeit',
    path: '/nachhaltigkeit',
    seo: {
      title: 'Nachhaltigkeit: Altspeiseöl nicht in den Abfluss | Öl-Kontor',
      description: 'Altspeiseöl und Frittierfett gehören nicht in Abfluss oder Restmüll. Warum getrennte Sammlung sinnvoll ist und was Öl-Kontor dazu beiträgt.',
    },
    eyebrow: 'Nachhaltigkeit',
    title: 'Verantwortungsvoll mit **Altspeiseöl** umgehen',
    intro:
      'Gebrauchtes Speiseöl ist ein Reststoff mit Wert. Wer es getrennt sammelt, schützt Leitungen und Abwasseranlagen und ermöglicht, dass es verwertet wird.',
    sections: [
      {
        heading: 'Warum Altspeiseöl nicht in den Abfluss gehört',
        text: 'Öle und Fette kühlen in Leitungen ab, setzen sich an den Wänden fest und können Rohre verstopfen. Auch Abwasseranlagen werden dadurch belastet.\n\nDeshalb gehören Frittieröl und Speisefette weder in Spüle noch in Toilette oder in den Restmüll.',
      },
      {
        heading: 'Gebrauchtes Speiseöl als Wertstoff',
        text: 'Pflanzliche Speiseöle sind nach dem Gebrauch noch kein wertloser Abfall. Sie lassen sich sammeln und einer Verwertung zuführen – vorausgesetzt, sie sind sauber getrennt von anderen Stoffen.',
      },
      {
        heading: 'Getrennt sammeln: der erste Schritt',
        text: 'Der größte Beitrag liegt in Ihrer Küche: Altöl in geeigneten Behältern sammeln, nichts beimischen und regelmäßig abholen lassen. Das ist einfach, planbar und vermeidet Entsorgungsprobleme im Betrieb.',
      },
      {
        heading: 'Was wir bewusst nicht behaupten',
        text: 'Wir machen keine pauschalen Umweltversprechen und nennen keine Einsparzahlen. Wenn Sie Fragen zur Verwertung haben, beantworten wir diese gern im persönlichen Gespräch.',
      },
    ],
    noteTitle: 'Konkrete Verwertungswege',
    noteText: 'Angaben zu Verwertungswegen und etwaigen Nachweisen werden erst veröffentlicht, wenn sie vom Inhaber bestätigt sind.',
    related: [
      { title: 'Altspeiseöl-Ankauf', text: 'Wie der Ankauf abläuft.', href: '/altspeiseoel-ankauf' },
      { title: "So funktioniert's", text: 'Von der Anfrage bis zur Abholung.', href: '/so-funktionierts' },
      { title: 'Pflanzliche Öle und Fette', text: 'Was angenommen wird – und was nicht.', href: '/pflanzliche-fette' },
    ],
  }),

  // ───────────────────────── Über uns ─────────────────────────
  'page.ueber-uns': contentPage({
    label: 'Seite: Über uns',
    page: 'Über uns',
    path: '/ueber-uns',
    seo: {
      title: 'Über uns: Öl-Kontor aus Lauf, Baden-Württemberg',
      description: 'Öl-Kontor aus Lauf in Baden-Württemberg kauft gebrauchtes Speiseöl und pflanzliche Fette von Gastronomie und Gewerbe an und holt sie nach Terminvereinbarung ab.',
    },
    eyebrow: 'Über uns',
    title: 'Öl-Kontor: **Ankauf und Abholung** aus Baden-Württemberg',
    intro:
      'Öl-Kontor ist ein regional ausgerichtetes Unternehmen mit Firmensitz in Lauf. Wir kaufen gebrauchte pflanzliche Speiseöle und Fette von Betrieben an und holen sie nach Absprache ab.',
    sections: [
      {
        heading: 'Öl-Kontor in Kürze',
        text: 'Wir kümmern uns um genau eine Sache: gebrauchte Speiseöle und pflanzliche Fette aus Gastronomie und Gewerbe. Ankauf, Terminabsprache und Abholung bündeln wir bei einem Ansprechpartner.\n\nDer Name verbindet das, worum es geht – Öl – mit dem „Kontor“, dem traditionellen Ort des Handels.',
      },
      {
        heading: 'Wofür wir stehen',
        text: '- **Verlässlichkeit:** Termine und Absprachen gelten.\n- **Transparenz:** Konditionen stehen schriftlich im Angebot.\n- **Direkter Draht:** Sie sprechen mit uns, nicht mit einer Hotline.\n- **Klare Grenzen:** Nur pflanzliche Speiseöle und -fette, kein Motoröl, kein Mineralöl.',
      },
      {
        heading: 'Regional statt Großkonzern',
        text: 'Wir sind kein Industrieunternehmen und keine Raffinerie. Wir arbeiten regional, in Baden-Württemberg, und stimmen jede Abholung auf den einzelnen Betrieb ab – vom Imbiss bis zur Großküche.',
      },
      {
        heading: 'Zusammenarbeit beginnt mit einer Anfrage',
        text: 'Wenn Sie wissen möchten, ob und wie eine Zusammenarbeit möglich ist, fordern Sie unverbindlich ein Angebot an oder rufen Sie uns an. Alle Pflichtangaben zum Unternehmen finden Sie im Impressum.',
      },
    ],
    noteTitle: 'Transparenz bei Unternehmensangaben',
    noteText: 'Angaben zu Inhaber, Rechtsform und Registerdaten finden Sie im Impressum. Wir veröffentlichen nur geprüfte Informationen.',
    related: [
      { title: 'Impressum', text: 'Pflichtangaben zum Unternehmen.', href: '/impressum' },
      { title: 'Leistungen', text: 'Was wir für Betriebe tun.', href: '/leistungen' },
      { title: 'Kontakt', text: 'So erreichen Sie uns.', href: '/kontakt' },
    ],
  }),

  // ───────────────────────── FAQ ─────────────────────────
  'page.faq': {
    label: 'Seite: Häufige Fragen',
    page: 'FAQ',
    path: '/faq',
    fields: pageFields(
      {
        eyebrow: text('Marke', 'Häufige Fragen'),
        title: text('Überschrift (H1)', 'Häufig gestellte **Fragen**'),
        intro: area('Einleitung', 'Antworten auf die wichtigsten Fragen rund um Ankauf und Abholung von Altspeiseöl.', { rows: 3 }),
        ctaTitle: text('Hinweis unter der Liste – Titel', 'Ihre Frage ist nicht dabei?'),
        ctaText: area('Hinweis unter der Liste – Text', 'Schreiben Sie uns oder rufen Sie an – wir beantworten Ihre Frage gern persönlich.', { rows: 2 }),
      },
      { title: 'Häufige Fragen zum Altspeiseöl-Ankauf | Öl-Kontor', description: 'Antworten auf häufige Fragen: Welche Speiseöle werden angekauft, wie läuft die Abholung ab und wie erhalte ich ein Angebot?' },
    ),
  },

  // ───────────────────────── Kontakt ─────────────────────────
  'page.kontakt': {
    label: 'Seite: Kontakt',
    page: 'Kontakt',
    path: '/kontakt',
    fields: pageFields(
      {
        eyebrow: text('Marke', 'Kontakt'),
        title: text('Überschrift (H1)', 'Sprechen Sie **mit uns**'),
        intro: area('Einleitung', 'Rufen Sie an oder schreiben Sie uns. Für eine konkrete Abholanfrage nutzen Sie am besten das Angebotsformular.', { rows: 3 }),
        formTitle: text('Kontaktformular – Titel', 'Nachricht senden'),
        formIntro: area('Kontaktformular – Einleitung', 'Für allgemeine Fragen. Möchten Sie Altspeiseöl anbieten, nutzen Sie bitte direkt die Angebotsanfrage.', { rows: 2 }),
        addressTitle: text('Adressblock – Titel', 'Firmensitz'),
        addressNote: area('Adressblock – Hinweis', 'Unter dieser Adresse hat Öl-Kontor seinen Firmensitz. Für Anliegen erreichen Sie uns am besten telefonisch oder über das Formular.', { rows: 3 }),
        offerTitle: text('Angebots-CTA – Titel', 'Altspeiseöl anbieten?'),
        offerText: area('Angebots-CTA – Text', 'Mit dem Angebotsformular nennen Sie uns Betrieb, Ölart und Menge – dann melden wir uns mit einem individuellen Angebot.', { rows: 3 }),
      },
      { title: 'Kontakt zu Öl-Kontor in Lauf | Telefon & Formular', description: 'Kontakt zu Öl-Kontor: Telefon, Kontaktformular und Adresse des Firmensitzes in Lauf. Für Altspeiseöl-Ankauf und Abholung in Baden-Württemberg.' },
    ),
  },

  // ───────────────────────── Lokale Landingpages (Standardbausteine) ─────────────────────────
  'page.einsatzgebiet-lokal': {
    label: 'Lokale Einsatzgebiet-Seiten: Standardbausteine',
    page: 'Einsatzgebiet',
    description: 'Gemeinsame Bausteine unter den ortsspezifischen Texten. Der Platzhalter {{ort}} wird durch den Gebietsnamen ersetzt. Die Ortstexte selbst pflegen Sie unter „Einsatzgebiete“.',
    fields: {
      eyebrow: text('Marke', 'Einsatzgebiet'),
      stepsHeadline: text('Ablauf – Überschrift', 'Abholung in {{ort}} **anfragen**'),
      stepsIntro: area('Ablauf – Einleitung', 'Drei Schritte genügen, um herauszufinden, ob und wie eine Abholung bei Ihnen in {{ort}} möglich ist.', { rows: 2 }),
      steps: items(
        'Ablauf',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' } },
        [
          { title: 'Anfrage senden', text: 'Betrieb, Ölart und ungefähre Menge angeben – per Formular oder Telefon.' },
          { title: 'Standort und Konditionen klären', text: 'Wir besprechen mit Ihnen, ob Ihr Standort passt, und stimmen Konditionen ab.' },
          { title: 'Termin vereinbaren', text: 'Nach Ihrer Zustimmung legen wir den Abholtermin gemeinsam fest.' },
        ],
        { itemLabel: 'Schritt' },
      ),
      relatedTitle: text('Weiterführende Links – Überschrift', 'Mehr erfahren'),
      ctaHeadline: text('Abschluss-CTA – Überschrift', 'Altspeiseöl in {{ort}} **anbieten**'),
      ctaText: area('Abschluss-CTA – Text', 'Schildern Sie uns Ihren Betrieb in {{ort}} – wir melden uns mit einem individuellen Angebot.', { rows: 2 }),
    },
  },
} as const;
