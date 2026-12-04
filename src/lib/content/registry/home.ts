import { area, image, items, pageFields, text } from '../types';

export const homeGroups = {
  'home.hero': {
    label: 'Startseite – Hero',
    page: 'Startseite',
    path: '/',
    fields: pageFields(
      {
        headline: text('Hauptüberschrift', 'Ihr Altspeiseöl ist **mehr wert.**', { help: 'Text zwischen ** ** wird golden hervorgehoben.' }),
        subline: area(
          'Unterzeile',
          'Ihr zuverlässiger Partner für den Ankauf und die Abholung gebrauchter Speiseöle und pflanzlicher Fette.',
          { rows: 3 },
        ),
        body: area(
          'Zusatztext',
          'Ob Restaurant, Imbiss, Hotel oder Großküche – mit Öl-Kontor können Sie Ihr gebrauchtes Speiseöl unkompliziert zum Ankauf anbieten und eine individuelle Abholung vereinbaren.',
          { rows: 4 },
        ),
        ctaPrimary: text('Primärer Button', '', { help: 'Leer = automatisch („Unverbindliches Angebot anfordern“ bzw. „Kostenloses Angebot anfordern“, je nach Einstellung).' }),
        ctaSecondary: text('Sekundärer Button', 'Jetzt anrufen'),
        photo: image('Foto (optional, rechts im Hero)', '', { help: 'Eigenes Foto des Betriebs. Leer = Illustration. Es werden keine Stock-Fotos als „echte“ Fotos ausgegeben.' }),
        photoAlt: text('Alternativtext zum Foto', ''),
      },
      {
        title: 'Altspeiseöl Ankauf & Abholung in Baden-Württemberg | Öl-Kontor',
        description:
          'Öl-Kontor kauft gebrauchtes Speiseöl und Frittieröl von Gastronomie und Gewerbe an und holt es nach Terminvereinbarung ab. Jetzt unverbindlich Angebot anfordern.',
      },
    ),
  },
  'home.benefits': {
    label: 'Startseite – Vorteile',
    page: 'Startseite',
    fields: {
      eyebrow: text('Marke', 'Ihre Vorteile'),
      headline: text('Überschrift', 'Was Sie von der Zusammenarbeit **erwarten** können'),
      items: items(
        'Vorteile',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' } },
        [
          { title: 'Individuelle Ankaufskonditionen', text: 'Menge, Ölart und Abholrhythmus bestimmen die Konditionen. Wir besprechen sie persönlich mit Ihnen.' },
          { title: 'Unkomplizierte Abholung', text: 'Sie stellen das gebrauchte Öl bereit, wir holen es zum vereinbarten Termin ab.' },
          { title: 'Persönlicher Ansprechpartner', text: 'Für Rückfragen und Terminabsprachen sprechen Sie direkt mit uns.' },
          { title: 'Flexible Terminvereinbarung', text: 'Einmalig oder regelmäßig: Der Rhythmus richtet sich nach Ihrem Küchenbetrieb.' },
          { title: 'Lösungen für Gastronomie und Gewerbe', text: 'Vom Imbiss bis zur Großküche stimmen wir die Abholung auf Menge und Betriebsabläufe ab.' },
          { title: 'Verantwortungsbewusster Umgang mit Ressourcen', text: 'Gebrauchtes Speiseöl ist ein Wertstoff. Es gehört nicht in den Abfluss, sondern in die geordnete Verwertung.' },
        ],
        { itemLabel: 'Vorteil' },
      ),
      note: text('Hinweis', 'Konkrete Konditionen und Zusagen halten wir in Ihrem individuellen Angebot fest.'),
    },
  },
  'home.services': {
    label: 'Startseite – Leistungen (Kopf)',
    page: 'Startseite',
    description: 'Die einzelnen Leistungen werden unter „Leistungen“ im Admin gepflegt.',
    fields: {
      eyebrow: text('Marke', 'Unsere Leistungen'),
      headline: text('Überschrift', 'Ankauf und Abholung – **aus einer Hand**'),
      intro: area('Einleitung', 'Wir kaufen gebrauchte pflanzliche Speiseöle und Fette von Betrieben an und vereinbaren die Abholung passend zu Ihrem Küchenalltag.', { rows: 3 }),
    },
  },
  'home.audience': {
    label: 'Startseite – Zielgruppen (Kopf)',
    page: 'Startseite',
    description: 'Die Zielgruppen werden unter „Leistungen“ → Zielgruppen gepflegt.',
    fields: {
      eyebrow: text('Marke', 'Für wen wir da sind'),
      headline: text('Überschrift', 'Für Betriebe, in denen **täglich Öl** im Einsatz ist'),
      intro: area('Einleitung', 'Wo frittiert, gebraten und gebacken wird, fällt gebrauchtes Speiseöl an. Wir sprechen mit Betrieben jeder Größe, vom Imbiss bis zur Großküche.', { rows: 3 }),
    },
  },
  'home.process': {
    label: 'Startseite – Ablauf',
    page: 'Startseite',
    fields: {
      eyebrow: text('Marke', "So funktioniert's"),
      headline: text('Überschrift', 'In **vier Schritten** zur Abholung'),
      intro: area('Einleitung', 'Der Ablauf ist bewusst einfach gehalten: Sie melden sich, wir sprechen die Details ab, und die Abholung findet zum vereinbarten Termin statt.', { rows: 3 }),
      steps: items(
        'Schritte',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' } },
        [
          { title: 'Angebot anfragen', text: 'Teilen Sie uns mit, welche Menge an Altspeiseöl in Ihrem Betrieb anfällt.' },
          { title: 'Konditionen vereinbaren', text: 'Wir besprechen mit Ihnen die individuellen Ankaufskonditionen und die passende Abholung.' },
          { title: 'Altspeiseöl bereitstellen', text: 'Stellen Sie Ihr gebrauchtes Speiseöl in einem geeigneten Sammelbehälter bereit.' },
          { title: 'Abholung durchführen', text: 'Die Abholung erfolgt zum vereinbarten Termin.' },
        ],
        { itemLabel: 'Schritt' },
      ),
      followUp: text('Hinweis nach den Schritten', 'Bei Bedarf vereinbaren wir im Anschluss eine regelmäßige Zusammenarbeit.'),
    },
  },
  'home.oils': {
    label: 'Startseite – Was wir abholen',
    page: 'Startseite',
    description: 'Die Liste der Ölarten wird unter „Leistungen“ → Ölarten gepflegt.',
    fields: {
      eyebrow: text('Marke', 'Was wir abholen'),
      headline: text('Überschrift', 'Pflanzliche Speiseöle und Fette **aus der Küche**'),
      intro: area('Einleitung', 'Gebrauchtes Speiseöl aus Fritteuse, Pfanne und Backofen – solange es sich um pflanzliche Speiseöle und -fette handelt. Welche Sorten im Einzelfall passen, klären wir vorab mit Ihnen.', { rows: 3 }),
      notTitle: text('Abgrenzung – Titel', 'Kein Motoröl. Kein Mineralöl.'),
      notText: area('Abgrenzung – Text', 'Wir kaufen ausschließlich gebrauchte Speiseöle und Speisefette pflanzlicher Herkunft. Motoröl, Schmieröl, Hydrauliköl und andere Mineralöle nehmen wir nicht an – auch nicht in kleinen Mengen.', { rows: 3 }),
    },
  },
  'home.sustain': {
    label: 'Startseite – Nachhaltigkeit',
    page: 'Startseite',
    fields: {
      eyebrow: text('Marke', 'Nachhaltigkeit'),
      headline: text('Überschrift', 'Altspeiseöl gehört **nicht in den Abfluss.**'),
      text: area(
        'Text',
        'Gebrauchtes Speiseöl und Frittierfett können Leitungen verstopfen und Abwasseranlagen belasten. Gleichzeitig sind sie pflanzliche Reststoffe, die sich verwerten lassen. Wer sie getrennt sammeln und abholen lässt, geht verantwortungsvoll mit ihnen um.',
        { rows: 6 },
      ),
      link: text('Link-Text', 'Mehr zur Nachhaltigkeit'),
    },
  },
  'home.areas': {
    label: 'Startseite – Einsatzgebiet',
    page: 'Startseite',
    description: 'Die Gebiete werden unter „Einsatzgebiete“ gepflegt; angezeigt werden nur bestätigte.',
    fields: {
      eyebrow: text('Marke', 'Einsatzgebiet'),
      headline: text('Überschrift', 'Tätig in **Baden-Württemberg**'),
      intro: area('Einleitung', 'Unser Zielmarkt ist Baden-Württemberg. Ob Ihr Standort im Abholgebiet liegt, klären wir gern kurz im Gespräch.', { rows: 3 }),
    },
  },
  'home.faq': {
    label: 'Startseite – FAQ (Kopf)',
    page: 'Startseite',
    description: 'Fragen und Antworten werden unter „FAQ“ gepflegt.',
    fields: {
      eyebrow: text('Marke', 'Häufige Fragen'),
      headline: text('Überschrift', 'Gut zu wissen, **bevor Sie anfragen**'),
    },
  },
} as const;
