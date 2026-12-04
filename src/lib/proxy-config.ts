import { db } from './db-core';
import { cached } from './cache';

/** Leichtgewichtige Konfiguration für den Proxy (Redirects, CSP). Kurz zwischengespeichert. */
export async function getRedirects(): Promise<Map<string, { to: string; code: number; id: string }>> {
  return cached('proxy:redirects', 30_000, async () => {
    try {
      const rows = await db.redirect.findMany({ where: { enabled: true }, select: { id: true, fromPath: true, toPath: true, code: true } });
      return new Map(rows.map((r) => [r.fromPath, { to: r.toPath, code: r.code, id: r.id }]));
    } catch {
      return new Map();
    }
  });
}

export async function getCspFlags(): Promise<{ marketing: boolean; maps: boolean }> {
  return cached('proxy:csp', 30_000, async () => {
    try {
      const rows = await db.setting.findMany({ where: { key: { in: ['marketing.enabled', 'local.mapsEnabled'] } } });
      const get = (k: string) => rows.find((r) => r.key === k)?.value === true;
      return { marketing: get('marketing.enabled'), maps: get('local.mapsEnabled') };
    } catch {
      return { marketing: false, maps: false };
    }
  });
}

/** Wartungsmodus (Proxy-Ebene): kurz zwischengespeichert, damit nicht jede Anfrage die Datenbank fragt. */
export async function isMaintenanceOn(): Promise<boolean> {
  return cached('proxy:maintenance', 8_000, async () => {
    try {
      const row = await db.setting.findUnique({ where: { key: 'maintenance.enabled' } });
      return row?.value === true;
    } catch {
      return false;
    }
  });
}
