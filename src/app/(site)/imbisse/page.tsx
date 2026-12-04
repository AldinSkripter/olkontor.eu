import type { Metadata } from 'next';
import { SnackPage } from '@/components/site/pages/p2/SnackPage';
import { getContent } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.imbisse');
  return buildMetadata({ path: '/imbisse', title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default function Page() {
  return <SnackPage />;
}
