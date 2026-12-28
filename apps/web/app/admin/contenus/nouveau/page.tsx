import type { AdminOverview } from '@gdc/shared';
import { ContentForm } from '@/components/content-form';
import { adminGet } from '@/lib/admin';

export default async function Page() {
  await adminGet<AdminOverview>('/contents'); // Vérifie les droits avant d'afficher le formulaire.
  return <ContentForm />;
}
