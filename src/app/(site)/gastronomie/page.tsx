import type { Metadata } from 'next';
import { GastroHub } from '@/components/site/pages/p2/GastroHub';
import { getContent } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';

const PATH = '/gastronomie';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.gastronomie');
  return buildMetadata({ path: PATH, title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default function GastronomiePage() {
  return <GastroHub />;
}
