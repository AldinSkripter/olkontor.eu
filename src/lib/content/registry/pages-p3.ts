import { area, items, text } from '../types';

/**
 * Zusatzfelder für die gestalteten Informationsseiten (Design-Runde P3).
 * Die Haupttexte bleiben in pages.ts; hier stehen nur Beschriftungen und ergänzende Kurztexte,
 * die ausschließlich bereits vorhandene Aussagen der Seiten aufgreifen (keine neuen Zusagen).
 */
export const p3Groups = {
  'p3.so-funktionierts': {
    label: "Gestaltung: So funktioniert's (Schritt-Details)",
    page: 'Ablauf',
    path: '/so-funktionierts',
    description: 'Die vier Schritte (Titel/Text) stammen aus „Startseite – Ablauf“. Hier ergänzen Sie je Schritt, was Sie tun und was wir tun.',
    fields: {
      stepsEyebrow: text('Zeitleiste – Marke', 'Der Ablauf'),
      stepsHeadline: text('Zeitleiste – Überschrift', 'Vier Schritte, **klar verteilt**'),
      youLabel: text('Spaltenüberschrift „Sie“', 'Das tun Sie'),
      weLabel: text('Spaltenüberschrift „Wir“', 'Das tun wir'),
      details: items(
        'Schritt-Details (in der Reihenfolge der vier Schritte)',
        { you: { label: 'Das tun Sie', type: 'textarea' }, we: { label: 'Das tun wir', type: 'textarea' } },
        [
          {
            you: 'Betrieb, Ölart und ungefähre Monatsmenge angeben. Schätzungen reichen.',
            we: 'Wir sichten Ihre Angaben und melden uns bei Ihnen, um die Einzelheiten zu besprechen.',
          },
          {
            you: 'Zeitfenster und Standort des Behälters nennen, Fragen stellen.',
            we: 'Wir klären Ölart und Zustand, Menge und Rhythmus, passende Behälter und die Konditionen – und halten sie schriftlich im Angebot fest.',
          },
          {
            you: 'Das abgekühlte Öl in einem sauberen, dicht verschließbaren, standsicheren Behälter sammeln, ohne Fremdstoffe.',
            we: 'Wir geben Ihnen bei der Terminabsprache die Details zur Bereitstellung.',
          },
          {
            you: 'Den Behälter zugänglich bereitstellen; Änderungen rechtzeitig telefonisch melden.',
            we: 'Wir holen das Öl zum vereinbarten Termin ab. Bei Bedarf vereinbaren wir eine regelmäßige Zusammenarbeit.',
          },
        ],
        { itemLabel: 'Schritt' },
      ),
      prepEyebrow: text('Hinweiskarten – Marke', 'Gut vorbereitet'),
      prepHeadline: text('Hinweiskarten – Überschrift', 'Was Sie wissen und **vorbereiten** können'),
    },
  },

  'p3.einsatzgebiet': {
    label: 'Gestaltung: Einsatzgebiet',
    page: 'Einsatzgebiet',
    path: '/einsatzgebiet',
    fields: {
      listEyebrow: text('Gebietsliste – Marke', 'Nur bestätigte Gebiete'),
      regionLabel: text('Bezeichnung „Region“', 'Region'),
      cityLabel: text('Bezeichnung „Stadt“', 'Standort'),
      pageLink: text('Link-Text zur Gebietsseite', 'Zur Gebietsseite'),
      emptyTitle: text('Hinweis bei nur einer Region – Titel', 'Ob Ihr Standort dazugehört, klären wir im Gespräch'),
      emptyText: area('Hinweis bei nur einer Region – Text', 'Nennen Sie uns Ihren Standort im Anfrageformular oder rufen Sie uns kurz an. Wir sagen Ihnen, ob eine Abholung bei Ihnen organisatorisch möglich ist.', { rows: 3 }),
      mapNote: text('Bildunterschrift (abstrakte Darstellung)', 'Schematische Darstellung – keine Landkarte.'),
    },
  },

  'p3.nachhaltigkeit': {
    label: 'Gestaltung: Nachhaltigkeit',
    page: 'Nachhaltigkeit',
    path: '/nachhaltigkeit',
    fields: {
      quote: text('Zitatzeile im Kopfbereich', 'Gebrauchtes Speiseöl ist ein Reststoff **mit Wert.**'),
      flowEyebrow: text('Diagramm – Marke', 'Vom Problem zur Lösung'),
      flowHeadline: text('Diagramm – Überschrift', 'Nicht entsorgen – **getrennt sammeln**'),
      flow: items(
        'Diagramm (3 Teile, Reihenfolge: Problem, Wertstoff, getrennte Sammlung)',
        { title: { label: 'Titel', type: 'text' }, text: { label: 'Kurztext', type: 'textarea' } },
        [
          { title: 'Nicht in den Abfluss', text: 'Öle und Fette setzen sich in Leitungen fest und können Rohre verstopfen.' },
          { title: 'Reststoff mit Wert', text: 'Pflanzliche Speiseöle lassen sich sammeln und einer Verwertung zuführen.' },
          { title: 'Getrennt sammeln', text: 'Sauber gesammelt, nichts beigemischt, regelmäßig abgeholt.' },
        ],
        { itemLabel: 'Teil' },
      ),
      chaptersEyebrow: text('Kapitel – Marke', 'Im Detail'),
    },
  },

  'p3.ueber-uns': {
    label: 'Gestaltung: Über uns',
    page: 'Über uns',
    path: '/ueber-uns',
    fields: {
      principlesEyebrow: text('Grundsätze – Marke', 'Unsere Grundsätze'),
      principlesHeadline: text('Grundsätze – Überschrift', 'Wofür wir **stehen**'),
      seatEyebrow: text('Firmensitz – Marke', 'Firmensitz'),
      seatHeadline: text('Firmensitz – Überschrift', 'Aus **Lauf** in Baden-Württemberg'),
      ownerLabel: text('Bezeichnung Inhaber/in', 'Inhaber/in'),
      ctaTitle: text('Kontakt-Hinweis – Titel', 'Sie möchten uns kennenlernen?'),
      ctaText: area('Kontakt-Hinweis – Text', 'Fordern Sie unverbindlich ein Angebot an oder rufen Sie uns an. Alle Pflichtangaben zum Unternehmen finden Sie im Impressum.', { rows: 2 }),
    },
  },

  'p3.faq': {
    label: 'Gestaltung: Häufige Fragen',
    page: 'FAQ',
    path: '/faq',
    fields: {
      searchLabel: text('Suchfeld – Beschriftung', 'Fragen durchsuchen'),
      searchPlaceholder: text('Suchfeld – Platzhalter', 'z. B. Behälter, Menge, Abholung …'),
      allLabel: text('Kategorie „alle“', 'Alle Fragen'),
      generalLabel: text('Kategorie ohne Namen', 'Allgemein'),
      noResultsTitle: text('Keine Treffer – Titel', 'Keine passende Frage gefunden'),
      noResultsText: area('Keine Treffer – Text', 'Versuchen Sie einen anderen Begriff oder fragen Sie uns direkt – wir antworten gern persönlich.', { rows: 2 }),
    },
  },

  'p3.kontakt': {
    label: 'Gestaltung: Kontakt',
    page: 'Kontakt',
    path: '/kontakt',
    fields: {
      phoneLabel: text('Karte Telefon – Beschriftung', 'Telefon'),
      phoneHint: text('Karte Telefon – Hinweis', 'Direkt anrufen – wir sprechen die Details gern persönlich ab.'),
      mailLabel: text('Karte E-Mail – Beschriftung', 'E-Mail'),
      mailHint: text('Karte E-Mail – Hinweis', 'Schreiben Sie uns – oder nutzen Sie das Formular.'),
      areasEyebrow: text('Einsatzgebiet – Marke', 'Einsatzgebiet'),
      areasHeadline: text('Einsatzgebiet – Überschrift', 'Wo wir **tätig sind**'),
    },
  },
} as const;
