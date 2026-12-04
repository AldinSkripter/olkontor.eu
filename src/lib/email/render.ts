import 'server-only';
import { BRAND } from '@/lib/brand';
import type { Company } from '@/lib/settings';

export type EmailVars = Record<string, string | undefined> & { summary?: never };
export type SummaryRows = [label: string, value: string][];

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const oneLine = (s: string) => s.replace(/[\r\n]+/g, ' ').trim();

/** Ersetzt {{platzhalter}}; unbekannte oder leere Platzhalter werden zu einem Gedankenstrich bzw. leer. */
export function fill(template: string, vars: Record<string, string | undefined>, fallback = ''): string {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_, k: string) => {
    const v = vars[k];
    if (v === undefined || v === '') return fallback;
    // Eingaben dürfen keine Steuerzeichen der Vorlagensprache einschleusen
    return v.replace(/\[\[/g, '[ [').replace(/\{\{/g, '{ {');
  });
}

function inline(s: string): string {
  // Erst escapen, dann **fett** (Links nur über [[button:…]], damit Nutzereingaben keine klickbaren Links erzeugen)
  let out = esc(s);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  return out;
}

function stripMarkup(s: string) {
  return s.replace(/\*\*(.+?)\*\*/g, '$1');
}

const BUTTON = /^\[\[button:(.+?)\|(.+?)\]\]$/;

export type RenderInput = {
  subject: string;
  body: string;
  vars: Record<string, string | undefined>;
  summary?: SummaryRows;
  company: Company;
  /** Link auf die Website für die Fußzeile */
  siteUrl?: string;
};

export function renderEmail(input: RenderInput): { subject: string; html: string; text: string } {
  const { company: c } = input;
  const siteUrl = input.siteUrl ?? (c.siteUrl || undefined);
  const vars = {
    firma: c.name,
    telefon: c.phone,
    email_firma: c.email,
    ...input.vars,
  };
  const subject = oneLine(fill(input.subject, vars, '–'));
  const SUMMARY = '@@ZUSAMMENFASSUNG@@';
  const filled = fill(input.body.replace(/\{\{\s*zusammenfassung\s*\}\}/g, SUMMARY), vars, '–');
  const blocks = filled.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  const htmlParts: string[] = [];
  const textParts: string[] = [];

  for (const block of blocks) {
    if (block === SUMMARY) {
      if (!input.summary?.length) continue;
      htmlParts.push(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 20px;border-top:2px solid ${BRAND.gold};">` +
          input.summary
            .map(
              ([k, v]) =>
                `<tr><td style="padding:9px 12px 9px 0;border-bottom:1px solid #E4DDCD;font-size:14px;color:${BRAND.muted};width:38%;vertical-align:top;">${esc(k)}</td>` +
                `<td style="padding:9px 0;border-bottom:1px solid #E4DDCD;font-size:15px;color:${BRAND.black};vertical-align:top;">${esc(v).replace(/\n/g, '<br>')}</td></tr>`,
            )
            .join('') +
          `</table>`,
      );
      textParts.push(input.summary.map(([k, v]) => `${k}: ${v}`).join('\n'));
      continue;
    }
    const btn = BUTTON.exec(block);
    if (btn) {
      const [, label, href] = btn;
      if (!/^https?:\/\//.test(href)) continue;
      htmlParts.push(
        `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;"><tr><td style="background:${BRAND.gold};border-radius:3px;">` +
          `<a href="${esc(href)}" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:700;color:${BRAND.black};text-decoration:none;">${esc(label)}</a>` +
          `</td></tr></table>`,
      );
      textParts.push(`${label}: ${href}`);
      continue;
    }
    const lines = block.split('\n');
    if (lines.every((l) => /^- /.test(l))) {
      htmlParts.push(
        `<ul style="margin:0 0 18px;padding-left:20px;font-size:15px;line-height:1.6;color:${BRAND.black};">` +
          lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('') +
          `</ul>`,
      );
      textParts.push(lines.map((l) => stripMarkup(l)).join('\n'));
      continue;
    }
    htmlParts.push(
      `<p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:${BRAND.black};">${lines.map(inline).join('<br>')}</p>`,
    );
    textParts.push(lines.map(stripMarkup).join('\n'));
  }

  const addressLine = [c.street, [c.postalCode, c.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const legal = [
    c.ownerName ? `Inhaber/in: ${c.ownerName}` : '',
    c.vatId ? `USt-IdNr.: ${c.vatId}` : '',
    c.registerCourt || c.registerNumber ? [c.registerCourt, c.registerNumber].filter(Boolean).join(' ') : '',
  ].filter(Boolean);
  const footerLines = [
    `<strong style="color:${BRAND.black};">${esc(c.name)}</strong>`,
    addressLine ? esc(addressLine) : '',
    `Telefon: <a href="${esc(c.phoneHref)}" style="color:${BRAND.muted};">${esc(c.phone)}</a>${c.email ? ` · <a href="mailto:${esc(c.email)}" style="color:${BRAND.muted};">${esc(c.email)}</a>` : ''}`,
    legal.length ? esc(legal.join(' · ')) : '',
    siteUrl ? `<a href="${esc(siteUrl)}/impressum" style="color:${BRAND.muted};">Impressum</a> · <a href="${esc(siteUrl)}/datenschutz" style="color:${BRAND.muted};">Datenschutz</a>` : '',
  ].filter(Boolean);

  const html =
    `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light"><title>${esc(subject)}</title></head>` +
    `<body style="margin:0;padding:0;background:${BRAND.ivory};">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.ivory};"><tr><td align="center" style="padding:24px 12px;">` +
    `<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #E4DDCD;">` +
    `<tr><td style="background:${BRAND.black};padding:22px 28px;border-bottom:4px solid ${BRAND.gold};">` +
    `<img src="cid:logo@oelkontor" alt="${esc(c.name)}" width="170" style="display:block;border:0;height:auto;max-width:170px;"></td></tr>` +
    `<tr><td style="padding:32px 28px 12px;font-family:Segoe UI,Helvetica,Arial,sans-serif;">${htmlParts.join('')}</td></tr>` +
    `<tr><td style="padding:20px 28px 26px;background:${BRAND.ivory};border-top:1px solid #E4DDCD;font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:12.5px;line-height:1.7;color:${BRAND.muted};">${footerLines.join('<br>')}</td></tr>` +
    `</table></td></tr></table></body></html>`;

  const text =
    textParts.join('\n\n') +
    `\n\n--\n${c.name}\n${addressLine}\nTelefon: ${c.phone}${c.email ? `\nE-Mail: ${c.email}` : ''}${legal.length ? `\n${legal.join(' · ')}` : ''}${siteUrl ? `\nImpressum: ${siteUrl}/impressum` : ''}\n`;

  return { subject, html, text };
}

/** Wert für Platzhalter sicher auf eine Zeile bringen (Anti Header-Injection) */
export const safeLine = oneLine;
