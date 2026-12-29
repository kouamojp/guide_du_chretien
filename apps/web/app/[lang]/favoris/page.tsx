import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { placeName } from '@gdc/shared';
import { FavoriteList } from '@/components/favorite-list';
import { SiteHeader } from '@/components/site-header';
import { getT } from '@/lib/i18n';
import { localPath, placeHref } from '@/lib/paths';
import { getFavorites } from '@/lib/session';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.favorites.title };
}

export default async function Page() {
  const { lang, t } = await getT();
  const favorites = await getFavorites();
  if (!favorites) redirect(localPath('/connexion', lang));
  return (
    <div className="page">
      <SiteHeader current="favorites" />
      <main>
        <h1 className="admin-title">{t.favorites.title}</h1>
        {favorites.length > 0
          ? <FavoriteList items={favorites.map((f) => ({ ...f, name: placeName(f, lang), href: placeHref(f, lang) }))} />
          : (
            <>
              <p className="intro">{t.favorites.empty}</p>
              <Link className="button" href={localPath('/bible', lang)}>{t.openBible}</Link>
            </>
          )}
      </main>
    </div>
  );
}
