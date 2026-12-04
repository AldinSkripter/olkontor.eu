import { area, items, text } from '../types';

/**
 * Zusatzfelder für die Gestaltung der Zielgruppenseiten (Überschriften, Beschriftungen, Diagramm-Labels).
 * Die Haupttexte stammen weiterhin aus den Gruppen `page.gastronomie`, `page.restaurants` usw. (pages.ts).
 */
const L = { label: { label: 'Bezeichnung', type: 'text' as const } };

export const pageGroupsP2 = {
  'p2.gastronomie': {
    label: 'Seite: Für Gastronomie – Gestaltungstexte',
    page: 'Zielgruppen',
    path: '/gastronomie',
    fields: {
      pickerLabel: text('Betriebsart-Wähler – Beschriftung', 'Betriebsart wählen'),
      cardCta: text('Karten – Linktext', 'Zur Seite'),
      commonEyebrow: text('Gemeinsamkeiten – Marke', 'Gemeinsamkeiten'),
      commonTitle: text('Gemeinsamkeiten – Überschrift', 'Was Betriebe **jeder Art** gemeinsam haben'),
      processEyebrow: text('Ablauf – Marke', "So funktioniert's"),
      processTitle: text('Ablauf – Überschrift', 'Der Weg zur Abholung in **vier Schritten**'),
      otherEyebrow: text('Weitere Betriebe – Marke', 'Auch willkommen'),
      otherTypes: items('Weitere Betriebsarten (Chips)', L, [{ label: 'Pizzerien' }, { label: 'Bäckereien mit Fritteuse' }, { label: 'Lebensmittelhersteller' }, { label: 'Cateringunternehmen' }], { itemLabel: 'Betriebsart' }),
    },
  },
  'p2.restaurants': {
    label: 'Seite: Restaurants – Gestaltungstexte',
    page: 'Zielgruppen',
    path: '/restaurants',
    fields: {
      timelineEyebrow: text('Zeitstrahl – Marke', 'Ein Tag in der Küche'),
      timelineTitle: text('Zeitstrahl – Überschrift', 'Wo wir im **Küchenalltag** ansetzen'),
      timelineIntro: area('Zeitstrahl – Einleitung', 'Vier Phasen, die jede Restaurantküche kennt. Die Abholung wird auf die letzten beiden abgestimmt.', { rows: 2 }),
      phases: items(
        'Phasen',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' }, here: { label: 'Markierung (leer = keine)', type: 'text' } },
        [
          { title: 'Vorbereitung', text: 'Fritteuse, Pfannen und Bräter laufen je nach Speisekarte in unterschiedlicher Intensität.', here: '' },
          { title: 'Service', text: 'Reservierungen, Veranstaltungen und Saison bestimmen, wie viel gebrauchtes Öl anfällt.', here: '' },
          { title: 'Ölwechsel', text: 'Der Wechsel passiert meist außerhalb der Stoßzeiten.', here: 'x' },
          { title: 'Abholung', text: 'Der Termin passt zum Wechsel, damit das Altöl nicht tagelang in der Küche steht.', here: 'x' },
        ],
        { itemLabel: 'Phase' },
      ),
      markerLabel: text('Markierung – Beschriftung', 'Hier setzen wir an'),
      cardsEyebrow: text('Details – Marke', 'Im Detail'),
      cardsTitle: text('Details – Überschrift', 'Der Küchenalltag, **Punkt für Punkt**'),
      checklistLabel: text('Checkliste – Beschriftung', 'Checkliste für Ihre Anfrage'),
    },
  },
  'p2.hotels': {
    label: 'Seite: Hotels – Gestaltungstexte',
    page: 'Zielgruppen',
    path: '/hotels',
    fields: {
      flowEyebrow: text('Diagramm – Marke', 'Mehrere Küchen, eine Abholung'),
      kitchens: items('Diagramm – Küchen (max. 3)', L, [{ label: 'Hauptküche' }, { label: 'Bankettküche' }, { label: 'Frühstücksküche' }], { itemLabel: 'Küche' }),
      collectLabel: text('Diagramm – Sammelpunkt', 'Sammelpunkt'),
      pickupLabel: text('Diagramm – Abholung', 'Abholung'),
      flowCaption: text(
        'Diagramm – Bildbeschreibung',
        'Diagramm: Das Öl aus Haupt-, Bankett- und Frühstücksküche wird an einem Sammelpunkt gesammelt und gemeinsam abgeholt.',
      ),
      trioEyebrow: text('Drei Spalten – Marke', 'Abläufe im Haus'),
      trioTitle: text('Drei Spalten – Überschrift', 'Damit der Gästebetrieb **ungestört** bleibt'),
    },
  },
  'p2.imbisse': {
    label: 'Seite: Imbisse – Gestaltungstexte',
    page: 'Zielgruppen',
    path: '/imbisse',
    fields: {
      stickerEyebrow: text('Karten – Marke', 'Für kleine Küchen'),
      stickerTitle: text('Karten – Überschrift', 'Kleine Mengen, **klare Abläufe**'),
      faqEyebrow: text('FAQ – Marke', 'Kurz beantwortet'),
      faqTitle: text('FAQ – Überschrift', 'Fragen, die Imbissbetreiber **oft stellen**'),
      chips: items('Betriebsarten im Kopf (Chips)', L, [{ label: 'Imbiss' }, { label: 'Dönerladen' }, { label: 'Fast-Food' }], { itemLabel: 'Betriebsart' }),
    },
  },
  'p2.grosskuechen': {
    label: 'Seite: Großküchen – Gestaltungstexte',
    page: 'Zielgruppen',
    path: '/grosskuechen',
    fields: {
      gridEyebrow: text('Planungsraster – Marke', 'Planungsraster'),
      gridTitle: text('Planungsraster – Überschrift', 'Vier Dinge, die wir mit Ihnen **festlegen**'),
      gridHead1: text('Spalte 1', 'Thema'),
      gridHead2: text('Spalte 2', 'Ihre Frage'),
      gridHead3: text('Spalte 3', 'Was wir mit Ihnen klären'),
      gridRows: items(
        'Zeilen (Rhythmus, Behälter, Zugang, Ansprechpartner)',
        { label: { label: 'Thema', type: 'text' }, question: { label: 'Ihre Frage', type: 'text' } },
        [
          { label: 'Rhythmus', question: 'Wie oft fällt Öl an, wann wird gewechselt?' },
          { label: 'Behälter', question: 'Welche Behälter sind vorhanden und wo stehen sie?' },
          { label: 'Zugang', question: 'Wie kommt man für die Abholung zum Behälter?' },
          { label: 'Ansprechpartner', question: 'Wer entscheidet und wer ist vor Ort?' },
        ],
        { itemLabel: 'Zeile' },
      ),
      accessText: area('Zeile „Zugang“ – Text', 'Wie die Zufahrt zur Abholung aussieht und wann sie frei ist, klären wir vorab mit Ihnen.', { rows: 3 }),
      peakEyebrow: text('Spitzen – Marke', 'Spitzen und Pausen'),
      peakTitle: text('Spitzen – Überschrift', 'Kantine und Catering: **Kalender statt Pauschale**'),
      canteenLabel: text('Kantine – Beschriftung', 'Kantine'),
      cateringLabel: text('Catering – Beschriftung', 'Catering'),
      calendarCaption: text('Kalender – Legende', 'Schließzeiten schraffiert, Abholung in Gold – schematisch'),
      eventsCaption: text('Veranstaltungen – Legende', 'Veranstaltungen als Balken, Abholung danach in Gold – schematisch'),
    },
  },
} as const;
