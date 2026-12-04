/**
 * Mögliche Einsatzgebiete. Nur „Baden-Württemberg“ (Zielmarkt laut Auftrag) ist vorab bestätigt.
 * Alle Städte sind vorbereitet, aber NICHT bestätigt und ohne aktive Landingpage –
 * der Inhaber bestätigt sie im Admin unter „Einsatzgebiete“.
 *
 * Leitplanken für die Ortstexte: allgemeingültige, sachlich sichere Aussagen zur Gastronomie- und
 * Hotelleriestruktur; keine Zahlen, keine Betriebsnamen, keine Aussagen zu Fahrzeiten, Verfügbarkeit oder Terminen.
 */
export type AreaSeed = {
  slug: string;
  name: string;
  kind: 'CITY' | 'REGION';
  confirmed: boolean;
  landingEnabled: boolean;
  headline?: string;
  intro?: string;
  body?: string;
  seoTitle?: string;
  seoDescription?: string;
};

export const AREAS: AreaSeed[] = [
  { slug: 'baden-wuerttemberg', name: 'Baden-Württemberg', kind: 'REGION', confirmed: true, landingEnabled: false },

  {
    slug: 'lauf',
    name: 'Lauf',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altspeiseöl-Ankauf und Abholung in Lauf',
    intro:
      'In Lauf, am Westrand des Schwarzwalds in der Ortenau, hat Öl-Kontor seinen Firmensitz. Gasthäuser, Imbisse und Ausflugslokale der Umgebung können ihr gebrauchtes Speiseöl bei uns anbieten.',
    body:
      '## Gastronomie am Schwarzwaldrand\n\nDie Ortenau ist Wein-, Wander- und Ausflugsregion. Rund um Lauf prägen Gasthäuser, Winzerstuben und kleinere Restaurants das Bild, dazu Imbisse und Bäckereien mit Mittagstisch. Viele dieser Betriebe arbeiten mit einer oder zwei Fritteusen und haben wenig Lagerfläche.\n\n## Was das für die Abholung bedeutet\n\nIn kleinen, familiengeführten Küchen fällt das Öl in überschaubaren Mengen an, dafür regelmäßig. Wir stimmen mit Ihnen ab, welcher Behälter zu Ihrem Platzangebot passt und wann jemand vor Ort ist – gerade in Betrieben mit Ruhetagen und saisonalen Öffnungszeiten ist das wichtig.\n\n## Direkter Draht zum Firmensitz\n\nWeil Öl-Kontor hier sitzt, ist der Weg zu uns kurz: Sie erreichen uns direkt, ohne Callcenter. Ob Ihr Betrieb in unser Abholgebiet fällt, besprechen wir im Gespräch – ein Anruf oder die unverbindliche Anfrage genügt.',
    seoTitle: 'Altspeiseöl Ankauf & Abholung in Lauf | Öl-Kontor',
    seoDescription:
      'Gebrauchtes Speiseöl in Lauf (Ortenau) verkaufen: Öl-Kontor kauft Frittieröl von Gasthäusern, Imbissen und Restaurants an. Jetzt Angebot anfordern.',
  },
  {
    slug: 'achern',
    name: 'Achern',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altspeiseöl-Abholung für Gastronomie in Achern',
    intro:
      'Achern liegt in der Ortenau zwischen Rheinebene und Schwarzwald. Restaurants, Hotels und Imbisse der Stadt und der umliegenden Ortsteile können ihr gebrauchtes Frittieröl bei Öl-Kontor zum Ankauf anbieten.',
    body:
      '## Eine Stadt mit gemischter Gastronomie\n\nIn Achern treffen Alltagsgastronomie und Tourismus aufeinander: Gaststätten im Stadtkern, Restaurants mit regionaler Küche, Hotels und Gasthöfe für Gäste auf dem Weg in den Schwarzwald, daneben Imbisse und Bäckereien. Dazu kommen Betriebe in den Gewerbegebieten mit eigener Küche oder Kantine.\n\n## Abholung zwischen Tagesgeschäft und Wochenende\n\nGerade Gasthöfe haben ausgeprägte Wochenendspitzen, während unter der Woche weniger frittiert wird. Das beeinflusst, wann sich ein Ölwechsel lohnt – und damit auch, wann die Abholung am besten passt. Wir planen sie so, dass Behälter nicht überlaufen und Ihr Betrieb nicht gestört wird.\n\n## So gehen wir vor\n\nSie schildern uns Ihren Betrieb, wir klären Menge, Behälter und Rhythmus und machen Ihnen ein schriftliches Angebot. Ob Ihr Standort in Achern oder einem der Ortsteile in unser Abholgebiet fällt, sagen wir Ihnen nach Ihrer Anfrage.',
    seoTitle: 'Altspeiseöl Ankauf & Abholung in Achern | Öl-Kontor',
    seoDescription:
      'Altspeiseöl und Frittieröl in Achern verkaufen: Öl-Kontor holt gebrauchtes Speiseöl bei Restaurants, Hotels und Imbissen ab. Unverbindlich Angebot anfordern.',
  },
  {
    slug: 'buehl',
    name: 'Bühl',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altspeiseöl-Ankauf und Abholung in Bühl',
    intro:
      'Bühl verbindet Rheinebene und Schwarzwaldrand und ist für Obst- und Weinbau bekannt. Gastronomen und Gewerbebetriebe vor Ort können ihr gebrauchtes Speiseöl bei Öl-Kontor anfragen.',
    body:
      '## Gastronomie zwischen Ebene und Hügelland\n\nIn und um Bühl gibt es Gaststätten und Restaurants mit regionaler Karte, Hofcafés und Straußenwirtschaften in der Erntezeit sowie Imbisse und Pizzerien im Stadtgebiet. Hinzu kommen Betriebe, die für Feste und Veranstaltungen kochen.\n\n## Saisonale Schwankungen berücksichtigen\n\nWo Feste, Erntezeiten und Ausflugsverkehr die Auslastung bestimmen, schwankt auch die Altölmenge. Eine starre Abholung passt dann selten. Wir besprechen mit Ihnen, ob ein fester Rhythmus mit Zusatzterminen oder eine Abholung nach Bedarf sinnvoller ist.\n\n## Mit wenigen Angaben zur Anfrage\n\nMit Betriebsart, Ölart und ungefährer Menge können wir einschätzen, wie sich die Abholung für Ihren Betrieb gestalten lässt. Ob Bühl und die Ortsteile zum bestätigten Abholgebiet zählen, teilen wir Ihnen im Rückruf mit.',
    seoTitle: 'Altspeiseöl Ankauf & Abholung in Bühl | Öl-Kontor',
    seoDescription:
      'Gebrauchtes Speiseöl in Bühl verkaufen: Öl-Kontor kauft Frittieröl von Gastronomie und Gewerbe an und holt es nach Termin ab. Jetzt Angebot anfordern.',
  },
  {
    slug: 'baden-baden',
    name: 'Baden-Baden',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altspeiseöl-Abholung für Hotels und Gastronomie in Baden-Baden',
    intro:
      'Baden-Baden ist Kur- und Bäderstadt mit starker Hotellerie und anspruchsvoller Gastronomie. Hotelküchen und Restaurants können ihr gebrauchtes Speiseöl bei Öl-Kontor zum Ankauf anbieten.',
    body:
      '## Hotellerie und Gastronomie im Kurbetrieb\n\nDie Stadt lebt von Gästen: Thermen, Kurhaus, Festspielhaus und Veranstaltungen ziehen Besucher an, für die Hotels, Restaurants und Cafés ihre Küchen betreiben. Entsprechend gibt es viele Betriebe, in denen neben der Hauptküche auch Bankett-, Frühstücks- und Barküchen laufen.\n\n## Diskretion und Abläufe im Haus\n\nIn Häusern mit Gästen zählt, dass die Abholung unauffällig über Wirtschaftswege erfolgt. Wir klären vorab, wo der Sammelbehälter steht, wer aufschließt und welche Zeitfenster passen. So bleiben Gästebereiche unberührt.\n\n## Planbar trotz wechselnder Auslastung\n\nKurzeitige Spitzen durch Veranstaltungen und Saison führen zu schwankenden Mengen. Wir sprechen deshalb nicht nur über einen festen Rhythmus, sondern auch über zusätzliche Termine bei Bedarf. Ob Ihr Haus in unserem Abholgebiet liegt, klären wir gern mit Ihnen im Gespräch.',
    seoTitle: 'Altspeiseöl Abholung in Baden-Baden | Öl-Kontor',
    seoDescription:
      'Hotels und Restaurants in Baden-Baden: Gebrauchtes Speiseöl verkaufen und diskret abholen lassen. Öl-Kontor erstellt ein individuelles Angebot.',
  },
  {
    slug: 'rastatt',
    name: 'Rastatt',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altfett- und Altspeiseöl-Abholung in Rastatt',
    intro:
      'Rastatt ist Barockstadt und zugleich Wirtschaftsstandort in Mittelbaden. Von der Altstadtgastronomie bis zur Betriebsküche im Gewerbegebiet können Betriebe ihr gebrauchtes Speiseöl bei Öl-Kontor anbieten.',
    body:
      '## Altstadt, Gewerbegebiete, Betriebsverpflegung\n\nIn Rastatt gibt es Gaststätten und Restaurants im Stadtkern rund um Schloss und Marktplatz, Imbisse in den Einkaufsstraßen und Betriebe an den Gewerbestandorten der Stadt. Dort kochen häufig Kantinen und Caterer für Belegschaften – mit gut planbarem Ölverbrauch.\n\n## Zwei Betriebstypen, zwei Lösungen\n\nFür die Altstadtgastronomie stehen Platz und Zugang im Vordergrund: enge Höfe, begrenzte Stellflächen, Lieferzeiten. Bei Kantinen und Großküchen geht es eher um feste Rhythmen und größere Behälter. Wir sprechen beides getrennt mit Ihnen durch.\n\n## Nächste Schritte\n\nBeschreiben Sie uns Ihren Betrieb und die Menge, die bei Ihnen anfällt. Daraus entsteht ein schriftliches Angebot. Ob Ihr Standort in Rastatt zu unserem bestätigten Einsatzgebiet gehört, erfahren Sie nach Ihrer Anfrage.',
    seoTitle: 'Altfett & Altspeiseöl Abholung in Rastatt | Öl-Kontor',
    seoDescription:
      'Altspeiseöl in Rastatt verkaufen: Öl-Kontor holt gebrauchtes Frittieröl bei Gastronomie, Kantinen und Gewerbe ab. Unverbindlich Angebot anfordern.',
  },
  {
    slug: 'offenburg',
    name: 'Offenburg',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altspeiseöl-Abholung in Offenburg',
    intro:
      'Offenburg ist das Mittelzentrum der Ortenau mit Hochschule, Messe und lebendiger Innenstadt. Gastronomen und Betriebe der Stadt können ihr gebrauchtes Speiseöl bei Öl-Kontor anbieten.',
    body:
      '## Mittelzentrum mit vielfältiger Gastronomie\n\nAls Kreisstadt und Verkehrsknoten zieht Offenburg Berufspendler, Studierende, Messebesucher und Einkaufsgäste an. Entsprechend breit ist das Angebot: Restaurants und Gaststätten in der Altstadt, Imbisse am Bahnhof und in den Einkaufsstraßen, Hotels sowie Mensen und Kantinen im Umfeld von Hochschule und Gewerbe.\n\n## Unterschiedliche Rhythmen\n\nDie Mittagsgastronomie für Pendler läuft werktags intensiv, die Abendgastronomie in der Altstadt am Wochenende. Der Hochschulbetrieb folgt dem Semesterkalender. Wir stimmen die Abholung auf Ihren Rhythmus ab, nicht umgekehrt.\n\n## Ihr Weg zum Angebot\n\nSenden Sie uns Betriebsart, Ölart und Menge, und wir melden uns zur Abstimmung. Liegt Ihr Standort in Offenburg im Abholgebiet? Das beantworten wir Ihnen persönlich.',
    seoTitle: 'Altspeiseöl Abholung in Offenburg | Öl-Kontor',
    seoDescription:
      'Gebrauchtes Speiseöl in Offenburg verkaufen: Öl-Kontor holt Frittieröl von Restaurants, Hotels und Kantinen ab. Jetzt unverbindlich Angebot anfordern.',
  },
  {
    slug: 'karlsruhe',
    name: 'Karlsruhe',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altfett- und Altspeiseöl-Abholung in Karlsruhe',
    intro:
      'Karlsruhe ist Hochschul-, Messe- und Verwaltungsstadt. Von der Innenstadtgastronomie bis zur Großküche können Betriebe ihr gebrauchtes Speiseöl bei Öl-Kontor zum Ankauf anbieten.',
    body:
      '## Gastronomie einer Großstadt\n\nKarlsruhe hat viele Studierende, Beschäftigte aus Forschung und Verwaltung sowie Gäste von Messen und Veranstaltungen. Das spiegelt sich in einer dichten Gastronomie: Szeneviertel mit Restaurants und Imbissen, Stadtteilgaststätten, Hotels, Mensen und Betriebsrestaurants.\n\n## Wenig Platz, viel Betrieb\n\nIn dicht bebauten Quartieren sind Höfe eng und Anliefersituationen kompliziert. Deshalb klären wir vor dem ersten Termin, wo der Behälter stehen kann, wie die Abholung zugänglich ist und welche Zeiten ruhig genug sind. Größere Küchen, etwa in Betriebsrestaurants, brauchen eher feste Rhythmen und passende Behälter.\n\n## Anfrage ohne Risiko\n\nDie Anfrage ist unverbindlich. Wir erstellen Ihnen ein schriftliches Angebot, sobald klar ist, was bei Ihnen anfällt. Ob Ihr Standort in Karlsruhe zu unserem Abholgebiet zählt, klären wir im ersten Gespräch.',
    seoTitle: 'Altfett & Altspeiseöl Abholung in Karlsruhe | Öl-Kontor',
    seoDescription:
      'Altspeiseöl in Karlsruhe verkaufen und abholen lassen: Öl-Kontor kauft Frittieröl von Gastronomie und Großküchen an. Unverbindlich Angebot anfordern.',
  },
  {
    slug: 'stuttgart',
    name: 'Stuttgart',
    kind: 'CITY',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altfett- und Altspeiseöl-Abholung in Stuttgart',
    intro:
      'Stuttgart ist Landeshauptstadt und Wirtschaftszentrum mit besonders großer Gastronomie- und Hoteldichte. Betriebe können ihr gebrauchtes Speiseöl bei Öl-Kontor zum Ankauf anbieten.',
    body:
      '## Landeshauptstadt mit großer Gastronomiedichte\n\nIn Stuttgart finden sich Restaurants aller Kategorien, Hotels für Geschäfts- und Messegäste, zahlreiche Imbisse sowie Betriebsrestaurants großer Arbeitgeber. Hinzu kommen Veranstaltungen und Volksfeste, bei denen kurzfristig viel gekocht und frittiert wird.\n\n## Kessellage, enge Straßen, knappe Zeit\n\nDie Topografie und der dichte Verkehr machen Anlieferung und Abholung anspruchsvoll. Deshalb ist die Absprache vorab entscheidend: Zugang, Stellfläche, Zeitfenster und Ansprechpartner vor Ort. Für Caterer und Veranstaltungsbetriebe kommen einmalige Abholungen nach dem Event in Betracht.\n\n## Wie Sie anfragen\n\nSchildern Sie uns Ihren Betrieb, die Art des Öls und die ungefähre Menge. Wir melden uns, prüfen die Gegebenheiten und erstellen Ihnen ein Angebot. Ob Ihr Standort in Stuttgart im bestätigten Abholgebiet liegt, erfahren Sie von uns im Gespräch.',
    seoTitle: 'Altfett & Altspeiseöl Abholung in Stuttgart | Öl-Kontor',
    seoDescription:
      'Gebrauchtes Speiseöl in Stuttgart verkaufen: Öl-Kontor holt Frittieröl bei Restaurants, Hotels und Caterern ab. Jetzt individuelles Angebot anfordern.',
  },
  {
    slug: 'ortenaukreis',
    name: 'Ortenaukreis',
    kind: 'REGION',
    confirmed: false,
    landingEnabled: false,
    headline: 'Altspeiseöl-Ankauf und Abholung im Ortenaukreis',
    intro:
      'Der Ortenaukreis reicht vom Rhein bis in den mittleren Schwarzwald. Gastronomie, Hotellerie und Gewerbe der Region können ihr gebrauchtes Speiseöl bei Öl-Kontor anbieten.',
    body:
      '## Eine Region mit viel Tourismus\n\nWein, Wandern, Freizeitangebote und Ausflugsziele machen die Ortenau zu einer touristisch geprägten Region. Hier arbeiten Gasthäuser und Landgasthöfe, Winzerstuben, Hotels und Pensionen, Cafés, Imbisse und Veranstaltungsbetriebe – mit saisonal stark schwankender Auslastung.\n\n## Die Fläche ist die Herausforderung\n\nBetriebe liegen oft verstreut zwischen Ortschaften, Tälern und Höhenlagen. Für die Abholung zählt deshalb, den Standort früh zu kennen und mehrere Betriebe in einer Region sinnvoll zu bündeln. Nennen Sie uns in der Anfrage Ihren Ort, damit wir die Möglichkeiten einschätzen können.\n\n## Regionale Zusammenarbeit\n\nAls Unternehmen mit Sitz in der Ortenau kennen wir die Gegebenheiten vor Ort. Welche Gemeinden im Einzelnen zu unserem Abholgebiet gehören, bestätigen wir im persönlichen Gespräch.',
    seoTitle: 'Altspeiseöl Ankauf & Abholung im Ortenaukreis | Öl-Kontor',
    seoDescription:
      'Gebrauchtes Speiseöl im Ortenaukreis verkaufen: Öl-Kontor kauft Frittieröl von Gastronomie, Hotels und Gewerbe an. Jetzt unverbindlich Angebot anfordern.',
  },
];
