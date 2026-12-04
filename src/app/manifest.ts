import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Öl-Kontor – Altspeiseöl-Ankauf & Abholung',
    short_name: 'Öl-Kontor',
    description: 'Ankauf und Abholung von gebrauchtem Speiseöl und pflanzlichen Fetten für Gastronomie und Gewerbe.',
    lang: 'de',
    start_url: '/',
    display: 'standalone',
    background_color: '#191919',
    theme_color: '#191919',
    icons: [
      { src: '/brand/android-chrome-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/android-chrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/brand/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
