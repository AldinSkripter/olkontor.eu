import type { Metadata } from 'next';
import { BigKitchenPage } from '@/components/site/pages/p2/BigKitchenPage';
import { getContent } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.grosskuechen');
  return buildMetadata({ path: '/grosskuechen', title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default function Page() {
  return <BigKitchenPage />;
}
