import type { Metadata } from 'next';
import { HotelPage } from '@/components/site/pages/p2/HotelPage';
import { getContent } from '@/lib/content';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const c = await getContent('page.hotels');
  return buildMetadata({ path: '/hotels', title: c.metaTitle, description: c.metaDescription, ogImage: c.ogImage, noindex: c.noindex });
}

export default function Page() {
  return <HotelPage />;
}
