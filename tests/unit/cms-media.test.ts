import { describe, expect, it } from 'vitest';
import { detectFileType, parseMediaFileName, variantWidths } from '@/lib/media/detect';

const pad = (b: number[], len = 32) => Uint8Array.from([...b, ...new Array(Math.max(0, len - b.length)).fill(0)]);
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

describe('detectFileType (Magic Bytes)', () => {
  it('erkennt JPEG, PNG, GIF, WebP, AVIF, PDF', () => {
    expect(detectFileType(pad([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe('jpg');
    expect(detectFileType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.ext).toBe('png');
    expect(detectFileType(pad(ascii('GIF89a')))?.ext).toBe('gif');
    expect(detectFileType(pad([...ascii('RIFF'), 0, 0, 0, 0, ...ascii('WEBP')]))?.ext).toBe('webp');
    expect(detectFileType(pad([0, 0, 0, 24, ...ascii('ftypavif'), 0, 0, 0, 0, ...ascii('mif1avif')]))?.ext).toBe('avif');
    const pdf = detectFileType(pad(ascii('%PDF-1.7')));
    expect(pdf?.ext).toBe('pdf');
    expect(pdf?.kind).toBe('document');
  });

  it('lehnt SVG, HTML, Skripte und beliebige Bytes ab', () => {
    expect(detectFileType(pad(ascii('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')))).toBeNull();
    expect(detectFileType(pad(ascii('<!doctype html><html></html>')))).toBeNull();
    expect(detectFileType(pad(ascii('MZ\u0090\u0000\u0003')))).toBeNull();
    expect(detectFileType(new Uint8Array(4))).toBeNull();
  });

  it('lehnt HEIC (ftyp ohne avif) ab', () => {
    expect(detectFileType(pad([0, 0, 0, 24, ...ascii('ftypheic'), 0, 0, 0, 0, ...ascii('mif1heic')]))).toBeNull();
  });
});

describe('parseMediaFileName', () => {
  const id = '3f2b8c1e-5d4a-4b6f-9a7e-1c2d3e4f5a6b';
  it('akzeptiert Original- und Variantennamen', () => {
    expect(parseMediaFileName(`${id}.jpg`)).toEqual({ fileBase: id, ext: 'jpg' });
    expect(parseMediaFileName(`${id}-960.webp`)).toEqual({ fileBase: id, ext: 'webp', width: 960 });
    expect(parseMediaFileName(`${id}.pdf`)?.ext).toBe('pdf');
  });
  it('verwirft Pfadtraversal und fremde Muster', () => {
    for (const bad of [
      `../${id}.jpg`,
      `..%2F${id}.jpg`,
      `${id}.jpg/../../etc/passwd`,
      `${id}.svg`,
      `${id}.php`,
      `${id}-12.webp`,
      `${id.toUpperCase()}.jpg`,
      `a.jpg`,
      `${id}.jpg.exe`,
      `${id}-960.jpg`,
      '',
      '..',
    ]) {
      expect(parseMediaFileName(bad)).toBeNull();
    }
  });
});

describe('variantWidths', () => {
  it('erzeugt Standardbreiten bis zur Originalbreite', () => {
    expect(variantWidths(3000)).toEqual([480, 960, 1600, 2560]);
    expect(variantWidths(1200)).toEqual([480, 960, 1200]);
    expect(variantWidths(300)).toEqual([300]);
    expect(variantWidths(960)).toEqual([480, 960]);
  });
});
