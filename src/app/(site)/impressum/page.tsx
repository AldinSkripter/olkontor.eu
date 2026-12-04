import type { Metadata } from 'next';
import { LegalPage, legalMetadata } from '@/components/legal/LegalPage';

export const generateMetadata = (): Promise<Metadata> => legalMetadata('legal.impressum');

export default function ImpressumPage() {
  return <LegalPage pageKey="legal.impressum" />;
}
