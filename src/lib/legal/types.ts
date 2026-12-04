import type { Company } from '@/lib/settings';

/** Baustein eines generierten Rechtstextes (wird in LegalDoc gerendert; **fett** ist erlaubt). */
export type LegalBlock =
  | { kind: 'h2'; id: string; text: string }
  | { kind: 'h3'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'dl'; rows: { label: string; value: string; href?: string }[] };

export type LegalContext = {
  company: Company;
  /** Einstellungen zur Aufbewahrung (privacy.*) */
  retention: { inquiryMonths: number; messageMonths: number; emailLogDays: number; auditDays: number };
  /** Aktive Tracking-Funktionen laut Admin (nur formal gültige IDs) */
  tracking: { active: boolean; gtm: boolean; ga4: boolean; ads: boolean };
  mapsEnabled: boolean;
  /** Cookie-Hinweis/Einstellungsdialog wird angezeigt (Standard: immer) */
  consentShown: boolean;
  /** CMS-Felder */
  vsbText: string;
  logRetention: string;
};

export type LegalDoc = { blocks: LegalBlock[]; toc: { id: string; text: string }[] };
