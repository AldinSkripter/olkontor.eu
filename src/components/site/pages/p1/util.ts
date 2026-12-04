/** Hilfsfunktionen für die gestalteten Leistungsseiten: zerlegen CMS-Texte (Textformat) in Bausteine. */

export type Bullet = { strong?: string; text: string };
export type ParsedSection = {
  /** Absätze vor der ersten Liste */
  lead: string[];
  bullets: Bullet[];
  /** Absätze nach der Liste */
  tail: string[];
  /** alle Absätze ohne Listen, in Reihenfolge */
  paragraphs: string[];
};

export const stripBold = (s: string) => s.replace(/\*\*/g, '');

export function parseSection(text: string): ParsedSection {
  const blocks = text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  const out: ParsedSection = { lead: [], bullets: [], tail: [], paragraphs: [] };
  let seenList = false;
  for (const b of blocks) {
    const lines = b.split('\n');
    if (lines.every((l) => /^- /.test(l))) {
      seenList = true;
      for (const l of lines) {
        const raw = l.slice(2).trim();
        const m = /^\*\*(.+?)\*\*:?\s*(.*)$/.exec(raw);
        out.bullets.push(m ? { strong: m[1].replace(/:$/, ''), text: m[2] } : { text: stripBold(raw) });
      }
    } else {
      out.paragraphs.push(b);
      (seenList ? out.tail : out.lead).push(b);
    }
  }
  return out;
}

/** Zerlegt einen Absatz in Sätze (für Zeitleisten, die direkt aus dem CMS-Text entstehen). */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ„"])/)
    .map((s) => s.trim())
    .filter(Boolean);
}
