import { describe, expect, it } from 'vitest';
import {
  CSV_MAX_ROWS,
  csvCell,
  csvUnescape,
  detectDuplicates,
  mapHeaders,
  parseCsv,
  parseDateLoose,
  toCsv,
  validateCustomerRows,
  volumeFromLiters,
} from '@/lib/services/csv';

const BOM = String.fromCharCode(0xfeff);

describe('csvCell / toCsv', () => {
  it('schützt vor CSV-Injection', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('+491608140656')).toBe("'+491608140656");
    expect(csvCell('-1')).toBe("'-1");
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell('normal')).toBe('normal');
    // Zahlen bleiben unverändert (auch negative)
    expect(csvCell(-5)).toBe('-5');
  });

  it('maskiert Trennzeichen, Anführungszeichen und Zeilenumbrüche', () => {
    expect(csvCell('a;b')).toBe('"a;b"');
    expect(csvCell('sagt "hallo"')).toBe('"sagt ""hallo"""');
    expect(csvCell('zwei\nZeilen')).toBe('"zwei\nZeilen"');
  });

  it('erzeugt UTF-8 mit BOM, Semikolon und CRLF', () => {
    const out = toCsv(['A', 'B'], [['x', 1], ['y;z', null]]);
    expect(out.charCodeAt(0)).toBe(0xfeff);
    expect(out).toBe(BOM + 'A;B\r\nx;1\r\n"y;z";\r\n');
  });

  it('csvUnescape macht den Schutz-Apostroph rückgängig', () => {
    expect(csvUnescape("'+49 160")).toBe('+49 160');
    expect(csvUnescape("'=x")).toBe('=x');
    expect(csvUnescape("'normal")).toBe("'normal");
  });
});

describe('parseCsv', () => {
  it('erkennt Semikolon, Komma und Tabulator', () => {
    expect(parseCsv('a;b;c\n1;2;3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']]);
    expect(parseCsv('a,b,c\n1,2,3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']]);
    expect(parseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('verarbeitet Anführungszeichen, Umbrüche in Feldern und BOM', () => {
    const rows = parseCsv(BOM + 'Name;Notiz\r\n"Müller; Söhne";"Zeile1\nZeile2 ""zitiert"""\r\n');
    expect(rows).toEqual([['Name', 'Notiz'], ['Müller; Söhne', 'Zeile1\nZeile2 "zitiert"']]);
  });

  it('überspringt Leerzeilen', () => {
    expect(parseCsv('a;b\n\n1;2\n;\n')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('Roundtrip: toCsv → parseCsv', () => {
    const rows = [['Restaurant "Adler"', '+49 160 8140656', 'a;b', 'x\ny']];
    const parsed = parseCsv(toCsv(['Firma', 'Telefon', 'A', 'B'], rows));
    expect(parsed[1].map(csvUnescape)).toEqual(rows[0]);
  });
});

describe('mapHeaders', () => {
  it('ordnet Überschriften und Aliase zu, ignoriert Groß-/Kleinschreibung', () => {
    const { map, unknown } = mapHeaders(['FIRMA', 'E-Mail', 'plz', 'Quatsch', 'Tatsächlich abgeholt (Liter)']);
    expect(map).toMatchObject({ companyName: 0, email: 1, postalCode: 2 });
    expect(unknown).toEqual(['Quatsch']);
  });
});

describe('parseDateLoose / volumeFromLiters', () => {
  it('versteht deutsche und ISO-Daten', () => {
    expect(parseDateLoose('04.12.2026')).toBe('2026-12-04T00:00:00.000Z');
    expect(parseDateLoose('2026-12-04')).toBe('2026-12-04T00:00:00.000Z');
    expect(parseDateLoose('')).toBeUndefined();
    expect(parseDateLoose('morgen')).toBeNull();
  });
  it('ordnet Liter einer Mengenstufe zu', () => {
    expect(volumeFromLiters(undefined)).toBe('UNBEKANNT');
    expect(volumeFromLiters(10)).toBe('UNTER_25');
    expect(volumeFromLiters(25)).toBe('V25_50');
    expect(volumeFromLiters(99)).toBe('V50_100');
    expect(volumeFromLiters(150)).toBe('V100_200');
    expect(volumeFromLiters(500)).toBe('V200_500');
    expect(volumeFromLiters(501)).toBe('UEBER_500');
  });
});

describe('validateCustomerRows', () => {
  const header = ['Firmenname', 'Betriebsart', 'E-Mail', 'Telefon', 'PLZ', 'Ort', 'Status', 'Monatsmenge'];

  it('übernimmt gültige Zeilen mit Standardwerten', () => {
    const r = validateCustomerRows([header, ['Gasthaus Adler', 'Restaurant', 'Info@Adler.de', "'+49 160 8140656", '77855', 'Achern', 'Kontaktiert', '120']]);
    expect(r.errors).toEqual([]);
    expect(r.valid).toHaveLength(1);
    expect(r.valid[0].data).toMatchObject({
      companyName: 'Gasthaus Adler',
      businessType: 'RESTAURANT',
      email: 'info@adler.de',
      phone: '+49 160 8140656',
      status: 'KONTAKTIERT',
      estimatedLiters: 120,
      estimatedVolume: 'V100_200',
      sourceCategory: 'MANUAL',
      hasContainer: 'UNSICHER',
    });
  });

  it('meldet Fehler pro Zeile und importiert nur gültige', () => {
    const r = validateCustomerRows([
      header,
      ['OK GmbH', 'Hotel', 'ok@ok.de', '', '', '', '', ''],
      ['', 'Hotel', '', '', '', '', '', ''],
      ['Fehler 1', 'Raumschiff', 'kaputt', '', '1234', '', 'Nirvana', 'abc'],
    ]);
    expect(r.valid.map((v) => v.line)).toEqual([2]);
    expect(r.errors.map((e) => e.line)).toEqual([3, 4]);
    expect(r.errors[0].message).toContain('Firmenname');
    expect(r.errors[1].message).toMatch(/E-Mail|PLZ|Betriebsart|Status|Menge/);
  });

  it('lehnt Dateien ohne Firmenname-Spalte, leere und zu große Dateien ab', () => {
    expect(validateCustomerRows([['Ort'], ['Achern']]).fatal).toMatch(/Firmenname/);
    expect(validateCustomerRows([]).fatal).toBeTruthy();
    expect(validateCustomerRows([header]).fatal).toMatch(/keine Datenzeilen/);
    const many = [header, ...Array.from({ length: CSV_MAX_ROWS + 1 }, (_, i) => [`F${i}`, '', '', '', '', '', '', ''])];
    expect(validateCustomerRows(many).fatal).toMatch(/Zu viele Zeilen/);
  });
});

describe('detectDuplicates', () => {
  const row = (line: number, companyName: string, email?: string, postalCode?: string) =>
    ({ line, data: { companyName, email, postalCode } as never }) as { line: number; data: never };

  it('erkennt Duplikate nach E-Mail ODER Firma + PLZ (gegen Bestand und in der Datei)', () => {
    const existing = [
      { email: 'alt@kunde.de', companyName: 'Alt GmbH', postalCode: '77855' },
      { email: null, companyName: 'Gasthaus Zum Löwen', postalCode: '77652' },
    ];
    const rows = [
      row(2, 'Neu', 'ALT@kunde.de'), // E-Mail (Groß-/Kleinschreibung egal)
      row(3, 'Gasthaus zum Loewen', undefined, '77652'), // Firma normalisiert (ö → oe) + PLZ
      row(4, 'Gasthaus Zum Löwen', undefined, '77654'), // andere PLZ → kein Duplikat
      row(5, 'Frisch', 'frisch@x.de'),
      row(6, 'Frisch Zwei', 'frisch@x.de'), // doppelt in Datei
    ];
    const { fresh, duplicates } = detectDuplicates(rows as never, existing);
    expect(fresh.map((r) => r.line)).toEqual([4, 5]);
    expect(duplicates.map((d) => d.line)).toEqual([2, 3, 6]);
  });
});
