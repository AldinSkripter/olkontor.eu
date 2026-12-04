'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconArrow, IconPhone } from '@/components/ui/icons';
import { PhoneLink } from './PhoneLink';

/** Dezente untere Leiste auf Mobilgeräten. Wird auf Formularseiten und bei geöffneter Tastatur ausgeblendet. */
export function MobileCtaBar({ phoneHref, callLabel, offerLabel }: { phoneHref: string; callLabel: string; offerLabel: string }) {
  const pathname = usePathname();
  const [typing, setTyping] = useState(false);
  // Die Leiste erscheint erst nach dem ersten Bildschirm: Dort stehen die gleichen Aktionen bereits im Hero (keine doppelten Buttons)
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) setTyping(true);
    };
    const onOut = () => setTyping(false);
    document.addEventListener('focusin', onIn);
    document.addEventListener('focusout', onOut);
    return () => {
      document.removeEventListener('focusin', onIn);
      document.removeEventListener('focusout', onOut);
    };
  }, []);

  // Auf der Landingpage springt der Button direkt zum Formular
  const offerHref = pathname.startsWith('/altspeiseoel-verkaufen') ? '#anfrage' : '/angebot-anfordern';
  if (pathname.startsWith('/angebot-anfordern') || pathname.startsWith('/admin') || typing || !scrolled) return null;
  return (
    <div
      className="on-dark fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-px border-t border-gold-500/40 bg-gold-500/30 md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <PhoneLink href={phoneHref} source="mobile-bar" className="flex min-h-14 items-center justify-center gap-2 bg-ink-950 px-3 text-[0.95rem] font-bold text-ivory-50 active:bg-ink-800">
        <IconPhone width={19} height={19} />
        {callLabel}
      </PhoneLink>
      <Link href={offerHref} className="flex min-h-14 items-center justify-center gap-2 bg-gold-500 px-3 text-[0.95rem] font-bold text-ink-950 active:bg-gold-300">
        {offerLabel}
        <IconArrow width={19} height={19} />
      </Link>
    </div>
  );
}
