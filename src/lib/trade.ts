export const TRADE_CATEGORIES = {
  pkw: 'Pkw',
  nutzfahrzeuge: 'Nutzfahrzeuge',
  agrarfahrzeuge: 'Agrarfahrzeuge & Traktoren',
  gartentechnik: 'Rasenmäher & Gartentechnik',
  maschinen: 'Maschinen & Geräte',
  sonstige: 'Weitere Fahrzeuge & Maschinen',
} as const;

export const TRADE_DIRECTIONS = { sell: 'Ankauf', buy: 'Verkauf' } as const;
export type TradeDirection = keyof typeof TRADE_DIRECTIONS;
export type TradeCategory = keyof typeof TRADE_CATEGORIES;

export function isTradeCategory(value: unknown): value is TradeCategory {
  return typeof value === 'string' && Object.hasOwn(TRADE_CATEGORIES, value);
}

export const euro = (cents: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
