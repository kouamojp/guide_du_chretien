import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FavoriteList } from '@/components/favorite-list';
import { SiteHeader } from '@/components/site-header';
import { placeHref, placeName } from '@/lib/bible';
import { getFavorites } from '@/lib/session';

export const metadata: Metadata = { title: 'Mes favoris | Le Guide du Chrétien' };

export default async function Page() {
  const favorites = await getFavorites();
  if (!favorites) redirect('/connexion');
  return (
    <div className="page">
      <SiteHeader current="favorites" />
      <main>
        <h1 className="admin-title">Mes favoris</h1>
        {favorites.length > 0
          ? <FavoriteList items={favorites.map((f) => ({ ...f, name: placeName(f), href: placeHref(f) }))} />
          : (
            <>
              <p className="intro">Aucun verset gardé pour l’instant. Pendant votre lecture, touchez un verset pour l’ajouter ici.</p>
              <Link className="button" href="/bible">Ouvrir la Bible</Link>
            </>
          )}
      </main>
    </div>
  );
}
