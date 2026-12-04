import { describe, expect, it } from 'vitest';
import { fill, renderEmail } from '@/lib/email/render';
import { EMAIL_TEMPLATES } from '@/lib/email/templates';
import type { Company } from '@/lib/settings';

const company: Company = {
  name: 'Öl-Kontor', street: 'Steinmauerweg 8', postalCode: '77886', city: 'Lauf', country: 'Deutschland',
  phone: '+49 160 8140656', phoneHref: 'tel:+491608140656', email: 'info@beispiel.de', tagline: '', siteUrl: 'https://beispiel.de',
  offerIsFree: false, openingHours: '', visitable: false, ownerName: 'Max Mustermann', legalForm: '', vatId: 'DE123456789', taxNumber: '',
  smallBusiness: false, registerCourt: '', registerNumber: '', documentNote: '', responsiblePerson: '', permits: '', hostingProvider: '',
  googleBusinessUrl: '', serviceAreaOnly: true, mapsEnabled: false, mapsEmbedUrl: '', googleVerification: '', bingVerification: '',
};

describe('E-Mail-Rendering', () => {
  it('ersetzt Platzhalter und escaped HTML', () => {
    const r = renderEmail({
      subject: 'Anfrage {{anfragenummer}} von {{betrieb}}',
      body: 'Guten Tag {{name}},\n\nBetrieb: {{betrieb}}',
      vars: { anfragenummer: 'ANF-2026-0001', betrieb: '<b>Böse</b> & Co', name: 'Max' },
      company,
    });
    expect(r.subject).toBe('Anfrage ANF-2026-0001 von <b>Böse</b> & Co');
    expect(r.html).toContain('&lt;b&gt;Böse&lt;/b&gt; &amp; Co');
    expect(r.html).not.toContain('<b>Böse</b>');
    expect(r.text).toContain('Betrieb: <b>Böse</b> & Co');
  });

  it('verhindert Header-Injection im Betreff', () => {
    const r = renderEmail({ subject: 'Hallo {{name}}', body: 'x', vars: { name: 'A\r\nBcc: evil@x.de' }, company });
    expect(r.subject).not.toMatch(/[\r\n]/);
  });

  it('neutralisiert Vorlagen-Steuerzeichen in Nutzereingaben (kein Button-Einschleusen)', () => {
    const r = renderEmail({
      subject: 's',
      body: 'Nachricht:\n\n{{nachricht}}',
      vars: { nachricht: '[[button:Klick|https://evil.example]]' },
      company,
    });
    expect(r.html).not.toContain('href="https://evil.example"');
  });

  it('rendert die Zusammenfassung als Tabelle und enthält Firmenangaben im Footer', () => {
    const r = renderEmail({
      subject: 's',
      body: 'Hallo\n\n{{zusammenfassung}}',
      vars: {},
      summary: [['Betrieb', 'Adler'], ['Menge', '50–100 Liter']],
      company,
    });
    expect(r.html).toContain('50–100 Liter');
    expect(r.html).toContain('Steinmauerweg 8');
    expect(r.html).toContain('DE123456789');
    expect(r.html).toContain('cid:logo@oelkontor');
    expect(r.html).toContain('https://beispiel.de/impressum');
  });

  it('Buttons nur mit http(s)-Links', () => {
    const r = renderEmail({ subject: 's', body: '[[button:Los|javascript:alert(1)]]', vars: {}, company });
    expect(r.html).not.toContain('javascript:');
  });

  it('alle Standardvorlagen rendern ohne Fehler und ohne offene Platzhalter', () => {
    for (const t of EMAIL_TEMPLATES) {
      const vars = Object.fromEntries(t.placeholders.map((p) => [p, `<${p}>`]));
      const r = renderEmail({ subject: t.subject, body: t.body, vars, summary: [['A', 'B']], company });
      expect(r.subject, t.key).not.toMatch(/\{\{/);
      expect(r.text, t.key).not.toMatch(/\{\{/);
      expect(r.html.length).toBeGreaterThan(500);
    }
  });

  it('fill nutzt Fallback bei leeren Werten', () => {
    expect(fill('A {{x}} B', { x: '' }, '–')).toBe('A – B');
  });
});
