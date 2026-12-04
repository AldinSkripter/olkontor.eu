import { db } from './db-core';
import { cached } from './cache';

/** Leichtgewichtige Konfiguration für den Proxy (Redirects, CSP). Kurz zwischengespeichert. */
export async function getRedirects(): Promise<Map<string, { to: string; code: number; id: string }>> {
  return cached('proxy:redirects', 30_000, async () => {
    try {
      const rows = await db.redirect.findMany({ where: { enabled: true }, select: { id: true, fromPath: true, toPath: true, code: true } });
      return new Map(rows.map((r) => [r.fromPath, { to: r.toPath, code: r.code, id: r.id }]));
    } catch (e) {
      console.error('[proxy-config]', e instanceof Error ? e.message : e);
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
    } catch (e) {
      console.error('[proxy-config]', e instanceof Error ? e.message : e);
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
    } catch (e) {
      console.error('[proxy-config]', e instanceof Error ? e.message : e);
      return false;
    }
  });
}

/**
 * Prüft ein Sitzungs-Cookie wirklich gegen die Datenbank (Hash des Tokens, nicht abgelaufen, 2FA abgeschlossen).
 * Ein bloß vorhandenes oder gefälschtes Cookie reicht nicht – wichtig für den Wartungsmodus.
 */
export async function isValidAdminSession(token: string | undefined): Promise<boolean> {
  if (!token || token.length < 20 || token.length > 200) return false;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  const id = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
  return cached(`proxy:session:${id}`, 5_000, async () => {
    try {
      const s = await db.session.findUnique({ where: { id }, select: { expiresAt: true, mfaPending: true, user: { select: { active: true } } } });
      return !!s && s.expiresAt > new Date() && !s.mfaPending && s.user.active;
    } catch (e) {
      console.error('[proxy-config]', e instanceof Error ? e.message : e);
      return false;
    }
  });
}

/** Inhalt der Wartungsseite (Texte aus dem Admin, Kontaktdaten mit Standardwerten). */
export async function getMaintenanceContent(): Promise<import('./maintenance-html').MaintenanceContent> {
  const keys = ['maintenance.title', 'maintenance.message', 'maintenance.until', 'company.name', 'company.phone', 'company.phoneHref', 'company.email'];
  return cached('proxy:maintenance-content', 8_000, async () => {
    const stored = new Map<string, unknown>();
    try {
      for (const r of await db.setting.findMany({ where: { key: { in: keys } } })) stored.set(r.key, r.value);
    } catch (e) {
      console.error('[proxy-config]', e instanceof Error ? e.message : e);
    }
    const { SETTING_BY_KEY } = await import('./settings-defs');
    const get = (k: string) => {
      const v = stored.get(k) ?? SETTING_BY_KEY.get(k)?.default;
      return typeof v === 'string' ? v.trim() : '';
    };
    return {
      title: get('maintenance.title') || 'Wir sind bald wieder für Sie da',
      message: get('maintenance.message'),
      until: get('maintenance.until'),
      company: get('company.name') || 'Öl-Kontor',
      phone: get('company.phone') || '+49 160 8140656',
      phoneHref: get('company.phoneHref') || 'tel:+491608140656',
      email: get('company.email'),
    };
  });
}
