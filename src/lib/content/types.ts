/**
 * CMS-Registry: Typen und Hilfsfunktionen. Client- und serverseitig nutzbar.
 * Jede Inhaltsgruppe (z. B. "home.hero") besteht aus Feldern mit deutschen Standardtexten.
 * Der Inhaber kann Werte im Admin überschreiben (Entwurf → Veröffentlichen).
 *
 * Textformat: Absätze durch Leerzeile trennen, **fett**, Listen mit "- ".
 * In Überschriften markiert **Text** die goldene Hervorhebung.
 */

export type ItemFieldDef = { label: string; type: 'text' | 'textarea'; help?: string };

export type FieldDef =
  | { type: 'text' | 'textarea' | 'url' | 'image'; label: string; default: string; help?: string; rows?: number; seo?: boolean }
  | { type: 'bool'; label: string; default: boolean; help?: string; seo?: boolean }
  | {
      type: 'items';
      label: string;
      default: Record<string, string>[];
      itemFields: Record<string, ItemFieldDef>;
      help?: string;
      itemLabel?: string;
    };

export type GroupDef = {
  label: string;
  /** Zuordnung zur Seite im Admin (Gruppierung) */
  page: string;
  description?: string;
  /** Öffentlicher Pfad, falls es eine eigene Seite ist (für „Vorschau“) */
  path?: string;
  fields: Record<string, FieldDef>;
};

export const text = (label: string, def: string, o: { help?: string; seo?: boolean } = {}) =>
  ({ type: 'text' as const, label, default: def, ...o });
export const area = (label: string, def: string, o: { help?: string; rows?: number } = {}) =>
  ({ type: 'textarea' as const, label, default: def, ...o });
export const image = (label: string, def = '', o: { help?: string; seo?: boolean } = {}) =>
  ({ type: 'image' as const, label, default: def, ...o });
export const url = (label: string, def: string, o: { help?: string } = {}) =>
  ({ type: 'url' as const, label, default: def, ...o });
export const bool = (label: string, def: boolean, o: { help?: string } = {}) =>
  ({ type: 'bool' as const, label, default: def, ...o });
export const items = <F extends Record<string, ItemFieldDef>>(
  label: string,
  itemFields: F,
  def: { [K in keyof F]: string }[],
  o: { help?: string; itemLabel?: string } = {},
) => ({ type: 'items' as const, label, itemFields, default: def as Record<string, string>[], ...o });

export type FieldValue<F extends FieldDef> = F extends { type: 'items' }
  ? Record<string, string>[]
  : F extends { type: 'bool' }
    ? boolean
    : string;

export type GroupValues<G extends GroupDef> = { [K in keyof G['fields']]: FieldValue<G['fields'][K]> };

export function defaultsOf(group: GroupDef): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, f] of Object.entries(group.fields)) out[k] = f.default;
  return out;
}

/** Fügt jeder Seitengruppe die SEO-Felder hinzu. */
export function pageFields<F extends Record<string, FieldDef>>(fields: F, seo: { title: string; description: string }) {
  return {
    ...fields,
    metaTitle: text('SEO-Titel (Title-Tag)', seo.title, { seo: true, help: 'Ideal: bis ca. 60 Zeichen.' }),
    metaDescription: area('SEO-Beschreibung (Meta Description)', seo.description, { rows: 3, help: 'Ideal: 120–160 Zeichen.' }),
    ogImage: image('Open-Graph-Bild (Social Sharing)', '', { seo: true, help: 'Leer = Standardbild der Marke.' }),
    noindex: bool('Von Suchmaschinen ausschließen (noindex)', false),
  };
}
