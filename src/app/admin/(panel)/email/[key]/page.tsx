import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/session';
import { resolveTemplate } from '@/lib/email/send';
import { EMAIL_TEMPLATE_BY_KEY, PLACEHOLDER_HELP, type EmailTemplateKey } from '@/lib/email/templates';
import { Card, Flash, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { TemplateEditor } from '@/components/admin/system/TemplateEditor';
import { resetTemplateAction } from '../actions';

export default async function EditTemplatePage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  await requireAdmin();
  const { key } = await params;
  const sp = await searchParams;
  const def = EMAIL_TEMPLATE_BY_KEY.get(key as EmailTemplateKey);
  if (!def) notFound();
  const tpl = await resolveTemplate(def.key);
  const allowed = [...new Set([...def.placeholders, 'firma', 'telefon', 'email_firma'])];
  return (
    <>
      <PageHeader
        title={def.name}
        description={def.description}
        back={{ href: '/admin/email', label: 'Alle Vorlagen' }}
        actions={
          <ConfirmButton action={resetTemplateAction} hidden={{ key: def.key }} title="Auf Standardtext zurücksetzen?" text="Ihre Änderungen an dieser Vorlage gehen verloren." confirmLabel="Zurücksetzen" danger>
            Auf Standard zurücksetzen
          </ConfirmButton>
        }
      />
      <Flash ok={sp.ok} error={sp.fehler} />
      <div className="mb-6">
        <TemplateEditor keyName={def.key} initialSubject={tpl.subject} initialBody={tpl.body} enabled={tpl.enabled} locked={!!def.locked} />
      </div>
      <Card title="Verfügbare Platzhalter">
        <dl className="grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">
          {allowed.map((p) => (
            <div key={p} className="flex gap-3">
              <dt><code className="rounded-sm bg-ivory-200 px-1.5 py-0.5 text-xs">{`{{${p}}}`}</code></dt>
              <dd className="text-ink-700">{PLACEHOLDER_HELP[p] ?? ''}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
