/** Textumbruch und Zeichensatz-Bereinigung für das Angebots-PDF (rein, testbar). */

export type Measure = (s: string) => number;

/**
 * Bricht Text auf maximale Breite um. Absätze (\n) bleiben erhalten, leere Zeilen werden als leere Einträge geliefert.
 * Zu lange Wörter werden zeichenweise getrennt.
 */
export function wrapText(text: string, maxWidth: number, measure: Measure): string[] {
  const out: string[] = [];
  for (const rawLine of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.replace(/\t/g, '    ');
    if (!line.trim()) {
      out.push('');
      continue;
    }
    let current = '';
    for (const word of line.split(/ +/)) {
      if (!word) continue;
      const candidate = current ? `${current} ${word}` : word;
      if (measure(candidate) <= maxWidth) {
        current = candidate;
        continue;
      }
      if (current) {
        out.push(current);
        current = '';
      }
      if (measure(word) <= maxWidth) {
        current = word;
        continue;
      }
      // Wort länger als eine Zeile: hart trennen
      let chunk = '';
      for (const ch of word) {
        if (measure(chunk + ch) > maxWidth && chunk) {
          out.push(chunk);
          chunk = '';
        }
        chunk += ch;
      }
      current = chunk;
    }
    out.push(current);
  }
  return out;
}

const REPLACEMENTS: Record<string, string> = {
  '→': '->',
  '←': '<-',
  '✓': 'x',
  '‑': '-',
  ' ': ' ',
  '​': '',
};

/** Ersetzt Zeichen, die der Standardzeichensatz (WinAnsi) nicht kennt, damit pdf-lib nicht abbricht. */
export function sanitizeForWinAnsi(text: string, supported: Set<number>): string {
  let out = '';
  for (const ch of text.normalize('NFC')) {
    const cp = ch.codePointAt(0)!;
    if (ch === '\n' || ch === '\r') {
      out += ch;
      continue;
    }
    if (supported.has(cp)) {
      out += ch;
      continue;
    }
    const rep = REPLACEMENTS[ch];
    out += rep !== undefined && [...rep].every((c) => supported.has(c.codePointAt(0)!)) ? rep : '?';
  }
  return out;
}
