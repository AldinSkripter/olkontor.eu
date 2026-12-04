import type { LegalBlock, LegalContext, LegalDoc } from './types';

const months = (n: number) => `${n} ${n === 1 ? 'Monat' : 'Monaten'}`;
const days = (n: number) => `${n} ${n === 1 ? 'Tag' : 'Tagen'}`;

/** Betreibt das Unternehmen sein Postfach bei Microsoft (Hotmail/Outlook/Live)? Dann gehört das in die Datenschutzerklärung. */
const usesMicrosoftMail = (email: string) => /@(hotmail|outlook|live|msn)./i.test(email);

/**
 * Datenschutzerklärung als ENTWURF. Jeder Abschnitt erscheint nur, wenn die zugehörige Funktion tatsächlich aktiv ist.
 * Rechtliche Prüfung durch Anwalt/Datenschutzbeauftragten ist vor der Veröffentlichung erforderlich.
 */
export function buildDatenschutz(ctx: LegalContext): LegalDoc {
  const c = ctx.company;
  const b: LegalBlock[] = [];
  const toc: LegalDoc['toc'] = [];
  let n = 0;
  const h2 = (id: string, raw: string) => {
    const text = `${++n}. ${raw.replace(/^\d+\.\s*/, '')}`;
    b.push({ kind: 'h2', id, text });
    toc.push({ id, text });
  };
  const p = (text: string) => b.push({ kind: 'p', text });
  const ul = (items: string[]) => b.push({ kind: 'ul', items });
  const t = ctx.tracking;
  const contactWay = c.email ? `per E-Mail an ${c.email} oder telefonisch unter ${c.phone}` : `telefonisch unter ${c.phone}`;

  h2('verantwortlicher', '1. Verantwortlicher');
  p(
    'Verantwortlich für die Verarbeitung personenbezogener Daten auf dieser Website im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:',
  );
  const lines = [c.name, c.legalForm ? `(${c.legalForm})` : '', c.ownerName ? `Vertreten durch: ${c.ownerName}` : '', c.street, [c.postalCode, c.city].filter(Boolean).join(' '), c.country]
    .filter(Boolean);
  p(lines.join('\n'));
  b.push({
    kind: 'dl',
    rows: [
      { label: 'Telefon', value: c.phone, href: c.phoneHref },
      ...(c.email ? [{ label: 'E-Mail', value: c.email, href: `mailto:${c.email}` }] : []),
    ],
  });

  h2('ueberblick', '2. Überblick');
  p(
    'Wir verarbeiten personenbezogene Daten nur, soweit dies zur Bereitstellung dieser Website, zur Bearbeitung Ihrer Anfragen und zur Durchführung unserer Leistungen erforderlich ist oder Sie eingewilligt haben. Diese Erklärung beschreibt, welche Daten wir wann und wozu verarbeiten.',
  );

  h2('hosting', '3. Hosting und Server-Logfiles');
  p(
    c.hostingProvider
      ? `Diese Website wird auf einem Server betrieben, der bei folgendem Anbieter gehostet wird:\n${c.hostingProvider}`
      : 'Diese Website wird auf einem von uns betriebenen Server gehostet.',
  );
  if (c.hostingProvider) p('Mit dem Hosting-Anbieter besteht ein Vertrag zur Auftragsverarbeitung gemäß Art. 28 DSGVO.');
  p('Beim Aufruf der Website werden vom Webserver automatisch Informationen in sogenannten Server-Logfiles verarbeitet. Das sind insbesondere:');
  ul(['IP-Adresse des anfragenden Geräts', 'Datum und Uhrzeit der Anfrage', 'aufgerufene Seite bzw. Datei und übertragene Datenmenge', 'Browsertyp und Betriebssystem (User-Agent)', 'zuvor besuchte Seite (Referrer), soweit vom Browser übermittelt']);
  p(
    'Die Verarbeitung dient dem sicheren und stabilen Betrieb der Website sowie der Abwehr von Angriffen. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse am sicheren Betrieb).',
  );
  p(
    ctx.logRetention ||
      'Die Logfiles werden nur so lange gespeichert, wie es für die Sicherheit und den Betrieb der Website erforderlich ist, und danach gelöscht.',
  );

  h2('anfrage', '4. Angebotsanfrage und Kontaktformular');
  p(
    'Wenn Sie über das Formular „Angebot anfordern“ oder das Kontaktformular Kontakt mit uns aufnehmen, verarbeiten wir die von Ihnen eingegebenen Daten:',
  );
  ul([
    'Angebotsanfrage: Name des Betriebs, Art des Betriebs, Ansprechpartner, Telefonnummer, E-Mail-Adresse, Anschrift des Betriebs, Art und geschätzte Menge des Speiseöls, vorhandener Sammelbehälter, gewünschte Abholung und – freiwillig – Ihre Nachricht',
    'Kontaktformular: Name, E-Mail-Adresse, optional Telefonnummer und Betreff sowie Ihre Nachricht',
    'technische Angaben zur Abwehr von Missbrauch: eine nicht umkehrbar verschlüsselte (gehashte) Kennung Ihrer IP-Adresse sowie Zeitpunkt der Einwilligung in die Kenntnisnahme dieser Erklärung',
    'Herkunft der Anfrage: Parameter aus der aufgerufenen Adresse (UTM-Angaben, z. B. Kampagnenname), der Host der verweisenden Seite (Referrer) und die Seite, auf der das Formular abgesendet wurde. Hierfür setzen wir keine Cookies ein.',
  ]);
  p(
    'Zweck der Verarbeitung ist die Bearbeitung Ihrer Anfrage, die Erstellung eines Angebots, die Vorbereitung und Durchführung der Abholung sowie die anschließende Kundenverwaltung. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Maßnahmen und Vertragserfüllung) sowie Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der effizienten Bearbeitung von Anfragen, an der Abwehr von Missbrauch und an der Auswertung der Herkunft von Anfragen).',
  );
  p(
    'Ihre Angaben werden in einer Datenbank auf unserem Server gespeichert. Wir senden Ihnen eine Eingangsbestätigung per E-Mail und benachrichtigen intern über die neue Anfrage.',
  );
  p(
    `**Speicherdauer:** Anfragen, die nicht zu einer Geschäftsbeziehung führen (Status „Erledigt“, „Spam“ oder „Archiviert“), löschen wir nach ${months(ctx.retention.inquiryMonths)}. Nachrichten über das Kontaktformular löschen wir nach ${months(ctx.retention.messageMonths)}. Kommt es zu einer Geschäftsbeziehung, speichern wir die Daten für die Dauer der Zusammenarbeit und darüber hinaus, soweit gesetzliche Aufbewahrungspflichten bestehen (insbesondere nach Handels- und Steuerrecht, z. B. § 257 HGB, § 147 AO).`,
  );
  p('Die Angabe der Pflichtfelder ist erforderlich, damit wir Ihre Anfrage bearbeiten können. Ohne diese Angaben ist eine Bearbeitung nicht möglich.');

  h2('email', '5. E-Mail-Versand');
  p(
    'Für Eingangsbestätigungen, Benachrichtigungen, Angebote und Terminabsprachen versenden wir E-Mails über einen SMTP-Server. Dabei werden Empfänger, Betreff, Inhalt, gegebenenfalls Anhänge (z. B. Angebot als PDF) sowie Sende- und Fehlerstatus verarbeitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b und f DSGVO.',
  );
  if (usesMicrosoftMail(c.email)) {
    p('Unser E-Mail-Postfach wird bei Microsoft (Outlook.com/Hotmail) betrieben. Nachrichten, die Sie uns per E-Mail senden, sowie die interne Benachrichtigung über neue Anfragen und Nachrichten werden dort verarbeitet. Anbieter: Microsoft Ireland Operations Limited, One Microsoft Place, South County Business Park, Leopardstown, Dublin 18, Irland. Eine Übermittlung von Daten in die USA kann nicht ausgeschlossen werden; Microsoft ist unter dem EU-US Data Privacy Framework zertifiziert. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO.');
  }
  p(`Zur Nachvollziehbarkeit und zur erneuten Zustellung bei Fehlern wird der E-Mail-Versand protokolliert. Dieses Protokoll löschen wir nach ${days(ctx.retention.emailLogDays)}.`);
  p('Wir versenden keine Werbe-Newsletter und keine Massen-E-Mails.');

  h2('telefon', '6. Telefonische Kontaktaufnahme');
  p(
    'Wenn Sie uns anrufen, verarbeiten wir Ihre Rufnummer und die im Gespräch mitgeteilten Angaben zur Bearbeitung Ihres Anliegens. Zusätzlich zählen wir Klicks auf Telefonnummern dieser Website anonym (ohne Cookie, ohne IP-Adresse und ohne Kennung), um die Nutzung der Seite einschätzen zu können (Art. 6 Abs. 1 lit. f DSGVO).',
  );

  h2('cookies', '7. Cookies und lokale Speicherung');
  if (ctx.consentShown) {
    const optional = t.active || ctx.mapsEnabled;
    p(
      optional
        ? 'Diese Website verwendet technisch notwendige und – nur mit Ihrer Einwilligung – optionale Speicherung auf Ihrem Gerät (§ 25 TDDDG):'
        : 'Diese Website zeigt einen Cookie-Hinweis, setzt aktuell aber keine Tracking-, Analyse- oder Werbe-Dienste ein. Gespeichert wird ausschließlich Ihre Entscheidung (§ 25 TDDDG):',
    );
    const items = [
      '**Einwilligungs-Cookie „ok_consent“ (technisch notwendig):** speichert Ihre Auswahl im Cookie-Hinweis (Statistik, Marketing, externe Medien – jeweils an oder aus) für 180 Tage, damit wir Sie nicht bei jedem Besuch erneut fragen müssen. Es enthält keine Kennung Ihrer Person. Rechtsgrundlage: § 25 Abs. 2 Nr. 2 TDDDG, Art. 6 Abs. 1 lit. c und f DSGVO.',
    ];
    if (t.active) items.push('**Optionale Cookies und Kennungen** von Google (siehe Abschnitt „Statistik und Werbemessung“) werden erst nach Ihrer Einwilligung gesetzt.');
    if (ctx.mapsEnabled) items.push('**Externe Medien (Google Maps)** werden erst nach Ihrer Einwilligung geladen (siehe Abschnitt „Google Maps“).');
    ul(items);
    p('Sie können Ihre Auswahl jederzeit über das Cookie-Symbol am Seitenrand oder den Link „Cookie-Einstellungen“ im Fuß der Seite ändern oder widerrufen. Notwendige Speicherung ist immer aktiv.');
  } else {
    p(
      'Diese Website setzt im öffentlichen Bereich keine Cookies und verwendet keine Tracking- oder Analyse-Dienste. Ein Cookie-Banner ist daher nicht erforderlich. Im geschützten Administrationsbereich (nur für Mitarbeiter) wird zur Anmeldung ein technisch notwendiges Sitzungs-Cookie verwendet.',
    );
  }

  if (ctx.mapsEnabled) {
    h2('maps', 'Google Maps');
    p(
      'Auf der Kontaktseite können wir einen Kartenausschnitt von Google Maps anzeigen. Die Karte wird erst geladen, nachdem Sie dies durch einen Klick ausdrücklich bestätigt haben (Zwei-Klick-Lösung). Mit dem Laden wird Ihre IP-Adresse an Google übermittelt, und Google kann Cookies bzw. ähnliche Technologien einsetzen. Anbieter ist Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland; eine Datenverarbeitung durch die Google LLC in den USA ist möglich.',
    );
    p('Rechtsgrundlage ist Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO und § 25 Abs. 1 TDDDG. Ohne Ihren Klick werden keine Daten an Google übertragen. Sie können Ihre Einwilligung jederzeit mit Wirkung für die Zukunft widerrufen, indem Sie die Seite neu laden und die Karte nicht aktivieren.');
  }

  if (t.active) {
    h2('statistik', 'Statistik und Werbemessung (Google)');
    const parts: string[] = [];
    if (t.gtm) parts.push('Google Tag Manager');
    if (t.ga4) parts.push('Google Analytics 4');
    if (t.ads) parts.push('Google Ads Conversion-Tracking');
    p(
      `Mit Ihrer Einwilligung setzen wir folgende Dienste von Google ein: ${parts.join(', ')}. Anbieter ist Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland.`,
    );
    const items: string[] = [];
    if (t.gtm) items.push('**Google Tag Manager** verwaltet und lädt Tags (Skripte) auf unserer Website. Der Tag Manager selbst verarbeitet keine personenbezogenen Daten über die Auslieferung der Tags hinaus; die geladenen Tags können dies jedoch.');
    if (t.ga4) items.push('**Google Analytics 4** misst die Nutzung der Website (z. B. aufgerufene Seiten, Verweildauer, Herkunft der Besucher, Klicks auf die Telefonnummer, gesendete Formulare), um unser Angebot zu verbessern.');
    if (t.ads) items.push('**Google Ads Conversion-Tracking** misst, ob nach einem Klick auf eine Anzeige eine Anfrage gesendet oder die Telefonnummer angeklickt wurde, um die Wirksamkeit unserer Anzeigen zu beurteilen.');
    ul(items);
    p(
      'Hierbei werden Kennungen (z. B. Cookies) auf Ihrem Gerät gespeichert und Daten wie IP-Adresse, Geräte- und Browserinformationen sowie Ihr Nutzungsverhalten verarbeitet. Wir verwenden Google Consent Mode: Ohne Ihre Einwilligung werden keine Skripte von Google geladen und keine entsprechenden Cookies gesetzt. Die Kategorie „Statistik“ und die Kategorie „Marketing“ können Sie einzeln erlauben.',
    );
    p(
      'Rechtsgrundlage ist Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO und § 25 Abs. 1 TDDDG. Die Einwilligung ist freiwillig; Sie können die Website auch ohne sie nutzen. Sie können sie jederzeit mit Wirkung für die Zukunft über „Cookie-Einstellungen“ im Fuß der Seite widerrufen. Beim Widerruf löschen wir die von uns erkennbaren Google-Cookies; weitere Cookies können Sie in Ihrem Browser entfernen.',
    );
    p(
      'Daten können an Google-Gesellschaften in Drittländern, insbesondere in den USA, übermittelt werden. Soweit der Empfänger nach dem EU-US Data Privacy Framework zertifiziert ist, besteht dafür ein Angemessenheitsbeschluss der EU-Kommission; im Übrigen stützt sich die Übermittlung auf Ihre Einwilligung (Art. 49 Abs. 1 lit. a DSGVO).',
    );
  }

  h2('empfaenger', 'Empfänger und Speicherdauer');
  const recipients = ['Hosting- bzw. Serverbetreiber (technische Bereitstellung)', 'E-Mail-Dienstleister bzw. SMTP-Server (Versand von E-Mails)'];
  if (usesMicrosoftMail(c.email)) recipients.push('Microsoft Ireland Operations Limited (E-Mail-Postfach, siehe Abschnitt E-Mail-Versand)');
  if (ctx.mapsEnabled || t.active) recipients.push('Google (nur nach Ihrer Einwilligung, siehe oben)');
  p('Wir geben Ihre Daten nur weiter, soweit dies für die genannten Zwecke erforderlich ist. Empfänger oder Auftragsverarbeiter können sein:');
  ul(recipients);
  p('Im Übrigen speichern wir personenbezogene Daten nur so lange, wie es für den jeweiligen Zweck erforderlich ist oder gesetzliche Aufbewahrungsfristen bestehen.');

  h2('rechte', 'Ihre Rechte');
  p('Sie haben gegenüber uns folgende Rechte hinsichtlich Ihrer personenbezogenen Daten:');
  ul([
    'Auskunft (Art. 15 DSGVO)',
    'Berichtigung (Art. 16 DSGVO)',
    'Löschung (Art. 17 DSGVO)',
    'Einschränkung der Verarbeitung (Art. 18 DSGVO)',
    'Datenübertragbarkeit (Art. 20 DSGVO)',
    'Widerruf erteilter Einwilligungen mit Wirkung für die Zukunft (Art. 7 Abs. 3 DSGVO)',
  ]);
  p(
    '**Widerspruchsrecht (Art. 21 DSGVO):** Soweit wir Daten auf Grundlage berechtigter Interessen (Art. 6 Abs. 1 lit. f DSGVO) verarbeiten, können Sie aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit Widerspruch gegen die Verarbeitung einlegen.',
  );
  p(`Zur Ausübung Ihrer Rechte genügt eine formlose Nachricht ${contactWay}.`);
  p('Außerdem haben Sie das Recht, sich bei einer Datenschutzaufsichtsbehörde zu beschweren (Art. 77 DSGVO). Für uns zuständig ist der Landesbeauftragte für den Datenschutz und die Informationsfreiheit Baden-Württemberg, Lautenschlagerstraße 20, 70173 Stuttgart (www.baden-wuerttemberg.datenschutz.de).');

  h2('sicherheit', 'Datensicherheit');
  p('Die Übertragung zwischen Ihrem Browser und dieser Website erfolgt verschlüsselt (HTTPS). Wir treffen angemessene technische und organisatorische Maßnahmen, um Ihre Daten vor Verlust und unberechtigtem Zugriff zu schützen.');

  h2('entscheidungen', 'Keine automatisierte Entscheidungsfindung');
  p('Eine ausschließlich automatisierte Entscheidungsfindung einschließlich Profiling im Sinne von Art. 22 DSGVO findet nicht statt.');

  h2('aenderungen', 'Änderungen dieser Erklärung');
  p('Wir passen diese Datenschutzerklärung an, wenn sich unsere Website, die eingesetzten Dienste oder die Rechtslage ändern. Es gilt die jeweils hier veröffentlichte Fassung.');
  return { blocks: b, toc };
}
