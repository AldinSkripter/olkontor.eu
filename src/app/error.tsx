'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/** Fehlerseite innerhalb des Root-Layouts: bewusst ohne technische Details. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Nur in der Browser-Konsole, nicht im UI
    console.error(error.digest ?? error.message);
  }, [error]);
  return (
    <main className="on-dark grid min-h-screen place-items-center bg-ink-950 px-5 text-ivory-100">
      <div className="max-w-xl">
        <p className="eyebrow">Es ist ein Fehler aufgetreten</p>
        <h1 className="mt-5 text-4xl sm:text-5xl">
          Das hat leider <span className="text-gold-400">nicht geklappt.</span>
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-ink-200">
          Bitte versuchen Sie es erneut. Wenn das Problem bleibt, erreichen Sie uns telefonisch oder über das Kontaktformular.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={reset} className="btn btn-primary">
            Erneut versuchen
          </button>
          <Link href="/" className="btn btn-outline">
            Zur Startseite
          </Link>
        </div>
      </div>
    </main>
  );
}
