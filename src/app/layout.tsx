import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { getBaseUrl } from '@/lib/seo';
import { getCompany } from '@/lib/settings';
import { getBrandAssets } from '@/lib/brand-assets';
import './globals.css';

const bricolage = localFont({
  src: './fonts/bricolage.woff2',
  variable: '--font-bricolage',
  weight: '200 800',
  display: 'swap',
});
const hanken = localFont({
  src: './fonts/hanken.woff2',
  variable: '--font-hanken',
  weight: '100 900',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#191919',
  // Die Website ist bewusst hell gestaltet (Anthrazit/Elfenbein/Gold). Sie meldet aber „light dark“: Browser mit erzwungenem Dunkelmodus
  // (Chrome Auto-Dark, Samsung Internet, MIUI u. a.) fassen Seiten, die den Dunkelmodus selbst behandeln, nicht an – das Aussehen bleibt unverändert.
  // Die Seite erzwingt per CSS (siehe globals.css) in jedem Fall das helle Schema.
  colorScheme: 'light dark',
};

export async function generateMetadata(): Promise<Metadata> {
  const [base, company, brand] = await Promise.all([getBaseUrl(), getCompany(), getBrandAssets()]);
  const verification: Metadata['verification'] = {};
  if (company.googleVerification) verification.google = company.googleVerification;
  if (company.bingVerification) verification.other = { 'msvalidate.01': company.bingVerification };
  return {
    metadataBase: new URL(base),
    applicationName: company.name,
    title: { default: `${company.name} – Altspeiseöl-Ankauf & Abholung`, template: `%s | ${company.name}` },
    description: 'Ankauf und Abholung von gebrauchtem Speiseöl und pflanzlichen Fetten für Gastronomie und Gewerbe in Baden-Württemberg.',
    // Eigenes Favicon aus dem Admin (Marke) – sonst die mitgelieferten Dateien aus dem Logo
    icons: brand.favicon
      ? { icon: [{ url: brand.favicon, type: 'image/webp' }], apple: brand.appleIcon ?? brand.favicon }
      : {
          icon: [
            { url: '/brand/favicon.svg', type: 'image/svg+xml' },
            { url: '/favicon.ico', sizes: 'any' },
          ],
          apple: '/brand/apple-touch-icon.png',
        },
    manifest: '/manifest.webmanifest',
    formatDetection: { telephone: false },
    verification,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={`${bricolage.variable} ${hanken.variable}`}>
      <body>
        <noscript>
          <style>{'.reveal{opacity:1!important;transform:none!important}'}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
