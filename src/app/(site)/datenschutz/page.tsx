import type { Metadata } from 'next';
import { LegalPage, legalMetadata } from '@/components/legal/LegalPage';

export const generateMetadata = (): Promise<Metadata> => legalMetadata('legal.datenschutz');

export default function DatenschutzPage() {
  return <LegalPage pageKey="legal.datenschutz" />;
}
