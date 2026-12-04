import type { ReactNode } from 'react';
import Link from 'next/link';
import { IconAlert, IconCheck, IconInfo } from '@/components/ui/icons';

export function PageHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-sm font-semibold text-ink-600 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-ink-950">
            ← {back.label}
          </Link>
        )}
        <h1 className="a-h1">{title}</h1>
        {description && <p className="mt-1.5 max-w-3xl text-sm text-ink-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = '', pad = true }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`a-card ${className}`}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
          {title && <h2 className="font-display text-base font-bold">{title}</h2>}
          {actions}
        </header>
      )}
      <div className={pad ? 'a-card-pad' : ''}>{children}</div>
    </section>
  );
}

const TONE: Record<string, string> = { gold: 'a-badge-gold', dark: 'a-badge-dark', red: 'a-badge-red', blue: 'a-badge-blue', neutral: '' };
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'gold' | 'dark' | 'red' | 'blue' | 'neutral' }) {
  return <span className={`a-badge ${TONE[tone]}`}>{children}</span>;
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-ivory-200 text-gold-700">
        <IconInfo width={24} height={24} />
      </span>
      <p className="font-display text-lg font-bold">{title}</p>
      {text && <p className="mt-1 max-w-md text-sm text-ink-600">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Hinweis-Banner aus Query-Parametern (?ok=… / ?fehler=…) */
export function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return error ? (
    <div role="alert" className="mb-5 flex gap-3 border-l-4 border-danger-600 bg-danger-100 p-3 text-sm font-semibold text-danger-600">
      <IconAlert width={20} height={20} className="mt-0.5 shrink-0" /> {error}
    </div>
  ) : (
    <div role="status" className="mb-5 flex gap-3 border-l-4 border-gold-500 bg-gold-50 p-3 text-sm font-semibold">
      <IconCheck width={20} height={20} className="mt-0.5 shrink-0 text-gold-700" /> {ok}
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn'; children: ReactNode }) {
  return (
    <div className={`mb-5 flex gap-3 border-l-4 p-3 text-sm ${tone === 'warn' ? 'border-gold-600 bg-gold-50' : 'border-info-600 bg-[#eef4fa]'}`}>
      {tone === 'warn' ? <IconAlert width={20} height={20} className="mt-0.5 shrink-0 text-gold-700" /> : <IconInfo width={20} height={20} className="mt-0.5 shrink-0 text-info-600" />}
      <div>{children}</div>
    </div>
  );
}

export function Pagination({ page, pages, baseHref, params }: { page: number; pages: number; baseHref: string; params?: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params ?? {})) if (v) sp.set(k, v);
    sp.set('seite', String(p));
    return `${baseHref}?${sp}`;
  };
  return (
    <nav aria-label="Seiten" className="flex items-center justify-between border-t border-ink-100 px-4 py-3 text-sm">
      <span className="text-ink-600">
        Seite {page} von {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="btn btn-outline btn-sm">
            Zurück
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="btn btn-outline btn-sm">
            Weiter
          </Link>
        )}
      </div>
    </nav>
  );
}

export function DefList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[11rem_1fr]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-xs font-bold uppercase tracking-wider text-ink-600 sm:pt-0.5">{k}</dt>
          <dd className="min-w-0 break-words text-sm">{v || <span className="text-ink-400">–</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
