/** Standard-Stammdaten (Leistungen, Zielgruppen, Ölarten, FAQ). Werden beim ersten Setup angelegt und sind danach im Admin pflegbar. */

export const SERVICES = [
  {
    slug: 'altspeiseoel-ankauf',
    title: 'Altspeiseöl-Ankauf',
    summary: 'Wir kaufen gebrauchtes Speiseöl aus Gastronomie und Gewerbe an. Die Konditionen besprechen wir individuell mit Ihnen.',
    href: '/altspeiseoel-ankauf',
  },
  {
    slug: 'frittieroel-abholung',
    title: 'Frittieröl-Abholung',
    summary: 'Verbrauchtes Frittieröl aus Fritteusen holen wir zum vereinbarten Termin direkt bei Ihnen im Betrieb ab.',
    href: '/frittieroel-abholung',
  },
  {
    slug: 'pflanzliche-fette',
    title: 'Abholung pflanzlicher Öle und Fette',
    summary: 'Neben Frittieröl nehmen wir weitere pflanzliche Speiseöle und Speisefette an – nach vorheriger Abstimmung.',
    href: '/pflanzliche-fette',
  },
  {
    slug: 'regelmaessige-abholung',
    title: 'Regelmäßige Abholung nach Vereinbarung',
    summary: 'Fällt bei Ihnen laufend Altöl an, legen wir einen festen Rhythmus fest – abgestimmt auf Menge und Betriebsablauf.',
    href: '/so-funktionierts',
  },
];

export const TARGET_GROUPS = [
  { slug: 'restaurants', title: 'Restaurants', summary: 'Frittier- und Bratöl aus der à-la-carte-Küche.', href: '/restaurants' },
  { slug: 'hotels', title: 'Hotels', summary: 'Küche, Bankett und Frühstücksbetrieb aus einer Abholung.', href: '/hotels' },
  { slug: 'imbisse', title: 'Imbisse', summary: 'Kleine und mittlere Mengen, abgestimmt auf Ihre Öffnungszeiten.', href: '/imbisse' },
  { slug: 'fast-food', title: 'Fast-Food-Betriebe', summary: 'Hoher Frittierbedarf, verlässlich terminierte Abholung.', href: '/imbisse' },
  { slug: 'doenerlaeden', title: 'Dönerläden', summary: 'Fritteusenöl und Fettreste aus dem Tagesgeschäft.', href: '/imbisse' },
  { slug: 'grosskuechen', title: 'Großküchen', summary: 'Größere Mengen mit festem Abholrhythmus.', href: '/grosskuechen' },
  { slug: 'kantinen', title: 'Kantinen', summary: 'Regelmäßige Abholung für Betriebs- und Schulküchen.', href: '/grosskuechen' },
  { slug: 'catering', title: 'Catering-Unternehmen', summary: 'Abholung nach Veranstaltungsplan, auch einmalig.', href: '/gastronomie' },
  { slug: 'lebensmittelbetriebe', title: 'Lebensmittelbetriebe', summary: 'Produktionsbetriebe mit pflanzlichen Ölen und Fetten.', href: '/gastronomie' },
];

export const OIL_TYPES = [
  { label: 'Gebrauchtes Speiseöl', description: 'Allgemeines Altspeiseöl aus Küche und Fritteuse.', acceptedHint: true },
  { label: 'Frittieröl', description: 'Verbrauchtes Öl aus Fritteusen.', acceptedHint: true },
  { label: 'Pflanzliche Speisefette', description: 'Frittierfette und feste pflanzliche Fette.', acceptedHint: true },
  { label: 'Gebrauchtes Sonnenblumenöl', description: '', acceptedHint: true },
  { label: 'Gebrauchtes Rapsöl', description: '', acceptedHint: true },
  { label: 'Weitere geeignete pflanzliche Speiseöle', description: 'Im Einzelfall nach Rücksprache.', acceptedHint: true },
  { label: 'Motoröl, Schmieröl, Mineralöle', description: 'Werden nicht angenommen.', acceptedHint: false, showInForm: false },
];

export const FAQS = [
  {
    question: 'Kann ich mein gebrauchtes Speiseöl verkaufen?',
    answer:
      'Ja. Wenn Sie einen Gastronomie- oder Gewerbebetrieb führen und nach dem Gebrauch pflanzliches Speiseöl oder Speisefett übrig haben, können Sie es uns zum Ankauf anbieten. Senden Sie uns dazu eine unverbindliche Anfrage. Ob und zu welchen Konditionen wir ankaufen, besprechen wir anschließend individuell mit Ihnen.',
  },
  {
    question: 'Welche Speiseöle werden angekauft?',
    answer:
      'Wir interessieren uns für gebrauchte pflanzliche Speiseöle und Speisefette, zum Beispiel Frittieröl sowie gebrauchtes Sonnenblumen- und Rapsöl. Welche Sorten im Einzelfall passen, klären wir vorab mit Ihnen.\n\nNicht angenommen werden Motoröl, Schmieröl und andere Mineralöle.',
  },
  {
    question: 'Kaufen Sie auch gebrauchtes Frittieröl an?',
    answer:
      'Ja, Frittieröl aus Fritteusen gehört zu den Ölen, die wir ankaufen und abholen. Teilen Sie uns in der Anfrage kurz mit, welche Menge bei Ihnen anfällt und welches Öl Sie verwenden.',
  },
  {
    question: 'Wie viel ist mein Altspeiseöl wert?',
    answer:
      'Das hängt von mehreren Faktoren ab, zum Beispiel von Menge, Ölart, Zustand und Abholrhythmus. Deshalb nennen wir keine Pauschalpreise, sondern erstellen Ihnen ein individuelles Angebot.',
  },
  {
    question: 'Wie wird der Ankaufspreis festgelegt?',
    answer:
      'Der Ankaufspreis wird individuell vereinbart – auf Grundlage Ihrer Angaben zu Menge, Ölart und Abholung. Die vereinbarten Konditionen halten wir schriftlich in Ihrem Angebot fest.',
  },
  {
    question: 'Gibt es eine Mindestabholmenge?',
    answer:
      'Mindestmengen legen wir individuell fest und richten sie nach Ort und Abholrhythmus. Nennen Sie uns einfach die Menge, die bei Ihnen anfällt – auch eine ungefähre Angabe hilft uns weiter.',
  },
  {
    question: 'Werden Sammelbehälter bereitgestellt?',
    answer:
      'Ob wir Sammelbehälter zur Verfügung stellen, hängt von Menge und Vereinbarung ab. Im Anfrageformular können Sie angeben, ob Sie bereits einen Behälter haben. Alles Weitere besprechen wir im Gespräch.',
  },
  {
    question: 'Kann ich meine vorhandenen Behälter verwenden?',
    answer:
      'Geeignete vorhandene Behälter können Sie in der Regel weiter nutzen. Wichtig sind dicht verschließbare, saubere und standsichere Behälter, die sich sicher handhaben lassen. Ob Ihr Behälter für die Abholung passt, klären wir vorab mit Ihnen.',
  },
  {
    question: 'Ist eine regelmäßige Abholung möglich?',
    answer:
      'Ja. Wenn bei Ihnen laufend Altspeiseöl anfällt, vereinbaren wir gern einen festen Abholrhythmus, der zu Ihrem Betriebsablauf passt.',
  },
  {
    question: 'Ist eine einmalige Abholung möglich?',
    answer:
      'Ja, auch eine einmalige Abholung ist möglich, zum Beispiel bei einer größeren Menge oder nach einer Betriebsumstellung. Wählen Sie im Anfrageformular einfach „Einmalige Abholung“.',
  },
  {
    question: 'In welchen Regionen sind Sie tätig?',
    answer:
      'Unser Zielmarkt ist Baden-Württemberg. Auf der Seite „Einsatzgebiet“ finden Sie die Gebiete, die wir derzeit abdecken. Wenn Sie unsicher sind, ob Ihr Standort dazugehört, fragen Sie uns einfach.',
  },
  {
    question: 'Wie kann ich ein Angebot anfordern?',
    answer:
      'Am einfachsten über das Formular „Angebot anfordern“ auf dieser Website. Alternativ erreichen Sie uns telefonisch unter +49 160 8140656. Die Anfrage ist unverbindlich.',
  },
  {
    question: 'Wie funktioniert die Abholung?',
    answer:
      'Sie senden uns eine Anfrage, wir melden uns bei Ihnen und besprechen Menge, Konditionen und Termin. Sie stellen das Öl in einem geeigneten Sammelbehälter bereit, und wir holen es zum vereinbarten Termin bei Ihnen ab.',
  },
  {
    question: 'Welche Betriebe können eine Anfrage stellen?',
    answer:
      'Unser Angebot richtet sich an gewerbliche Betriebe, in denen pflanzliche Speiseöle oder -fette anfallen: Restaurants, Hotels, Imbisse, Dönerläden, Fast-Food-Betriebe, Pizzerien, Großküchen, Kantinen, Catering-Unternehmen und Lebensmittelbetriebe.',
  },
];
