'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconClose, IconMenu } from '@/components/ui/icons';
import { logoutAction } from '@/app/admin/(auth)/actions';

export type NavGroup = { title: string; items: { label: string; href: string; badge?: number }[] };

function NavList({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Administration" className="flex-1 overflow-y-auto px-3 py-3">
      {groups.map((g) => (
        <div key={g.title} className="mb-3">
          <p className="px-3 pb-1.5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-ink-400">{g.title}</p>
          <ul>
            {g.items.map((it) => {
              const active = it.href === '/admin' ? pathname === '/admin' : pathname === it.href || pathname.startsWith(it.href + '/');
              return (
                <li key={it.href}>
                  <Link
                    href={it.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center justify-between gap-2 rounded-sm px-3 py-1.5 text-sm font-semibold transition-colors ${active ? 'bg-gold-500 text-ink-950' : 'text-ink-200 hover:bg-white/10 hover:text-white'}`}
                  >
                    {it.label}
                    {!!it.badge && (
                      <span className={`num-tabular min-w-5 rounded-full px-1.5 text-center text-xs font-bold ${active ? 'bg-ink-950 text-gold-300' : 'bg-gold-500 text-ink-950'}`}>{it.badge}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <form action={logoutAction} className="px-0">
        <button type="submit" className="w-full rounded-sm px-3 py-2 text-left text-sm font-semibold text-ink-200 hover:bg-white/10 hover:text-white">
          Abmelden
        </button>
      </form>
    </nav>
  );
}

export function AdminSidebar({ groups, userName, userEmail }: { groups: NavGroup[]; userName: string; userEmail: string }) {
  const [openFor, setOpenFor] = useState<string | null>(null);
  const pathname = usePathname();
  const open = openFor === pathname;
  const setOpen = (v: boolean) => setOpenFor(v ? pathname : null);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenFor(null);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const brand = (
    <Link href="/admin" className="flex items-center gap-3 px-5 py-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-horizontal-dark.svg" alt="Öl-Kontor" className="h-9 w-auto" />
    </Link>
  );
  const user = (
    <div className="border-t border-white/10 px-5 py-4 text-xs text-ink-300">
      <p className="truncate font-bold text-ivory-100">{userName}</p>
      <p className="truncate">{userEmail}</p>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="on-dark fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink-950 lg:flex">
        <div className="h-1 bg-gold-500" aria-hidden="true" />
        {brand}
        <NavList groups={groups} />
        {user}
      </aside>

      {/* Mobil: obere Leiste + Drawer */}
      <div className="on-dark sticky top-0 z-30 flex h-14 items-center justify-between bg-ink-950 px-4 lg:hidden">
        <Link href="/admin" aria-label="Dashboard">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal-dark.svg" alt="Öl-Kontor" className="h-8 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Menü öffnen"
          aria-expanded={open}
          aria-controls="admin-drawer"
          className="grid h-10 w-10 place-items-center rounded-sm border border-white/25 text-ivory-100"
        >
          <IconMenu width={20} height={20} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <button type="button" aria-label="Menü schließen" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div id="admin-drawer" className="on-dark absolute inset-y-0 left-0 flex w-[19rem] max-w-[88vw] flex-col bg-ink-950">
            <div className="flex items-center justify-between">
              {brand}
              <button type="button" onClick={() => setOpen(false)} aria-label="Menü schließen" className="mr-3 grid h-10 w-10 place-items-center text-ivory-100">
                <IconClose width={22} height={22} />
              </button>
            </div>
            <NavList groups={groups} onNavigate={() => setOpen(false)} />
            {user}
          </div>
        </div>
      )}
    </>
  );
}
