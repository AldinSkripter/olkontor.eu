import { area, items, pageFields, text } from '../types';

export const formGroups = {
  'page.angebot': {
    label: 'Seite: Angebot anfordern',
    page: 'Angebot anfordern',
    path: '/angebot-anfordern',
    fields: pageFields(
      {
        title: text('Überschrift (H1)', 'Angebot **anfordern**'),
        intro: area(
          'Einleitung',
          'Beschreiben Sie kurz Ihren Betrieb und die anfallende Menge Altspeiseöl. Wir melden uns bei Ihnen, um Konditionen und Abholung zu besprechen. Die Anfrage ist unverbindlich.',
          { rows: 4 },
        ),
        asideTitle: text('Seitenspalte: Titel', 'Was passiert danach?'),
        asideSteps: items(
          'Seitenspalte: Schritte',
          { title: { label: 'Titel', type: 'text' }, text: { label: 'Text', type: 'textarea' } },
          [
            { title: 'Wir prüfen Ihre Angaben', text: 'Ihre Anfrage wird gespeichert und von uns gesichtet.' },
            { title: 'Wir melden uns bei Ihnen', text: 'Wir besprechen Menge, Konditionen und einen passenden Abholtermin mit Ihnen.' },
            { title: 'Sie entscheiden', text: 'Erst nach Ihrer Zustimmung wird die Abholung vereinbart. Die Anfrage verpflichtet Sie zu nichts.' },
          ],
          { itemLabel: 'Schritt' },
        ),
      },
      {
        title: 'Angebot anfordern – Altspeiseöl verkaufen | Öl-Kontor',
        description: 'Fordern Sie unverbindlich ein individuelles Angebot für den Ankauf und die Abholung Ihres gebrauchten Speiseöls an.',
      },
    ),
  },
} as const;
