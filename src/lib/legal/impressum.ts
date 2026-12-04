import type { Company } from '@/lib/settings';
import type { LegalBlock, LegalContext, LegalDoc } from './types';

/** Pflichtangaben, ohne die Impressum/Datenschutzerklärung nicht veröffentlichungsreif sind. */
export function requiredLegalFields(c: Company): string[] {
  const missing: string[] = [];
  if (!c.ownerName) missing.push('Name des Inhabers bzw. Vertretungsberechtigten (Einstellungen → Rechtliche Angaben)');
  if (!c.email) missing.push('Geschäftliche E-Mail-Adresse (Einstellungen → Unternehmen)');
  if (!c.street || !c.postalCode || !c.city) missing.push('Vollständige Anschrift (Einstellungen → Unternehmen)');
  return missing;
}

const phoneTel = (c: Company) => c.phoneHref || `tel:${c.phone.replace(/[^\d+]/g, '')}`;

export function buildImpressum(ctx: LegalContext): LegalDoc {
  const c = ctx.company;
  const b: LegalBlock[] = [];
  const toc: LegalDoc['toc'] = [];
  const h2 = (id: string, text: string) => {
    b.push({ kind: 'h2', id, text });
    toc.push({ id, text });
  };

  h2('anbieter', 'Angaben gemäß § 5 DDG');
  const company = [c.name, c.legalForm ? `(${c.legalForm})` : ''].filter(Boolean).join(' ');
  b.push({ kind: 'p', text: [company, c.street, [c.postalCode, c.city].filter(Boolean).join(' '), c.country].filter(Boolean).join('\n') });
  // Einzelunternehmen/Gewerbe: „Inhaber/in“; Gesellschaften: „Vertretungsberechtigt“
  if (c.ownerName) b.push({ kind: 'p', text: `**${!c.legalForm || /einzel|e.s?k|gewerbe|freiberuf/i.test(c.legalForm) ? 'Inhaber/in' : 'Vertretungsberechtigt'}:** ${c.ownerName}` });
  if (!c.visitable) {
    b.push({
      kind: 'p',
      text: 'Die genannte Anschrift ist der Firmensitz. Es besteht kein Publikumsverkehr; Abholungen erfolgen ausschließlich nach vorheriger Vereinbarung.',
    });
  }

  h2('kontakt', 'Kontakt');
  const rows: { label: string; value: string; href?: string }[] = [{ label: 'Telefon', value: c.phone, href: phoneTel(c) }];
  if (c.email) rows.push({ label: 'E-Mail', value: c.email, href: `mailto:${c.email}` });
  b.push({ kind: 'dl', rows });

  if (c.registerCourt || c.registerNumber) {
    h2('register', 'Registereintrag');
    b.push({ kind: 'p', text: [c.registerCourt ? `Registergericht: ${c.registerCourt}` : '', c.registerNumber ? `Registernummer: ${c.registerNumber}` : ''].filter(Boolean).join('\n') });
  }
  if (c.vatId) {
    h2('umsatzsteuer', 'Umsatzsteuer-ID');
    b.push({ kind: 'p', text: `Umsatzsteuer-Identifikationsnummer gemäß § 27a Umsatzsteuergesetz:\n${c.vatId}` });
  }
  if (c.permits) {
    h2('aufsicht', 'Erlaubnisse und zuständige Behörde');
    b.push({ kind: 'p', text: c.permits });
  }

  const responsible = c.responsiblePerson || c.ownerName;
  if (responsible) {
    h2('inhalt', 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV');
    b.push({ kind: 'p', text: [responsible, c.street, [c.postalCode, c.city].filter(Boolean).join(' ')].filter(Boolean).join('\n') });
  }

  if (ctx.vsbText) {
    h2('streitbeilegung', 'Verbraucherstreitbeilegung');
    b.push({ kind: 'p', text: ctx.vsbText });
  }

  h2('haftung-inhalte', 'Haftung für Inhalte');
  b.push({
    kind: 'p',
    text: 'Als Diensteanbieter sind wir nach den allgemeinen Gesetzen für eigene Inhalte auf diesen Seiten verantwortlich. Wir sind jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen. Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den allgemeinen Gesetzen bleiben hiervon unberührt. Eine diesbezügliche Haftung ist jedoch erst ab dem Zeitpunkt der Kenntnis einer konkreten Rechtsverletzung möglich. Bei Bekanntwerden entsprechender Rechtsverletzungen entfernen wir diese Inhalte umgehend.',
  });
  h2('haftung-links', 'Haftung für Links');
  b.push({
    kind: 'p',
    text: 'Unser Angebot kann Links zu externen Websites Dritter enthalten, auf deren Inhalte wir keinen Einfluss haben. Für diese fremden Inhalte können wir keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber verantwortlich. Bei Bekanntwerden von Rechtsverletzungen entfernen wir derartige Links umgehend.',
  });
  h2('urheberrecht', 'Urheberrecht');
  b.push({
    kind: 'p',
    text: 'Die durch uns erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Beiträge Dritter sind als solche gekennzeichnet. Eine Vervielfältigung, Bearbeitung, Verbreitung oder Verwertung außerhalb der Grenzen des Urheberrechts bedarf der schriftlichen Zustimmung des jeweiligen Rechteinhabers.',
  });
  return { blocks: b, toc };
}

