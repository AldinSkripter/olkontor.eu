import type { SourceCategory } from '@/generated/prisma/enums';

export type SourceInput = {
  utm?: { source?: string; medium?: string; campaign?: string; term?: string; content?: string; gclid?: boolean };
  referrer?: string;
  /** Host der eigenen Website (zum Ausschluss interner Referrer) */
  ownHost?: string;
};

const SEARCH = /(^|\.)(google|bing|duckduckgo|ecosia|yahoo|qwant|startpage|ask|brave)\./i;
const SOCIAL = /(facebook|instagram|linkedin|tiktok|youtube|pinterest|xing|x\.com|twitter|t\.co|whatsapp)/i;
const PAID_MEDIUM = /^(cpc|ppc|paid|paidsearch|paid_search|display|sea)$/i;

export function referrerHost(referrer?: string): string | undefined {
  if (!referrer) return undefined;
  try {
    return new URL(referrer).hostname.replace(/^www\./, '').toLowerCase() || undefined;
  } catch {
    return undefined;
  }
}

/** Ordnet eine Anfrage einer Herkunft zu. Reine Funktion, ohne Speicherung von Kennungen. */
export function classifySource({ utm, referrer, ownHost }: SourceInput): { category: SourceCategory; referrerHost?: string } {
  const host = referrerHost(referrer);
  const own = ownHost?.replace(/^www\./, '').toLowerCase();
  const external = host && host !== own ? host : undefined;

  if (utm?.gclid || (utm?.medium && PAID_MEDIUM.test(utm.medium))) return { category: 'GOOGLE_ADS', referrerHost: external };
  if (utm?.medium && /^organic$/i.test(utm.medium)) return { category: 'ORGANIC', referrerHost: external };
  if (utm?.source && SOCIAL.test(utm.source)) return { category: 'SOCIAL', referrerHost: external };
  if (external) {
    if (SEARCH.test(external)) return { category: 'ORGANIC', referrerHost: external };
    if (SOCIAL.test(external)) return { category: 'SOCIAL', referrerHost: external };
    return { category: 'REFERRAL', referrerHost: external };
  }
  if (utm?.source) return { category: 'OTHER' };
  return { category: 'DIRECT' };
}
