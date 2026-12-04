import Link from 'next/link';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { CONTENT, getContentForEdit, type ContentKey } from '@/lib/content';
import type { GroupDef } from '@/lib/content/types';
import { seoWarnings } from '@/lib/services/cms';
import { resolveMediaUrl } from '@/lib/media-url';
import { AdminForm, ACheckbox, AInput, ASelect, ATextarea, SubmitButton } from '@/components/admin/AdminForm';
import { Badge, Card, EmptyState, Flash, Notice, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { ItemShell } from '@/components/admin/cms/ItemShell';
import { MediaPicker } from '@/components/admin/cms/MediaPicker';
import { deleteRedirect, saveRedirect, saveSeo } from './actions';

export const metadata = { title: 'SEO' };

const TABS = [
  { id: 'seiten', label: 'Seiten' },
  { id: 'weiterleitungen', label: 'Weiterleitungen' },
  { id: 'hinweise', label: 'Hinweise' },
] as const;

type Redirect = { id: string; fromPath: string; toPath: string; code: number; enabled: boolean; hits: number };

function RedirectForm({ item, readOnly }: { item?: Redirect; readOnly?: boolean }) {
  return (
    <AdminForm action={saveRedirect} className="space-y-4" resetOnSuccess={!item}>
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <AInput name="fromPath" label="Alter Pfad" required defaultValue={item?.fromPath} placeholder="/alte-seite" hint="Ohne Domain, ohne Parameter." />
        <AInput name="toPath" label="Neues Ziel" required defaultValue={item?.toPath} placeholder="/neue-seite oder https://…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <ASelect
          name="code"
          label="Typ"
          defaultValue={String(item?.code ?? 301)}
          options={[
            { value: '301', label: '301 – dauerhaft (empfohlen)' },
            { value: '302', label: '302 – vorübergehend' },
          ]}
        />
        <ACheckbox name="enabled" label="Aktiv" defaultChecked={item ? item.enabled : true} className="sm:pt-6" />
      </div>
      {!readOnly && <SubmitButton>{item ? 'Speichern' : 'Weiterleitung anlegen'}</SubmitButton>}
    </AdminForm>
  );
}

export default async function SeoAdmin({ searchParams }: { searchParams: Promise<{ tab?: string; ok?: string; fehler?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.tab)?.id ?? 'seiten';
  const isAdmin = user.role === 'ADMIN';

  const seoGroups = (Object.entries(CONTENT) as [ContentKey, GroupDef][]).filter(([, g]) => 'metaTitle' in g.fields);
  const rows =
    tab === 'seiten'
      ? await Promise.all(
          seoGroups.map(async ([key, g]) => {
            const d = await getContentForEdit(key);
            const og = String(d.values.ogImage ?? '');
            const ogUrl = await resolveMediaUrl(og, 480);
            const media = og.startsWith('m:') ? await db.media.findUnique({ where: { id: og.slice(2) }, select: { alt: true } }) : null;
            return {
              key,
              label: g.label,
              path: g.path ?? '',
              title: String(d.values.metaTitle ?? ''),
              description: String(d.values.metaDescription ?? ''),
              og,
              ogUrl: ogUrl ?? '',
              ogAlt: media?.alt ?? '',
              noindex: d.values.noindex === true,
              hasDraft: d.hasDraft,
            };
          }),
        )
      : [];
  const titleCount = new Map<string, number>();
  for (const r of rows) titleCount.set(r.title.trim().toLowerCase(), (titleCount.get(r.title.trim().toLowerCase()) ?? 0) + 1);

  const redirects = tab === 'weiterleitungen' ? await db.redirect.findMany({ orderBy: { createdAt: 'desc' } }) : [];

  return (
    <>
      <PageHeader title="SEO" description="Titel, Beschreibungen und Weiterleitungen für Suchmaschinen." />
      <Flash ok={sp.ok} error={sp.fehler} />
      <nav aria-label="Bereiche" className="mb-5 flex gap-1 border-b border-ink-200">
        {TABS.map((t) => (
          <Link key={t.id} href={`/admin/seo?tab=${t.id}`} aria-current={t.id === tab ? 'page' : undefined} className={`-mb-px border-b-2 px-4 py-2 text-sm font-bold ${t.id === tab ? 'border-gold-500 text-ink-950' : 'border-transparent text-ink-600 hover:text-ink-950'}`}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === 'seiten' && (
        <Card title={`Seiten (${rows.length})`} pad={false}>
          <ul>
            {rows.map((r) => {
              const warnings = seoWarnings(r.title, r.description);
              if ((titleCount.get(r.title.trim().toLowerCase()) ?? 0) > 1 && r.title.trim()) warnings.push('Titel doppelt vergeben');
              return (
                <ItemShell
                  key={r.key}
                  title={r.label}
                  subtitle={
                    <>
                      {r.path || '–'} · {r.title.length} Z. Titel · {r.description.length} Z. Beschreibung
                    </>
                  }
                  hidden={{ key: r.key }}
                  badges={
                    <>
                      {r.noindex && <Badge tone="red">noindex</Badge>}
                      {r.hasDraft && <Badge tone="gold">Entwurf</Badge>}
                      {warnings.length > 0 ? <Badge tone="gold">{warnings.length} Hinweis{warnings.length > 1 ? 'e' : ''}</Badge> : <Badge tone="dark">OK</Badge>}
                    </>
                  }
                >
                  {warnings.length > 0 && (
                    <Notice tone="warn">
                      <ul className="list-disc pl-5">
                        {warnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </Notice>
                  )}
                  {r.hasDraft && <Notice>Diese Seite hat unveröffentlichte Inhalts-Änderungen. Beim Speichern hier werden sie mitveröffentlicht.</Notice>}
                  <AdminForm action={saveSeo} className="space-y-4">
                    <input type="hidden" name="key" value={r.key} />
                    <AInput name="metaTitle" label="SEO-Titel" defaultValue={r.title} hint="Empfohlen: 30–60 Zeichen, Hauptbegriff nach vorn." />
                    <ATextarea name="metaDescription" label="SEO-Beschreibung" rows={3} defaultValue={r.description} hint="Empfohlen: 70–160 Zeichen, mit Handlungsaufforderung." />
                    <MediaPicker name="ogImage" label="Open-Graph-Bild (Social Sharing)" value={r.og} preview={r.ogUrl ? { url: r.ogUrl, alt: r.ogAlt } : undefined} help="Leer = Standardbild der Marke (1200 × 630 px empfohlen)." />
                    <ACheckbox name="noindex" label="Von Suchmaschinen ausschließen (noindex)" defaultChecked={r.noindex} />
                    <div className="flex flex-wrap items-center gap-3">
                      <SubmitButton>Speichern &amp; veröffentlichen</SubmitButton>
                      <Link href={`/admin/inhalte/${encodeURIComponent(r.key)}`} className="text-sm font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
                        Gesamten Seiteninhalt bearbeiten
                      </Link>
                    </div>
                  </AdminForm>
                </ItemShell>
              );
            })}
          </ul>
        </Card>
      )}

      {tab === 'weiterleitungen' && (
        <>
          {!isAdmin && <Notice>Weiterleitungen können nur von Administratoren geändert werden.</Notice>}
          {isAdmin && (
            <Card title="Neue Weiterleitung" className="mb-5">
              <RedirectForm />
            </Card>
          )}
          <Card title={`Weiterleitungen (${redirects.length})`} pad={false}>
            {redirects.length === 0 ? (
              <EmptyState title="Noch keine Weiterleitungen" text="Legen Sie eine an, wenn sich eine URL ändert, damit Besucher und Suchmaschinen nicht ins Leere laufen." />
            ) : (
              <ul>
                {redirects.map((r) => (
                  <ItemShell
                    key={r.id}
                    title={`${r.fromPath} → ${r.toPath}`}
                    subtitle={`${r.hits} Treffer`}
                    badges={
                      <>
                        <Badge>{r.code}</Badge>
                        {r.enabled ? <Badge tone="dark">Aktiv</Badge> : <Badge>Inaktiv</Badge>}
                      </>
                    }
                    hidden={{ id: r.id }}
                  >
                    <RedirectForm item={r} readOnly={!isAdmin} />
                    {isAdmin && (
                      <div className="mt-4 border-t border-ink-200 pt-4">
                        <ConfirmButton action={deleteRedirect} hidden={{ id: r.id }} danger className="btn btn-outline btn-sm hover:!bg-danger-600 hover:!text-white" title="Weiterleitung löschen?" text={`${r.fromPath} wird nicht mehr weitergeleitet.`} confirmLabel="Löschen">
                          Löschen
                        </ConfirmButton>
                      </div>
                    )}
                  </ItemShell>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {tab === 'hinweise' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Sitemap &amp; robots.txt">
            <p className="text-sm">
              Die <a href="/sitemap.xml" target="_blank" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">XML-Sitemap</a> und die <a href="/robots.txt" target="_blank" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">robots.txt</a> werden automatisch erzeugt. Seiten mit „noindex“, nicht bestätigte Einsatzgebiete und der Admin-Bereich erscheinen dort nicht.
            </p>
          </Card>
          <Card title="Google Search Console &amp; Bing">
            <p className="text-sm">
              Verifizierungs-Codes tragen Sie unter <Link href="/admin/einstellungen" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">Einstellungen → Lokales SEO &amp; Google</Link> ein. Danach die Sitemap-Adresse <code className="text-xs">/sitemap.xml</code> in der jeweiligen Konsole einreichen.
            </p>
          </Card>
          <Card title="Empfehlungen">
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>Jede Seite braucht einen eigenen Titel (30–60 Zeichen) und eine eigene Beschreibung (70–160 Zeichen).</li>
              <li>Lokale Landingpages nur für bestätigte Gebiete und mit eigenem Inhalt veröffentlichen.</li>
              <li>Bei geänderten URLs eine 301-Weiterleitung anlegen.</li>
              <li>Bilder mit Alt-Text versehen (Medien).</li>
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
