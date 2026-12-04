import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { findMediaUsage } from '@/lib/media/usage';
import { AdminForm, AInput, SubmitButton } from '@/components/admin/AdminForm';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { Card, DefList, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { saveMediaAlt, deleteMedia } from '../actions';

export const metadata = { title: 'Medium' };

const fmtSize = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default async function MediaDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const m = await db.media.findUnique({ where: { id } });
  if (!m) notFound();
  const usage = await findMediaUsage(m.id);
  const preview = m.kind === 'image' ? `/media/${m.fileBase}-${[...m.variants].sort((a, b) => a - b).find((v) => v >= 960) ?? m.variants[m.variants.length - 1] ?? ''}.webp` : null;
  const origUrl = `/media/${m.fileBase}.${m.ext}`;

  return (
    <>
      <PageHeader title={m.originalName} back={{ href: '/admin/medien', label: 'Medienbibliothek' }} />
      <Flash ok={sp.ok} error={sp.fehler} />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card pad={false}>
          <div className="grid min-h-64 place-items-center bg-ivory-200 p-4">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt={m.alt ?? ''} className="max-h-[32rem] w-auto max-w-full" />
            ) : (
              <a href={origUrl} target="_blank" className="btn btn-outline">
                PDF öffnen
              </a>
            )}
          </div>
        </Card>
        <div className="space-y-5">
          <Card title="Alt-Text">
            {m.kind === 'image' && !m.alt && <Notice tone="warn">Alt-Text fehlt. Beschreiben Sie kurz, was zu sehen ist (für Screenreader und Suchmaschinen).</Notice>}
            <AdminForm action={saveMediaAlt}>
              <input type="hidden" name="id" value={m.id} />
              <AInput name="alt" label="Beschreibung des Bildes" defaultValue={m.alt} hint="Kurz und sachlich, z. B. „Sammelfass für Altspeiseöl neben einer Fritteuse“. Leer lassen nur bei rein dekorativen Bildern." />
              <SubmitButton>Alt-Text speichern</SubmitButton>
            </AdminForm>
          </Card>
          <Card title="Details">
            <DefList
              rows={[
                ['Typ', m.mime],
                ['Größe', fmtSize(m.size)],
                ['Abmessungen', m.width ? `${m.width} × ${m.height} px` : null],
                ['Varianten', m.variants.length ? m.variants.map((v) => `${v} px`).join(', ') + ' (WebP)' : null],
                ['Hochgeladen', m.createdAt.toLocaleString('de-DE')],
                ['Adresse', <code key="u" className="break-all text-xs">{origUrl}</code>],
              ]}
            />
          </Card>
          <Card title="Verwendung">
            {usage.length === 0 ? (
              <p className="text-sm text-ink-600">Dieses Medium wird aktuell in keinem Inhalt verwendet.</p>
            ) : (
              <ul className="list-disc pl-5 text-sm">
                {usage.map((u, i) => (
                  <li key={i}>
                    {u.label} {u.draft ? '(Entwurf)' : '(veröffentlicht)'}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          {user.role === 'ADMIN' && (
            <Card title="Löschen">
              <p className="mb-3 text-sm text-ink-700">Entfernt die Datei dauerhaft{usage.length ? ` und aus ${usage.length} Inhalt(en)` : ''}.</p>
              <ConfirmButton
                action={deleteMedia}
                hidden={{ id: m.id }}
                danger
                className="btn btn-danger btn-sm"
                title="Medium löschen?"
                text={usage.length ? `Dieses Medium wird in ${usage.length} Inhalt(en) verwendet (${usage.map((u) => u.label).join(', ')}). Die Bildzuordnung wird dort entfernt. Dies kann nicht rückgängig gemacht werden.` : 'Die Datei wird dauerhaft gelöscht.'}
                confirmLabel="Endgültig löschen"
              >
                Medium löschen
              </ConfirmButton>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
