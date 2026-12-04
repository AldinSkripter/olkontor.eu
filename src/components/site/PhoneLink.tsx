'use client';

import type { ReactNode } from 'react';

/** Telefon-Link mit anonymer Zählung des Klicks (kein Cookie, keine Kennung). Marketing-Ereignisse hängen sich per Event ein. */
export function PhoneLink({ href, children, className, source = 'link' }: { href: string; children: ReactNode; className?: string; source?: string }) {
  return (
    <a
      href={href}
      className={className}
      data-source={source}
      onClick={() => {
        try {
          fetch('/api/track', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'phone_click', path: window.location.pathname }),
            keepalive: true,
          }).catch(() => undefined);
          window.dispatchEvent(new CustomEvent('ok:track', { detail: { name: 'phone_click' } }));
        } catch {
          /* Tracking darf den Anruf nie verhindern */
        }
      }}
    >
      {children}
    </a>
  );
}
