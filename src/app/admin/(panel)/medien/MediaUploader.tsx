'use client';

import { useRouter } from 'next/navigation';
import { UploadZone } from '@/components/admin/cms/UploadZone';

export function MediaUploader() {
  const router = useRouter();
  return <UploadZone onDone={() => router.refresh()} />;
}
