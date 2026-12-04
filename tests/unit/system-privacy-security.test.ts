import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

process.env.DATABASE_URL ??= 'postgresql://x:y@localhost:1/x';
process.env.APP_SECRET ??= 'unit-test-secret-unit-test-secret-1234';

const calls: Record<string, unknown[]> = {};
const rec = (name: string, n = 0) =>
  vi.fn(async (arg: unknown) => {
    (calls[name] ??= []).push(arg);
    // count() liefert eine Zahl, deleteMany() ein Objekt { count }
    return name.endsWith('.count') ? n : { count: n };
  });

vi.mock('@/lib/db', () => ({
  db: {
    inquiry: { count: rec('inquiry.count', 3), deleteMany: rec('inquiry.deleteMany', 3) },
    contactMessage: { count: rec('message.count', 2), deleteMany: rec('message.deleteMany', 2) },
    emailLog: { count: rec('email.count', 5), deleteMany: rec('email.deleteMany', 5) },
    auditLog: { count: rec('audit.count', 1), deleteMany: rec('audit.deleteMany', 1) },
    session: { count: rec('session.count', 1), deleteMany: rec('session.deleteMany', 1) },
    passwordResetToken: { count: rec('token.count', 1), deleteMany: rec('token.deleteMany', 1) },
    rateLimit: { count: rec('rate.count', 4), deleteMany: rec('rate.deleteMany', 4) },
    errorLog: { count: rec('error.count', 6), deleteMany: rec('error.deleteMany', 6) },
  },
}));
vi.mock('@/lib/settings', () => ({
  getSettings: async () => ({ 'privacy.retentionInquiryMonths': 6, 'privacy.retentionMessageMonths': 3, 'privacy.retentionEmailLogDays': 30, 'privacy.retentionAuditDays': 100 }),
}));

type P = typeof import('@/lib/services/privacy');
type S = typeof import('@/lib/services/security');
let p: P;
let sec: S;

beforeAll(async () => {
  p = await import('@/lib/services/privacy');
  sec = await import('@/lib/services/security');
});
beforeEach(() => {
  for (const k of Object.keys(calls)) delete calls[k];
});

describe('retentionCutoffs', () => {
  const now = new Date('2026-06-15T12:00:00Z');
  it('berechnet Stichtage aus den Fristen', () => {
    const c = p.retentionCutoffs(now, { inquiryMonths: 24, messageMonths: 12, emailLogDays: 90, auditDays: 365 });
    expect(c.inquiries.getFullYear()).toBe(2024);
    expect(c.inquiries.getMonth()).toBe(5);
    expect(c.messages.getFullYear()).toBe(2025);
    expect(Math.round((now.getTime() - c.emailLog.getTime()) / 86_400_000)).toBe(90);
    expect(Math.round((now.getTime() - c.audit.getTime()) / 86_400_000)).toBe(365);
    expect(Math.round((now.getTime() - c.errorLog.getTime()) / 86_400_000)).toBe(p.ERROR_LOG_DAYS);
  });
});

describe('runCleanup – Selektion', () => {
  const now = new Date('2026-06-15T12:00:00Z');

  it('Dry-Run zählt nur und löscht nichts', async () => {
    const r = await p.runCleanup({ dryRun: true, now });
    expect(r).toMatchObject({ inquiries: 3, contactMessages: 2, emailLogs: 5, auditLogs: 1, sessions: 1, resetTokens: 1, rateLimits: 4, errorLogs: 6 });
    expect(p.totalOf(r)).toBe(23);
    expect(Object.keys(calls).some((k) => k.endsWith('deleteMany'))).toBe(false);
  });

  it('Anfragen: nur abgeschlossene, ältere, ohne aktive Geschäftsbeziehung', async () => {
    await p.runCleanup({ dryRun: true, now });
    const where = (calls['inquiry.count'][0] as { where?: Record<string, unknown> } | Record<string, unknown>) as { where?: Record<string, unknown> };
    const w = (where.where ?? where) as { status: { in: string[] }; createdAt: { lt: Date }; OR: unknown[] };
    expect(w.status.in.sort()).toEqual(['ARCHIVIERT', 'ERLEDIGT', 'SPAM']);
    expect(w.status.in).not.toContain('NEU');
    // 6 Monate vor 15.06.2026
    expect(w.createdAt.lt.getFullYear()).toBe(2025);
    expect(w.createdAt.lt.getMonth()).toBe(11);
    const json = JSON.stringify(w.OR);
    expect(json).toContain('customerId');
    expect(json).toContain('notIn');
    for (const s of p.ACTIVE_CUSTOMER_STATUSES) expect(json).toContain(s);
    expect(json).toContain('pickups');
    expect(json).toContain('offers');
  });

  it('Kontaktnachrichten: ungelesene („NEU“) bleiben erhalten', async () => {
    await p.runCleanup({ dryRun: true, now });
    const arg = calls['message.count'][0] as { where: { status: { not: string } } };
    expect(arg.where.status).toEqual({ not: 'NEU' });
  });

  it('löscht beim echten Lauf mit denselben Bedingungen', async () => {
    const r = await p.runCleanup({ dryRun: false, now });
    expect(r.inquiries).toBe(3);
    const del = calls['inquiry.deleteMany'][0] as { where: { status: { in: string[] } } };
    expect(del.where.status.in).toContain('ERLEDIGT');
    expect(calls['email.deleteMany']).toHaveLength(1);
    expect(calls['session.deleteMany']).toHaveLength(1);
  });
});

describe('Sicherheits-Hilfsfunktionen', () => {
  it('maskIp kürzt IPv4 und IPv6', () => {
    expect(sec.maskIp('203.0.113.77')).toBe('203.0.113.xxx');
    expect(sec.maskIp('2001:db8:85a3:0:0:8a2e:370:7334')).toBe('2001:db8:85a3:…');
    expect(sec.maskIp(null)).toBe('–');
    expect(sec.maskIp('unknown')).toBe('unbekannt');
  });

  it('describeUserAgent erkennt Browser und System', () => {
    expect(sec.describeUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36')).toBe('Chrome auf Windows');
    expect(sec.describeUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17) AppleWebKit Safari/605')).toBe('Safari auf iOS');
    expect(sec.describeUserAgent(undefined)).toBe('Unbekanntes Gerät');
  });

  it('wouldLeaveNoAdmin schützt den letzten aktiven Administrator', () => {
    const users = [
      { id: 'a', role: 'ADMIN', active: true },
      { id: 'b', role: 'EDITOR', active: true },
      { id: 'c', role: 'ADMIN', active: false },
    ];
    expect(sec.wouldLeaveNoAdmin(users, 'a')).toBe(true);
    expect(sec.wouldLeaveNoAdmin([...users, { id: 'd', role: 'ADMIN', active: true }], 'a')).toBe(false);
  });

  it('redactMeta verbirgt geheime Schlüssel rekursiv', () => {
    const out = sec.redactMeta({ ok: 1, password: 'x', nested: { apiToken: 'y', list: [{ secret: 'z', v: 2 }] }, long: 'a'.repeat(600) }) as Record<string, unknown>;
    expect(out.password).toBe('[verborgen]');
    expect((out.nested as { apiToken: string }).apiToken).toBe('[verborgen]');
    expect(JSON.stringify(out)).not.toContain('"z"');
    expect((out.long as string).length).toBeLessThan(510);
    expect(out.ok).toBe(1);
  });

  it('csvCell: Quoting und Schutz vor Formel-Injektion', () => {
    expect(sec.csvCell('a;b')).toBe('"a;b"');
    expect(sec.csvCell('Sie sagte "hi"')).toBe('"Sie sagte ""hi"""');
    expect(sec.csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(sec.csvCell('+49 160')).toBe("'+49 160");
    expect(sec.csvCell(null)).toBe('');
    expect(sec.csvCell(new Date('2026-01-02T03:04:05Z'))).toBe('2026-01-02T03:04:05.000Z');
  });

  it('toCsvText: BOM, Semikolon, CRLF', () => {
    const t = sec.toCsvText(['A', 'B'], [['x', 1]]);
    expect(t.charCodeAt(0)).toBe(0xfeff);
    expect(t.slice(1)).toBe('A;B\r\nx;1\r\n');
  });
});
