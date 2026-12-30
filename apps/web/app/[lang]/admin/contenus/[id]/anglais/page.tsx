import type { AdminContent } from '@gdc/shared';
import { EnglishForm } from '@/components/english-form';
import { adminGet } from '@/lib/admin';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EnglishForm content={await adminGet<AdminContent>(`/contents/${encodeURIComponent(id)}`)} />;
}
