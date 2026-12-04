import type { ReactNode } from 'react';
import { ConfirmButton } from '@/components/admin/ConfirmButton';

/**
 * Einklappbarer Listeneintrag mit Bearbeiten-Formular (children) sowie Schaltflächen für Reihenfolge und Löschen.
 * `move`/`del` sind Server Actions, die `hidden` (z. B. id, model) per FormData erhalten.
 */
export function ItemShell({
  title,
  subtitle,
  badges,
  hidden,
  move,
  del,
  first,
  last,
  deleteText,
  children,
  open,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  badges?: ReactNode;
  hidden: Record<string, string>;
  move?: (fd: FormData) => void | Promise<void>;
  del?: (fd: FormData) => void | Promise<void>;
  first?: boolean;
  last?: boolean;
  deleteText?: string;
  children: ReactNode;
  open?: boolean;
}) {
  const hiddenInputs = Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);
  return (
    <li className="border-b border-ink-100 last:border-0">
      <details open={open} className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-3 hover:bg-ivory-50 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="text-gold-700 transition-transform group-open:rotate-90">
            ▸
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{title}</span>
            {subtitle && <span className="block truncate text-xs text-ink-600">{subtitle}</span>}
          </span>
          <span className="flex flex-wrap gap-1.5">{badges}</span>
        </summary>
        <div className="border-t border-ink-100 bg-ivory-50 px-4 py-4">
          {children}
          {(move || del) && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-200 pt-4">
              {move && (
                <>
                  <form action={move}>
                    {hiddenInputs}
                    <input type="hidden" name="dir" value="up" />
                    <button className="btn btn-outline btn-sm" disabled={first} aria-label="Nach oben verschieben">
                      ↑ Nach oben
                    </button>
                  </form>
                  <form action={move}>
                    {hiddenInputs}
                    <input type="hidden" name="dir" value="down" />
                    <button className="btn btn-outline btn-sm" disabled={last} aria-label="Nach unten verschieben">
                      ↓ Nach unten
                    </button>
                  </form>
                </>
              )}
              {del && (
                <ConfirmButton action={del} hidden={hidden} danger className="btn btn-outline btn-sm ml-auto hover:!bg-danger-600 hover:!text-white" title="Eintrag löschen?" text={deleteText ?? 'Der Eintrag wird dauerhaft gelöscht.'} confirmLabel="Löschen">
                  Löschen
                </ConfirmButton>
              )}
            </div>
          )}
        </div>
      </details>
    </li>
  );
}
