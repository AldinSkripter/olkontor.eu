import 'server-only';
import { db } from '@/lib/db';
import { cached } from '@/lib/cache';

const TTL = 8_000;

export const getServices = () =>
  cached('data:services', TTL, () => db.service.findMany({ where: { published: true }, orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }] }));

export const getTargetGroups = () =>
  cached('data:groups', TTL, () => db.targetGroup.findMany({ where: { published: true }, orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }] }));

export const getOilTypes = () =>
  cached('data:oils', TTL, () => db.oilType.findMany({ where: { published: true }, orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }] }));

export const getFaqs = () =>
  cached('data:faqs', TTL, () => db.faq.findMany({ where: { published: true }, orderBy: [{ sortOrder: 'asc' }, { question: 'asc' }] }));

/** Nur vom Inhaber bestätigte Gebiete. */
export const getConfirmedAreas = () =>
  cached('data:areas', TTL, () => db.serviceArea.findMany({ where: { confirmed: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }));

/** Gebiete mit aktiver, bestätigter Landingpage. */
export const getLandingAreas = () =>
  cached('data:landing', TTL, () =>
    db.serviceArea.findMany({ where: { confirmed: true, landingEnabled: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] }),
  );

export async function getLandingArea(slug: string) {
  const all = await getLandingAreas();
  return all.find((a) => a.slug === slug) ?? null;
}
