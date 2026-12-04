import 'server-only';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { getCompany, type Company } from '@/lib/settings';
import { resolveMediaUrl } from '@/lib/media-url';
import { getBrandAssets } from '@/lib/brand-assets';

/** Öffentliche Basis-URL: SITE_URL → Admin-Einstellung → Host-Header der Anfrage. */
export async function getBaseUrl(): Promise<string> {
  const c = await getCompany();
  if (c.siteUrl) return c.siteUrl;
  try {
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host');
    if (host) {
      const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
      return `${proto}://${host}`;
    }
  } catch {
    /* kein Request-Kontext */
  }
  return 'http://localhost:3000';
}

export type PageSeo = {
  path: string;
  title: string;
  description: string;
  ogImage?: string; // Medienreferenz oder URL
  noindex?: boolean;
};

export async function buildMetadata(seo: PageSeo): Promise<Metadata> {
  const base = await getBaseUrl();
  const company = await getCompany();
  const brand = await getBrandAssets();
  const own = await resolveMediaUrl(seo.ogImage, 1600);
  const og = own ?? brand.ogImage ?? '/brand/og-image.png';
  const dims = own ? null : (brand.ogImage ? brand.ogDims : { width: 1200, height: 630 });
  const url = new URL(seo.path, base).toString();
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: url },
    robots: seo.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      locale: 'de_DE',
      siteName: company.name,
      title: seo.title,
      description: seo.description,
      url,
      images: [{ url: new URL(og, base).toString(), ...(dims ?? {}), alt: company.name }],
    },
    twitter: { card: 'summary_large_image', title: seo.title, description: seo.description, images: [new URL(og, base).toString()] },
  };
}

// ───────────── JSON-LD ─────────────

export function organizationLd(company: Company, base: string, areas: string[]) {
  const sameAs = company.googleBusinessUrl ? [company.googleBusinessUrl] : undefined;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${base}/#organization`,
        name: company.name,
        url: base,
        logo: `${base}/brand/android-chrome-512.png`,
        telephone: company.phone,
        ...(company.email ? { email: company.email } : {}),
        ...(sameAs ? { sameAs } : {}),
      },
      {
        '@type': 'LocalBusiness',
        '@id': `${base}/#localbusiness`,
        name: company.name,
        url: base,
        image: `${base}/brand/og-image.png`,
        description: 'Ankauf und Abholung von gebrauchtem Speiseöl und pflanzlichen Fetten für Gastronomie und Gewerbe.',
        telephone: company.phone,
        ...(company.email ? { email: company.email } : {}),
        address: {
          '@type': 'PostalAddress',
          streetAddress: company.street,
          postalCode: company.postalCode,
          addressLocality: company.city,
          addressCountry: 'DE',
        },
        areaServed: areas.map((name) => ({ '@type': 'AdministrativeArea', name })),
        parentOrganization: { '@id': `${base}/#organization` },
        ...(sameAs ? { sameAs } : {}),
      },
      { '@type': 'WebSite', '@id': `${base}/#website`, url: base, name: company.name, inLanguage: 'de-DE', publisher: { '@id': `${base}/#organization` } },
    ],
  };
}

export function serviceLd(company: Company, base: string, s: { name: string; description: string; path: string; areas: string[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: s.name,
    description: s.description,
    url: new URL(s.path, base).toString(),
    provider: { '@id': `${base}/#localbusiness` },
    serviceType: 'Ankauf und Abholung von gebrauchten Speiseölen und pflanzlichen Fetten',
    areaServed: s.areas.map((name) => ({ '@type': 'AdministrativeArea', name })),
  };
}

export function breadcrumbLd(base: string, crumbs: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: new URL(c.path, base).toString(),
    })),
  };
}

export function faqLd(items: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer.replace(/\*\*/g, '') },
    })),
  };
}
