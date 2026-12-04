/**
 * Legt Standard-Stammdaten an (Leistungen, Zielgruppen, Ölarten, FAQ, Einsatzgebiete).
 * Idempotent: bereits vorhandene Daten werden nie überschrieben.
 * Aufruf: npm run db:seed
 */
import { createScriptClient } from '../scripts/lib/prisma';
import { FAQS, OIL_TYPES, SERVICES, TARGET_GROUPS } from './seed-data/base';
import { AREAS } from './seed-data/areas';

const db = createScriptClient();

async function main() {
  if ((await db.service.count()) === 0) {
    await db.service.createMany({ data: SERVICES.map((s, i) => ({ ...s, sortOrder: i })) });
    console.log(`Leistungen angelegt: ${SERVICES.length}`);
  }
  if ((await db.targetGroup.count()) === 0) {
    await db.targetGroup.createMany({ data: TARGET_GROUPS.map((s, i) => ({ ...s, sortOrder: i })) });
    console.log(`Zielgruppen angelegt: ${TARGET_GROUPS.length}`);
  }
  if ((await db.oilType.count()) === 0) {
    await db.oilType.createMany({
      data: OIL_TYPES.map((o, i) => ({ showInForm: true, ...o, description: o.description || null, sortOrder: i })),
    });
    console.log(`Ölarten angelegt: ${OIL_TYPES.length}`);
  }
  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: FAQS.map((f, i) => ({ ...f, sortOrder: i })) });
    console.log(`FAQ angelegt: ${FAQS.length}`);
  }
  for (const [i, a] of AREAS.entries()) {
    const exists = await db.serviceArea.findUnique({ where: { slug: a.slug } });
    if (!exists) await db.serviceArea.create({ data: { ...a, sortOrder: i } });
  }
  console.log('Seed abgeschlossen.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
