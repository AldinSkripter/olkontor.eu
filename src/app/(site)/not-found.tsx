import type { Metadata } from 'next';
import { NotFoundContent } from '@/components/site/pages/NotFoundContent';

export const metadata: Metadata = { title: 'Seite nicht gefunden', robots: { index: false, follow: false } };

export default function SiteNotFound() {
  return <NotFoundContent />;
}
