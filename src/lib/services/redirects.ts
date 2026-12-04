/** Weiterleitungen: Normalisierung und Schleifenprüfung (rein, testbar). */

export type PathResult = { ok: true; value: string } | { ok: false; error: string };

const RESERVED = ['/admin', '/api', '/_next', '/media', '/brand'];
const FROM_RE = /^\/[A-Za-z0-9\-._~%/]*$/;

/** Quellpfad: führender Schrägstrich, ohne Query/Fragment, ohne abschließenden Schrägstrich. */
export function normalizeFromPath(input: string): PathResult {
  let p = input.trim();
  if (!p) return { ok: false, error: 'Bitte einen Quellpfad angeben.' };
  if (p.includes('?') || p.includes('#')) return { ok: false, error: 'Der Quellpfad darf keine Parameter (?…) oder Anker (#…) enthalten.' };
  if (/^https?:\/\//i.test(p)) {
    try {
      p = new URL(p).pathname;
    } catch {
      return { ok: false, error: 'Der Quellpfad ist ungültig.' };
    }
  }
  if (!p.startsWith('/')) p = `/${p}`;
  p = p.replace(/\/{2,}/g, '/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  if (p === '/') return { ok: false, error: 'Die Startseite kann nicht weitergeleitet werden.' };
  if (p.length > 200) return { ok: false, error: 'Der Quellpfad ist zu lang.' };
  if (!FROM_RE.test(p)) return { ok: false, error: 'Der Quellpfad enthält unzulässige Zeichen.' };
  if (RESERVED.some((r) => p === r || p.startsWith(`${r}/`))) {
    return { ok: false, error: 'Dieser Bereich ist reserviert und kann nicht weitergeleitet werden.' };
  }
  return { ok: true, value: p };
}

/** Ziel: interner Pfad (mit optionaler Query/Anker) oder https-URL. */
export function normalizeToPath(input: string): PathResult {
  const t = input.trim();
  if (!t) return { ok: false, error: 'Bitte ein Ziel angeben.' };
  if (t.length > 500) return { ok: false, error: 'Das Ziel ist zu lang.' };
  if (/^https:\/\//i.test(t)) {
    try {
      const u = new URL(t);
      if (u.username || u.password) return { ok: false, error: 'Das Ziel darf keine Zugangsdaten enthalten.' };
      return { ok: true, value: u.toString() };
    } catch {
      return { ok: false, error: 'Die Ziel-URL ist ungültig.' };
    }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(t) || t.startsWith('//')) return { ok: false, error: 'Als Ziel sind nur interne Pfade (/…) oder https://-Adressen erlaubt.' };
  const withSlash = t.startsWith('/') ? t : `/${t}`;
  if (!/^\/[A-Za-z0-9\-._~%/?=&#+]*$/.test(withSlash)) return { ok: false, error: 'Das Ziel enthält unzulässige Zeichen.' };
  return { ok: true, value: withSlash };
}

const pathOnly = (to: string) => (to.startsWith('/') ? (to.split(/[?#]/)[0].replace(/\/+$/, '') || '/') : null);

/**
 * Prüft, ob die neue Weiterleitung `from → to` zusammen mit den bestehenden (aktiven) Weiterleitungen
 * eine Schleife oder eine Selbstweiterleitung erzeugt. Gibt eine Fehlermeldung oder null zurück.
 */
export function findRedirectLoop(from: string, to: string, existing: Map<string, string>): string | null {
  const next = new Map(existing);
  next.set(from, to);
  let current: string | null = pathOnly(to);
  if (current === from) return 'Quelle und Ziel sind identisch.';
  const seen = new Set<string>([from]);
  for (let i = 0; i < 12 && current; i++) {
    if (seen.has(current)) return 'Diese Weiterleitung würde eine Schleife erzeugen.';
    seen.add(current);
    const target = next.get(current);
    if (!target) return null;
    current = pathOnly(target);
  }
  return current ? 'Die Weiterleitungskette ist zu lang (mehr als 10 Schritte).' : null;
}
