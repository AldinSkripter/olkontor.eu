'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconClose, IconMenu, IconPhone } from '@/components/ui/icons';
import { PhoneLink } from './PhoneLink';

type Item = { label: string; href: string };

export function NavLinks({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Hauptnavigation" className="hidden xl:block">
      <ul className="flex items-center gap-1 xl:gap-2">
        {items.map((it) => {
          const active = it.href === '/' ? pathname === '/' : pathname === it.href || pathname.startsWith(it.href + '/');
          return (
            <li key={it.href + it.label}>
              <Link
                href={it.href}
                aria-current={active ? 'page' : undefined}
                className={`relative block whitespace-nowrap px-3 py-2 text-[0.95rem] font-semibold transition-colors hover:text-gold-300 ${active ? 'text-gold-300' : 'text-ivory-100'} after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:origin-left after:bg-gold-500 after:transition-transform ${active ? 'after:scale-x-100' : 'after:scale-x-0 hover:after:scale-x-100'}`}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function MobileMenu({
  items,
  ctaLabel,
  phone,
  phoneHref,
}: {
  items: Item[];
  ctaLabel: string;
  phone: string;
  phoneHref: string;
}) {
  const [openFor, setOpenFor] = useState<string | null>(null);
  const pathname = usePathname();
  // Das Menü gilt nur für die Seite als offen, auf der es geöffnet wurde – Seitenwechsel schließt es ohne Effekt
  const open = openFor === pathname;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenFor((cur) => ((typeof v === 'function' ? v(cur === pathname) : v) ? pathname : null));
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Hintergrund-Scrollen sperren, Escape + Fokusfalle
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const focusable = () =>
      Array.from(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []).filter((el) => el.offsetParent !== null);
    focusable()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenFor(null);
        buttonRef.current?.focus();
      }
      if (e.key === 'Tab') {
        const els = focusable();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const mq = window.matchMedia("(min-width: 1280px)");
    const onMq = () => mq.matches && setOpenFor(null);
    mq.addEventListener('change', onMq);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [open]);

  return (
    <div className="xl:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? 'Menü schließen' : 'Menü öffnen'}
        onClick={() => setOpen((o) => !o)}
        className="grid h-11 w-11 place-items-center rounded-sm border border-white/25 text-ivory-100 transition-colors hover:border-gold-300 hover:text-gold-300"
      >
        {open ? <IconClose width={22} height={22} /> : <IconMenu width={22} height={22} />}
      </button>

      {open && (
        <div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Menü"
          className="on-dark fixed inset-x-0 bottom-0 top-[var(--header-h)] z-40 flex flex-col overflow-y-auto bg-ink-950 px-5 pb-8 pt-4 text-ivory-100"
        >
          <nav aria-label="Mobile Navigation">
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {items.map((it, i) => (
                <li key={it.href + it.label}>
                  <Link
                    href={it.href}
                    className="flex items-baseline gap-4 py-4 font-display text-2xl font-bold tracking-tight hover:text-gold-300"
                    onClick={() => setOpen(false)}
                  >
                    <span className="num-tabular w-6 text-sm font-semibold text-gold-500">{String(i + 1).padStart(2, '0')}</span>
                    {it.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-8 grid gap-3">
            <Link href="/angebot-anfordern" className="btn btn-primary w-full" onClick={() => setOpen(false)}>
              {ctaLabel}
            </Link>
            <PhoneLink href={phoneHref} className="btn btn-outline w-full">
              <IconPhone width={20} height={20} />
              {phone}
            </PhoneLink>
          </div>
        </div>
      )}
    </div>
  );
}
