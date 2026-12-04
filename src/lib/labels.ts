import type {
  BusinessType,
  CommunicationType,
  ContainerAvailability,
  CustomerStatus,
  EmailStatus,
  InquiryStatus,
  MessageStatus,
  MonthlyVolume,
  OfferStatus,
  PickupPreference,
  PickupStatus,
  SourceCategory,
} from '@/generated/prisma/enums';

/** Deutsche Bezeichnungen aller Enums (client- und serverseitig nutzbar). */

export const BUSINESS_TYPE_LABEL: Record<BusinessType, string> = {
  RESTAURANT: 'Restaurant',
  HOTEL: 'Hotel',
  IMBISS: 'Imbiss',
  DOENERLADEN: 'Dönerladen',
  FASTFOOD: 'Fast-Food-Restaurant',
  GROSSKUECHE: 'Großküche',
  KANTINE: 'Kantine',
  CATERING: 'Catering',
  SONSTIGE: 'Sonstiger Betrieb',
};

export const CUSTOMER_STATUS_LABEL: Record<CustomerStatus, string> = {
  NEU: 'Neu',
  IN_BEARBEITUNG: 'In Bearbeitung',
  KONTAKTIERT: 'Kontaktiert',
  ANGEBOT_ERSTELLT: 'Angebot erstellt',
  ANGEBOT_VERSENDET: 'Angebot versendet',
  ANGEBOT_ANGENOMMEN: 'Angebot angenommen',
  AKTIV: 'Aktiver Kunde',
  KEIN_INTERESSE: 'Kein Interesse',
  ABGELEHNT: 'Abgelehnt',
  ARCHIVIERT: 'Archiviert',
};

export const MONTHLY_VOLUME_LABEL: Record<MonthlyVolume, string> = {
  UNTER_25: 'Unter 25 Liter',
  V25_50: '25–50 Liter',
  V50_100: '50–100 Liter',
  V100_200: '100–200 Liter',
  V200_500: '200–500 Liter',
  UEBER_500: 'Über 500 Liter',
  UNBEKANNT: 'Noch nicht bekannt',
};

/** Repräsentative Monatsmenge je Auswahlstufe (Mittelwert) – nur für Schätzungen im Dashboard. */
export const MONTHLY_VOLUME_ESTIMATE: Record<MonthlyVolume, number> = {
  UNTER_25: 12,
  V25_50: 37,
  V50_100: 75,
  V100_200: 150,
  V200_500: 350,
  UEBER_500: 500,
  UNBEKANNT: 0,
};

export const CONTAINER_LABEL: Record<ContainerAvailability, string> = {
  JA: 'Ja',
  NEIN: 'Nein',
  UNSICHER: 'Nicht sicher',
};

export const PICKUP_PREFERENCE_LABEL: Record<PickupPreference, string> = {
  EINMALIG: 'Einmalige Abholung',
  REGELMAESSIG: 'Regelmäßige Abholung',
  NACH_VEREINBARUNG: 'Nach Vereinbarung',
};

export const INQUIRY_STATUS_LABEL: Record<InquiryStatus, string> = {
  NEU: 'Neu',
  IN_BEARBEITUNG: 'In Bearbeitung',
  BEANTWORTET: 'Beantwortet',
  ANGEBOT: 'Angebot erstellt',
  ERLEDIGT: 'Erledigt',
  SPAM: 'Spam',
  ARCHIVIERT: 'Archiviert',
};

export const MESSAGE_STATUS_LABEL: Record<MessageStatus, string> = {
  NEU: 'Neu',
  GELESEN: 'Gelesen',
  BEANTWORTET: 'Beantwortet',
  ARCHIVIERT: 'Archiviert',
};

export const PICKUP_STATUS_LABEL: Record<PickupStatus, string> = {
  GEPLANT: 'Geplant',
  BESTAETIGT: 'Bestätigt',
  ABGESCHLOSSEN: 'Abgeschlossen',
  VERSCHOBEN: 'Verschoben',
  STORNIERT: 'Storniert',
};

export const OFFER_STATUS_LABEL: Record<OfferStatus, string> = {
  ENTWURF: 'Entwurf',
  VERSENDET: 'Versendet',
  ANGENOMMEN: 'Angenommen',
  ABGELEHNT: 'Abgelehnt',
  ABGELAUFEN: 'Abgelaufen',
};

export const COMMUNICATION_TYPE_LABEL: Record<CommunicationType, string> = {
  TELEFON: 'Telefon',
  EMAIL: 'E-Mail',
  PERSOENLICH: 'Persönlich',
  SONSTIGES: 'Sonstiges',
};

export const EMAIL_STATUS_LABEL: Record<EmailStatus, string> = {
  PENDING: 'Ausstehend',
  SENT: 'Gesendet',
  FAILED: 'Fehlgeschlagen',
};

export const SOURCE_LABEL: Record<SourceCategory, string> = {
  ORGANIC: 'Organische Suche',
  DIRECT: 'Direkt',
  GOOGLE_ADS: 'Google Ads',
  REFERRAL: 'Verweis (Referral)',
  SOCIAL: 'Soziale Netzwerke',
  MANUAL: 'Manuell erfasst',
  OTHER: 'Sonstige',
};

export function enumOptions<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/** Reihenfolge der Auswahloptionen entspricht der Anforderung (Enum-Reihenfolge). */
export const BUSINESS_TYPES = Object.keys(BUSINESS_TYPE_LABEL) as BusinessType[];
export const MONTHLY_VOLUMES = Object.keys(MONTHLY_VOLUME_LABEL) as MonthlyVolume[];
export const CONTAINER_OPTIONS = Object.keys(CONTAINER_LABEL) as ContainerAvailability[];
export const PICKUP_PREFERENCES = Object.keys(PICKUP_PREFERENCE_LABEL) as PickupPreference[];
