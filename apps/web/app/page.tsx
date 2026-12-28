import { formatDay } from '@gdc/shared';
import { Account } from '@/components/account';
import { Landing } from '@/components/landing';
import { Leaf } from '@/components/leaf';
import { SiteHeader } from '@/components/site-header';
import { getToday } from '@/lib/session';

export default async function Home() {
  const session = await getToday();

  if (session.state === 'guest') return <Landing />;

  if (session.state === 'error') {
    return (
      <main className="page">
        <div className="hero">
          <h1>Le verset du jour n’a pas pu s’afficher</h1>
          <p className="intro">{session.message}</p>
          <a className="button" href="/">Réessayer</a>
        </div>
      </main>
    );
  }

  const { user, content, favorite } = session.data;
  return (
    <div className="page">
      <SiteHeader current="today" isAdmin={user.isAdmin} />
      <main>
        <p className="day">{formatDay(content.date)}, thème : {content.theme.toLowerCase()}</p>
        <h1 className="greeting">Bonjour {user.name}</h1>
        <Leaf content={content} label="Le verset du jour" favorite={favorite} />
      </main>
      <Account />
    </div>
  );
}
