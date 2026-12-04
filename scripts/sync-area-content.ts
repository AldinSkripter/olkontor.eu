/**
 * Schreibt die Standard-Ortstexte aus prisma/seed-data/areas.ts in bestehende Einsatzgebiete,
 * deren Inhalt der Inhaber noch NICHT bearbeitet hat (body leer). Flags (confirmed/landingEnabled)
 * werden nie verändert; fehlende Gebiete werden angelegt (unbestätigt).
 *
 *   npm run areas:sync     (bzw. npx tsx scripts/sync-area-content.ts)
 */
import { createScriptClient } from './lib/prisma';
import { AREAS } from '../prisma/seed-data/areas';

const db = createScriptClient();

async function main() {
  let updated = 0;
  let created = 0;
  for (const [i, a] of AREAS.entries()) {
    const existing = await db.serviceArea.findUnique({ where: { slug: a.slug } });
    if (!existing) {
      await db.serviceArea.create({ data: { ...a, sortOrder: i } });
      created++;
      continue;
    }
    if (existing.body?.trim() || !a.body) continue; // vom Inhaber bearbeitet oder kein Standardtext
    await db.serviceArea.update({
      where: { id: existing.id },
      data: { headline: a.headline, intro: a.intro, body: a.body, seoTitle: a.seoTitle, seoDescription: a.seoDescription },
    });
    updated++;
  }
  console.log(`Gebiete: ${created} angelegt, ${updated} mit Standardtext befüllt.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
