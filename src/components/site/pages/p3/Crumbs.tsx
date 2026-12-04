import Link from 'next/link';

/** Brotkrumen für gestaltete Kopfbereiche (hell oder dunkel). Das zugehörige JSON-LD setzt die Seite selbst. */
export function Crumbs({ crumbs, tone = 'dark', className = '' }: { crumbs: { name: string; path: string }[]; tone?: 'dark' | 'light'; className?: string }) {
  const base = tone === 'dark' ? 'text-ink-300' : 'text-ink-600';
  const cur = tone === 'dark' ? 'text-ivory-100' : 'text-ink-950';
  const hov = tone === 'dark' ? 'hover:text-gold-300' : 'hover:text-gold-700';
  return (
    <nav aria-label="Brotkrumen" className={`text-sm ${base} ${className}`}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => (
          <li key={c.path} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page" className={cur}>
                {c.name}
              </span>
            ) : (
              <Link href={c.path} className={hov}>
                {c.name}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
