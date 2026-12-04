import 'server-only';
import { contentStatuses, getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { requiredLegalFields } from './core';

export type LegalMissing = {
  /** Pflichtangaben, ohne die die Rechtsseiten nicht veröffentlicht werden sollten */
  missing: string[];
  /** Punkte, die der Inhaber bestätigen bzw. prüfen lassen muss */
  review: string[];
};

/** Für die Einrichtungs-Checkliste im Admin: Was fehlt bzw. muss geprüft werden, bevor Impressum/Datenschutz live gehen? */
export async function getLegalMissing(): Promise<LegalMissing> {
  const [company, status, imp, ds] = await Promise.all([
    getCompany(),
    contentStatuses(),
    getContent('legal.impressum'),
    getContent('legal.datenschutz'),
  ]);
  const review: string[] = [];
  if (!status.get('legal.impressum')?.isPublished) review.push('Impressum: automatisch erzeugten Entwurf rechtlich prüfen lassen und unter „Inhalte“ veröffentlichen.');
  if (!status.get('legal.datenschutz')?.isPublished) review.push('Datenschutzerklärung: Entwurf von Anwalt bzw. Datenschutzbeauftragtem prüfen lassen und unter „Inhalte“ veröffentlichen.');
  if (imp.vsbText.trim()) review.push('Impressum: Satz zur Verbraucherstreitbeilegung prüfen und bestätigen.');
  if (!ds.logRetention.trim()) review.push('Datenschutzerklärung: Speicherdauer der Server-Logfiles festlegen.');
  if (!company.hostingProvider) review.push('Datenschutzerklärung: Hosting-Anbieter eintragen (Einstellungen → Rechtliche Angaben).');
  return { missing: requiredLegalFields(company), review };
}
