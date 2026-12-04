import { Fragment, type ReactNode } from 'react';
import type { LegalBlock } from '@/lib/legal/types';

function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>,
  );
}

function lines(s: string): ReactNode[] {
  return s.split('\n').map((l, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {inline(l)}
    </Fragment>
  ));
}

/** Rendert generierte Rechtstext-Bausteine (React-Elemente, kein HTML-String → XSS-sicher). */
export function LegalDoc({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <div className="prose-ok">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'h2':
            return (
              <h2 key={i} id={b.id} className="scroll-mt-28">
                {b.text}
              </h2>
            );
          case 'h3':
            return <h3 key={i}>{b.text}</h3>;
          case 'p':
            return <p key={i}>{lines(b.text)}</p>;
          case 'ul':
            return (
              <ul key={i}>
                {b.items.map((it, j) => (
                  <li key={j}>{inline(it)}</li>
                ))}
              </ul>
            );
          case 'dl':
            return (
              <dl key={i} className="mb-4 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-1">
                {b.rows.map((r) => (
                  <Fragment key={r.label}>
                    <dt className="font-semibold">{r.label}</dt>
                    <dd>{r.href ? <a href={r.href}>{r.value}</a> : r.value}</dd>
                  </Fragment>
                ))}
              </dl>
            );
        }
      })}
    </div>
  );
}
