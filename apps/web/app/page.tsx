import Link from 'next/link';
import { formatDay } from '@gdc/shared';
import { Account } from '@/components/account';
import { getToday } from '@/lib/session';

export default async function Home() {
  const session = await getToday();

  if (session.state === 'guest') {
    return (
      <main className="page">
        <div className="hero">
          <h1>Le Guide du Chrétien</h1>
          <p className="intro">
            Un verset par jour, avec une explication simple, une prière, une méditation et une action concrète.
          </p>
          <div className="actions">
            <Link className="button" href="/inscription">Créer mon compte</Link>
            <Link className="button quiet" href="/connexion">Se connecter</Link>
          </div>
        </div>
      </main>
    );
  }

  if (session.state === 'error') {
    return (
      <main className="page">
        <div className="hero">
          <h1>Le verset du jour n&apos;a pas pu s&apos;afficher</h1>
          <p className="intro">{session.message}</p>
          <a className="button" href="/">Réessayer</a>
        </div>
      </main>
    );
  }

  const { user, content } = session.data;
  return (
    <div className="page">
      <header className="bar">
        <span className="brand">Le Guide du Chrétien</span>
        {user.isAdmin && <nav className="nav"><Link href="/admin">Administration</Link></nav>}
      </header>
      <main>
        <p className="day">{formatDay(content.date)}, thème : {content.theme.toLowerCase()}</p>
        <h1>Bonjour {user.name}</h1>
        {!content.reviewed && (
          <p className="small notice">Commentaire provisoire, en attente de relecture. Le texte biblique est celui de l&apos;édition indiquée.</p>
        )}
        <blockquote className="verse">
          <p>{content.verse.text}</p>
          <footer>{content.verse.reference}, {content.verse.version}</footer>
        </blockquote>
        <section className="part"><h2>Comprendre</h2><p>{content.explanation}</p></section>
        <section className="part"><h2>Prier</h2><p>{content.prayer}</p></section>
        <section className="part"><h2>Méditer</h2><p>{content.meditation}</p></section>
        <section className="part do"><h2>Agir aujourd&apos;hui</h2><p>{content.action}</p></section>
      </main>
      <Account />
    </div>
  );
}
