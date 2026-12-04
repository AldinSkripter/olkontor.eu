import 'server-only';
import { getContent } from '@/lib/content';
import { getCompany, getMarketing, getSettings } from '@/lib/settings';
import { consentSystemActive, trackingActive, type ConsentConfig } from '@/lib/consent';
import type { LegalContext } from './types';

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : fallback);

/** Sammelt alle Daten, die die Textgeneratoren benötigen (Einstellungen + CMS-Felder). */
export async function loadLegalContext(): Promise<LegalContext> {
  const [company, marketing, settings, imp, ds] = await Promise.all([
    getCompany(),
    getMarketing(),
    getSettings(),
    getContent('legal.impressum'),
    getContent('legal.datenschutz'),
  ]);
  const cfg: ConsentConfig = { ...marketing, always: settings['privacy.consentAlways'] !== false, maps: company.mapsEnabled };
  return {
    company,
    retention: {
      inquiryMonths: num(settings['privacy.retentionInquiryMonths'], 24),
      messageMonths: num(settings['privacy.retentionMessageMonths'], 12),
      emailLogDays: num(settings['privacy.retentionEmailLogDays'], 90),
      auditDays: num(settings['privacy.retentionAuditDays'], 365),
    },
    tracking: {
      active: trackingActive(cfg),
      gtm: !!marketing.gtmId,
      ga4: !!marketing.ga4Id,
      ads: !!marketing.adsId,
    },
    mapsEnabled: company.mapsEnabled,
    consentShown: consentSystemActive(cfg),
    vsbText: imp.vsbText.trim(),
    logRetention: ds.logRetention.trim(),
  };
}
