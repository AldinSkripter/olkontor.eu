'use client';

import './globals.css';

/** Letzter Fallback, wenn sogar das Root-Layout fehlschlägt. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="de">
      <body>
        <main className="on-dark grid min-h-screen place-items-center bg-ink-950 px-5 text-ivory-100">
          <div className="max-w-xl">
            <h1 className="text-4xl sm:text-5xl">
              Die Seite ist <span className="text-gold-400">vorübergehend nicht verfügbar.</span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-200">Bitte versuchen Sie es in wenigen Minuten erneut.</p>
            <button type="button" onClick={reset} className="btn btn-primary mt-8">
              Erneut versuchen
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
