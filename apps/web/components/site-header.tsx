import { cookies } from 'next/headers';
import Link from 'next/link';
import { getT } from '@/lib/i18n';
import { localPath } from '@/lib/paths';
import { LangSwitch } from './lang-switch';

export async function SiteHeader({ current, isAdmin = false }: { current?: 'today' | 'bible' | 'favorites'; isAdmin?: boolean }) {
  const { lang, t } = await getT();
  const signedIn = (await cookies()).has('gdc_session');
  const home = localPath('/', lang);
  return (
    <header className="bar">
      <Link className="brand" href={home}>{t.brand}</Link>
      <nav className="nav" aria-label={t.nav.label}>
        {signedIn && <Link href={home} aria-current={current === 'today' ? 'page' : undefined}>{t.nav.today}</Link>}
        <Link href={localPath('/bible', lang)} aria-current={current === 'bible' ? 'page' : undefined}>{t.nav.bible}</Link>
        {signedIn && <Link href={localPath('/favoris', lang)} aria-current={current === 'favorites' ? 'page' : undefined}>{t.nav.favorites}</Link>}
        {isAdmin && <Link href="/admin">{t.nav.admin}</Link>}
        {!signedIn && current && <Link href={localPath('/connexion', lang)}>{t.signIn}</Link>}
        <LangSwitch signedIn={signedIn} />
      </nav>
    </header>
  );
}
