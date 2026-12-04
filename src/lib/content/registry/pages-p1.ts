import { items, text } from '../types';

/**
 * Zusätzliche, editierbare Texte für die gestalteten Leistungsseiten (Design-Runde P1).
 * Die Haupttexte der Seiten bleiben in pages.ts (Gruppen page.leistungen, page.altspeiseoel-ankauf …).
 * Hier stehen nur Beschriftungen und Hilfslisten für die neuen Layouts – ohne erfundene Zahlen oder Zusagen.
 */
export const p1Groups = {
  'page.p1-leistungen': {
    label: 'Seite: Leistungen – Beschriftungen (Layout)',
    page: 'Leistungen',
    fields: {
      indexLabel: text('Leistungs-Index – Überschrift', 'Leistungs-Index'),
      matrixTitle: text('Entscheidungshilfe – Spaltenkopf „Situation“', 'Ihre Situation'),
      matrixService: text('Entscheidungshilfe – Spaltenkopf „Leistung“', 'Passende Leistung'),
      principlesTitle: text('Grundsätze – Überschrift', 'So arbeiten wir **mit Ihnen**'),
    },
  },
  'page.p1-ankauf': {
    label: 'Seite: Altspeiseöl-Ankauf – Beschriftungen (Layout)',
    page: 'Leistungen',
    fields: {
      heroPoints: items(
        'Hero – Kernpunkte',
        { text: { label: 'Text', type: 'text' } },
        [{ text: 'Unverbindlich anfragen' }, { text: 'Konditionen individuell vereinbart' }, { text: 'Angebot schriftlich' }],
        { itemLabel: 'Punkt' },
      ),
      factorsCaption: text('Wert-Faktoren – Hinweis', 'Je Betrieb unterschiedlich gewichtet – deshalb gibt es kein Standardangebot.'),
      offerStepLabels: items(
        'Angebots-Zeitleiste – Beschriftungen (je Satz des Abschnitts „So kommt ein Angebot zustande“)',
        { label: { label: 'Beschriftung', type: 'text' } },
        [{ label: 'Anfrage' }, { label: 'Angebot' }, { label: 'Zustimmung' }],
        { itemLabel: 'Schritt' },
      ),
    },
  },
  'page.p1-frittieroel': {
    label: 'Seite: Frittieröl-Abholung – Beschriftungen (Layout)',
    page: 'Leistungen',
    fields: {
      timelineTitle: text('Zeitleiste – Überschrift', 'Vom Ölwechsel **zur Abholung**'),
      timeline: items(
        'Zeitleiste – Schritte',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' } },
        [
          { title: 'Ölwechsel', text: 'Sie wechseln das Öl in der Fritteuse, wie es Ihr Betrieb ohnehin plant.' },
          { title: 'Abkühlen und sammeln', text: 'Das Öl kühlt vollständig ab und wird in einen geeigneten Behälter umgefüllt.' },
          { title: 'Termin abstimmen', text: 'Wir stimmen die Abholung auf Ihren Ölwechsel und Ihre Öffnungszeiten ab.' },
          { title: 'Abholung', text: 'Das Altöl wird zum vereinbarten Termin bei Ihnen im Betrieb abgeholt.' },
        ],
        { itemLabel: 'Schritt' },
      ),
      prepareTitle: text('Vorbereiten – Überschrift', 'Das können Sie vorbereiten'),
      clarifyTitle: text('Klären wir – Überschrift', 'Das klären wir gemeinsam'),
      clarifyLead: text('Klären wir – Einleitung', 'Vor der ersten Abholung besprechen wir mit Ihnen:'),
      clarify: items(
        'Klären wir – Punkte',
        { text: { label: 'Text', type: 'text' } },
        [
          { text: 'Welche Menge bei einem Ölwechsel anfällt' },
          { text: 'Welcher Behälter zu Ihrem Platzangebot passt' },
          { text: 'Zugang und Lagerplatz für die Abholung' },
          { text: 'Passende Zeitfenster und Ansprechpartner im Betrieb' },
        ],
        { itemLabel: 'Punkt' },
      ),
      optionLabels: items(
        'Rhythmus – Beschriftungen (je Satz des Abschnitts „Regelmäßig oder einmalig“)',
        { label: { label: 'Beschriftung', type: 'text' } },
        [{ label: 'Regelmäßig' }, { label: 'Einmalig' }],
        { itemLabel: 'Beschriftung' },
      ),
    },
  },
  'page.p1-fette': {
    label: 'Seite: Pflanzliche Öle und Fette – Beschriftungen (Layout)',
    page: 'Leistungen',
    fields: {
      colAccepted: text('Spalte 1 – Titel', 'Wird angenommen'),
      colAsk: text('Spalte 2 – Titel', 'Nur nach Rücksprache'),
      colNo: text('Spalte 3 – Titel', 'Nicht angenommen'),
      askItems: items(
        'Spalte 2 – Einträge',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'text' } },
        [
          { title: 'Tierische Fette', text: 'z. B. Schmalz oder Bratenfett – bitte vorab anfragen' },
          { title: 'Gemischte pflanzliche Öle', text: 'kein Ausschlusskriterium, wir berücksichtigen es bei der Abstimmung' },
          { title: 'Feste Speisefette', text: 'am besten in Behältern mit weiter Öffnung' },
        ],
        { itemLabel: 'Eintrag' },
      ),
      noItems: items(
        'Spalte 3 – Einträge',
        { title: { label: 'Titel', type: 'text' } },
        [{ title: 'Motoröl' }, { title: 'Schmieröl' }, { title: 'Hydrauliköl' }, { title: 'Andere Mineralöle' }],
        { itemLabel: 'Eintrag' },
      ),
      noHint: text('Spalte 3 – Hinweis', 'Nicht mit Speiseölen vermischen – schon kleine Beimengungen machen eine Charge unbrauchbar.'),
      readingLabel: text('Lesespalte – Randnotiz-Beschriftung', 'Randnotiz'),
    },
  },
} as const;
