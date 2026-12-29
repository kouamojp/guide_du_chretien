import { redirect } from 'next/navigation';
import { formatDay, themeName } from '@gdc/shared';
import { Account } from '@/components/account';
import { Landing } from '@/components/landing';
import { Leaf } from '@/components/leaf';
import { SiteHeader } from '@/components/site-header';
import { getT } from '@/lib/i18n';
import { localPath } from '@/lib/paths';
import { getToday } from '@/lib/session';

export default async function Home() {
  const { lang, t } = await getT();
  const session = await getToday();

  if (session.state === 'guest') return <Landing />;

  if (session.state === 'error') {
    return (
      <main className="page">
        <div className="hero">
          <h1>{t.today.failed}</h1>
          <p className="intro">{session.message}</p>
          <a className="button" href={localPath('/', lang)}>{t.retry}</a>
        </div>
      </main>
    );
  }

  const { user, content, favorite } = session.data;
  // L'accueil suit la langue du compte, choisie ici ou dans l'application.
  if (user.language && user.language !== lang) redirect(localPath('/', user.language));
  return (
    <div className="page">
      <SiteHeader current="today" isAdmin={user.isAdmin} />
      <main>
        <p className="day">{t.today.line(formatDay(content.date, lang), themeName(content.theme, lang))}</p>
        <h1 className="greeting">{t.today.hello(user.name)}</h1>
        <Leaf content={content} label={t.today.label} favorite={favorite} />
      </main>
      <Account />
    </div>
  );
}
