import 'server-only';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';

/** Lit une ressource d'administration. L'API vérifie les droits à chaque appel. */
export async function adminGet<T>(path: string): Promise<T> {
  const session = (await cookies()).get('gdc_session');
  if (!session) redirect('/connexion');
  const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/admin${path}`, {
    headers: { Cookie: `gdc_session=${session.value}` },
    cache: 'no-store',
  });
  if (res.status === 401) redirect('/connexion');
  // Un compte ordinaire voit une page introuvable.
  if (res.status === 403 || res.status === 404) notFound();
  if (!res.ok) throw new Error(`API : ${res.status}`);
  return res.json() as Promise<T>;
}
