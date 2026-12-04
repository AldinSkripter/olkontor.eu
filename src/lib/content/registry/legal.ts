import { area, pageFields, text } from '../types';

export const DEFAULT_VSB_TEXT =
  'Wir sind weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.';

/**
 * Rechtsseiten: Der Text wird aus den Unternehmensdaten (Einstellungen) automatisch als ENTWURF erzeugt.
 * Mit „Eigener Text“ kann er vollständig ersetzt werden. Beide Texte müssen vor der Veröffentlichung
 * von einer rechtskundigen Person geprüft werden.
 */
export const legalGroups = {
  'legal.impressum': {
    label: 'Seite: Impressum (Entwurf – rechtlich prüfen lassen)',
    page: 'Rechtliches',
    path: '/impressum',
    description:
      'Der Text wird automatisch aus den Einstellungen (Unternehmen, Rechtliche Angaben) erzeugt. Er ist ein Entwurf und muss vor der Veröffentlichung von einer rechtskundigen Person geprüft werden.',
    fields: pageFields(
      {
        title: text('Überschrift (H1)', 'Impressum'),
        vsbText: area('Verbraucherstreitbeilegung (vom Inhaber zu bestätigen)', DEFAULT_VSB_TEXT, {
          rows: 3,
          help: 'Standardsatz – bitte prüfen, ob er für Ihren Betrieb zutrifft. Leer lassen, um den Abschnitt zu entfernen.',
        }),
        extra: area('Zusätzlicher Abschnitt am Ende (optional)', '', { rows: 6, help: 'Textformat: Absätze durch Leerzeile, ## Zwischenüberschrift, **fett**, Listen mit „- “.' }),
        override: area('Eigener Text (ersetzt den automatisch erzeugten Text vollständig)', '', {
          rows: 16,
          help: 'Nur ausfüllen, wenn Sie den gesamten Impressumstext selbst (z. B. von Ihrem Anwalt) bereitstellen. Leer = automatisch erzeugter Entwurf.',
        }),
        stand: text('Stand (z. B. 01.01.2027)', ''),
      },
      {
        title: 'Impressum | Öl-Kontor',
        description: 'Impressum und Anbieterkennzeichnung von Öl-Kontor, Altspeiseöl-Ankauf und Abholung.',
      },
    ),
  },
  'legal.datenschutz': {
    label: 'Seite: Datenschutzerklärung (Entwurf – rechtlich prüfen lassen)',
    page: 'Rechtliches',
    path: '/datenschutz',
    description:
      'Der Text wird automatisch aus den aktiven Funktionen (Formulare, E-Mail, Karten, Tracking) und den Aufbewahrungsfristen erzeugt. Er ist ein Entwurf und muss vor der Veröffentlichung von einer rechtskundigen Person bzw. dem Datenschutzbeauftragten geprüft werden.',
    fields: pageFields(
      {
        title: text('Überschrift (H1)', 'Daten­schutz­erklärung', { help: 'Weiche Trennstellen (unsichtbar) verhindern Überlauf auf kleinen Bildschirmen.' }),
        logRetention: area('Speicherdauer der Server-Logfiles', '', {
          rows: 3,
          help: 'Vom Betreiber festzulegen, z. B. „Die Logfiles werden nach 14 Tagen automatisch gelöscht.“ Leer = allgemeiner Satz ohne konkrete Frist.',
        }),
        extra: area('Zusätzlicher Abschnitt am Ende (optional)', '', { rows: 6, help: 'Textformat: Absätze durch Leerzeile, ## Zwischenüberschrift, **fett**, Listen mit „- “.' }),
        override: area('Eigener Text (ersetzt den automatisch erzeugten Text vollständig)', '', {
          rows: 16,
          help: 'Nur ausfüllen, wenn Sie die gesamte Datenschutzerklärung selbst bereitstellen. Leer = automatisch erzeugter Entwurf.',
        }),
        stand: text('Stand (z. B. 01.01.2027)', ''),
      },
      {
        title: 'Datenschutzerklärung | Öl-Kontor',
        description: 'Informationen zur Verarbeitung personenbezogener Daten auf der Website von Öl-Kontor nach DSGVO und TDDDG.',
      },
    ),
  },
} as const;
