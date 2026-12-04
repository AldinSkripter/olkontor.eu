import 'server-only';
import { draftMode } from 'next/headers';
import { db } from '@/lib/db';
import { Prisma } from '@/generated/prisma/client';
import { cached, invalidate } from '@/lib/cache';
import { CONTENT, type ContentKey, type ContentValues } from './registry';
import { defaultsOf, type FieldDef, type GroupDef } from './types';

export { CONTENT, type ContentKey, type ContentValues } from './registry';

type Entry = { draft: Record<string, unknown> | null; published: Record<string, unknown> | null; hasDraft: boolean };

async function allEntries(): Promise<Map<string, Entry>> {
  return cached('content:all', 8_000, async () => {
    const rows = await db.contentEntry.findMany();
    return new Map(
      rows.map((r) => [
        r.key,
        { draft: r.draft as Entry['draft'], published: r.published as Entry['published'], hasDraft: r.hasDraft },
      ]),
    );
  });
}

function mergeValues(group: GroupDef, overrides: Record<string, unknown> | null | undefined) {
  const base = defaultsOf(group);
  if (!overrides) return base;
  for (const [k, f] of Object.entries(group.fields)) {
    const v = overrides[k];
    if (v === undefined || v === null) continue;
    if (!isValidValue(f, v)) continue;
    base[k] = v;
  }
  return base;
}

function isValidValue(f: FieldDef, v: unknown): boolean {
  if (f.type === 'items') return Array.isArray(v);
  if (f.type === 'bool') return typeof v === 'boolean';
  return typeof v === 'string';
}

/** Liefert die Werte einer Inhaltsgruppe: veröffentlicht (oder Entwurf im Vorschau-Modus), sonst Standardtexte. */
export async function getContent<K extends ContentKey>(key: K): Promise<ContentValues<K>> {
  const group = CONTENT[key] as GroupDef;
  const entries = await allEntries();
  const e = entries.get(key);
  let preview = false;
  try {
    preview = (await draftMode()).isEnabled;
  } catch {
    /* außerhalb eines Requests */
  }
  const src = preview && e?.draft ? e.draft : e?.published;
  return mergeValues(group, src) as ContentValues<K>;
}

/** Für den Admin: Entwurf (falls vorhanden) bzw. veröffentlichte Werte bzw. Standardwerte. */
export async function getContentForEdit(key: ContentKey) {
  const group = CONTENT[key] as GroupDef;
  const row = await db.contentEntry.findUnique({ where: { key } });
  const draft = (row?.draft as Record<string, unknown> | null) ?? null;
  const published = (row?.published as Record<string, unknown> | null) ?? null;
  return {
    values: mergeValues(group, row?.hasDraft && draft ? draft : published),
    hasDraft: !!row?.hasDraft,
    isPublished: !!row?.published,
    publishedAt: row?.publishedAt ?? null,
    updatedAt: row?.updatedAt ?? null,
  };
}

function diffFromDefaults(group: GroupDef, values: Record<string, unknown>) {
  const d = defaultsOf(group);
  const out: Record<string, unknown> = {};
  for (const [k, f] of Object.entries(group.fields)) {
    if (!(k in values)) continue;
    if (!isValidValue(f, values[k])) continue;
    if (JSON.stringify(values[k]) !== JSON.stringify(d[k])) out[k] = values[k];
  }
  return out;
}

export async function saveContentDraft(key: ContentKey, values: Record<string, unknown>, userEmail?: string) {
  const group = CONTENT[key] as GroupDef;
  const draft = diffFromDefaults(group, values);
  await db.contentEntry.upsert({
    where: { key },
    create: { key, draft: draft as never, hasDraft: true, updatedBy: userEmail },
    update: { draft: draft as never, hasDraft: true, updatedBy: userEmail },
  });
  invalidate('content:');
}

export async function publishContent(key: ContentKey, userEmail?: string) {
  const row = await db.contentEntry.findUnique({ where: { key } });
  if (!row) return;
  const next = row.hasDraft ? row.draft : row.published;
  await db.contentEntry.update({
    where: { key },
    data: { published: (next ?? {}) as never, draft: Prisma.DbNull, hasDraft: false, publishedAt: new Date(), updatedBy: userEmail },
  });
  invalidate('content:');
}

export async function discardContentDraft(key: ContentKey) {
  await db.contentEntry.updateMany({ where: { key }, data: { hasDraft: false } });
  invalidate('content:');
}

export async function resetContentToDefault(key: ContentKey) {
  await db.contentEntry.deleteMany({ where: { key } });
  invalidate('content:');
}

export async function contentStatuses(): Promise<Map<string, { hasDraft: boolean; isPublished: boolean }>> {
  const rows = await db.contentEntry.findMany({ select: { key: true, hasDraft: true, published: true } });
  return new Map(rows.map((r) => [r.key, { hasDraft: r.hasDraft, isPublished: r.published !== null }]));
}
