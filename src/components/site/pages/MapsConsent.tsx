'use client';

import { useState } from 'react';
import { IconPin } from '@/components/ui/icons';

/** Erlaubt nur Google-Maps-Embed-URLs (https). */
export function isValidMapsEmbedUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' && (url.hostname === 'www.google.com' || url.hostname === 'maps.google.com') && url.pathname.startsWith('/maps/embed');
  } catch {
    return false;
  }
}

/**
 * Zwei-Klick-Lösung: Erst nach ausdrücklicher Zustimmung wird der Google-Maps-iframe geladen.
 * Vorher werden keine Daten an Google übertragen.
 */
export function MapsConsent({ embedUrl }: { embedUrl: string }) {
  const [loaded, setLoaded] = useState(false);
  if (!isValidMapsEmbedUrl(embedUrl)) return null;
  if (loaded) {
    return (
      <iframe
        src={embedUrl}
        title="Karte: Standort von Öl-Kontor"
        className="h-80 w-full border border-ink-300"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
    );
  }
  return (
    <div className="flex min-h-72 flex-col items-start justify-center gap-4 border border-ink-300 bg-ivory-200 p-6 sm:p-8">
      <span className="grid h-11 w-11 place-items-center bg-ink-950 text-gold-400">
        <IconPin width={22} height={22} />
      </span>
      <h3 className="text-xl">Karte von Google Maps</h3>
      <p className="max-w-lg text-[0.95rem] leading-relaxed text-ink-700">
        Wenn Sie die Karte laden, werden Daten (z. B. Ihre IP-Adresse) an Google übertragen. Informationen dazu finden Sie in unserer{' '}
        <a href="/datenschutz" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
          Datenschutzerklärung
        </a>
        .
      </p>
      <button type="button" className="btn btn-dark btn-sm" onClick={() => setLoaded(true)}>
        Karte einmalig laden
      </button>
    </div>
  );
}
