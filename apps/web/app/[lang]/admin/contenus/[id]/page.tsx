import type { AdminContent } from '@gdc/shared';
import { ContentForm } from '@/components/content-form';
import { adminGet } from '@/lib/admin';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContentForm content={await adminGet<AdminContent>(`/contents/${encodeURIComponent(id)}`)} />;
}
