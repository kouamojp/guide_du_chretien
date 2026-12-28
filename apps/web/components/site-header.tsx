import { cookies } from 'next/headers';
import Link from 'next/link';

export async function SiteHeader({ current, isAdmin = false }: { current?: 'today' | 'bible'; isAdmin?: boolean }) {
  const signedIn = (await cookies()).has('gdc_session');
  return (
    <header className="bar">
      <Link className="brand" href="/">Le Guide du Chrétien</Link>
      <nav className="nav" aria-label="Principale">
        {signedIn && <Link href="/" aria-current={current === 'today' ? 'page' : undefined}>Aujourd’hui</Link>}
        <Link href="/bible" aria-current={current === 'bible' ? 'page' : undefined}>Bible</Link>
        {isAdmin && <Link href="/admin">Administration</Link>}
        {!signedIn && current && <Link href="/connexion">Se connecter</Link>}
      </nav>
    </header>
  );
}
