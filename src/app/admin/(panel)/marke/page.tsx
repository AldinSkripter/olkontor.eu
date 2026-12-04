import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/session';
import { getContentForEdit } from '@/lib/content';
import { resolveMediaUrl } from '@/lib/media-url';
import { getBaseUrl } from '@/lib/seo';
import { getCompany } from '@/lib/settings';
import { PageHeader, Notice } from '@/components/admin/ui';
import { BrandForm } from './BrandForm';

export const metadata: Metadata = { title: 'Marke & Branding' };

export default async function BrandPage() {
  await requireAdmin();
  const [{ values }, base, company] = await Promise.all([getContentForEdit('global.brand'), getBaseUrl(), getCompany()]);
  const v = values as Record<string, string>;
  const field = async (ref: string, w: number) => {
    const url = await resolveMediaUrl(ref, w);
    return { value: ref ?? '', preview: url ? { url, alt: '' } : undefined };
  };
  const [logo, logoDark, favicon, ogImage] = await Promise.all([field(v.logo, 640), field(v.logoDark, 640), field(v.favicon, 192), field(v.ogImage, 960)]);
  return (
    <>
      <PageHeader
        title="Marke & Branding"
        description="Favicon, Open-Graph-Bild und Logos der Website. Ohne eigene Auswahl werden die professionell erstellten Standarddateien aus dem Öl-Kontor-Logo verwendet."
        actions={
          <Link href="/admin/medien" className="btn btn-outline btn-sm">
            Medienbibliothek
          </Link>
        }
      />
      <Notice>
        Das mitgelieferte Markenpaket (Logo-Varianten, Favicons, App-Icons, Open-Graph-Bild, Brand Guidelines) liegt unter <code className="font-mono">/brand/</code> – z. B.{' '}
        <a href="/brand/guidelines.html" className="font-bold underline">
          Brand Guidelines
        </a>
        .
      </Notice>
      <BrandForm
        initial={{ logo, logoDark, favicon, ogImage }}
        siteHost={base.replace(/^https?:\/\//, '')}
        siteTitle={`${company.name} – Altspeiseöl-Ankauf & Abholung`}
        siteDescription="Ankauf und Abholung von gebrauchtem Speiseöl und pflanzlichen Fetten für Gastronomie und Gewerbe in Baden-Württemberg."
      />
    </>
  );
}
