import Link from 'next/link';
import { formatDay, type AdminOverview } from '@gdc/shared';
import { adminGet } from '@/lib/admin';

const filters = [
  { key: undefined, label: 'Tous', href: '/admin' },
  { key: 'brouillons', label: 'À relire', href: '/admin?etat=brouillons' },
  { key: 'publies', label: 'Publiés', href: '/admin?etat=publies' },
] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ etat?: string | string[] }> }) {
  const { etat } = await searchParams;
  const { contents, accounts } = await adminGet<AdminOverview>('/contents');
  const active = filters.find((f) => f.key === etat) ?? filters[0];
  const published = contents.filter((c) => c.reviewed).length;
  const counts = [contents.length, contents.length - published, published];
  const shown = active.key ? contents.filter((c) => c.reviewed === (active.key === 'publies')) : contents;

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Contenus</h1>
        <Link className="button" href="/admin/contenus/nouveau">Nouveau contenu</Link>
      </div>
      <p className="small">{accounts} {accounts > 1 ? 'comptes inscrits' : 'compte inscrit'}</p>
      {published === 0 && (
        <p className="small notice">Aucun contenu n&apos;est publié. En production, le verset du jour ne s&apos;affichera pas.</p>
      )}
      <nav className="nav filters" aria-label="Filtrer les contenus">
        {filters.map((f, i) => (
          <Link key={f.href} href={f.href} aria-current={f === active ? 'page' : undefined}>{f.label} ({counts[i]})</Link>
        ))}
      </nav>
      {shown.length === 0 ? <p className="intro">Aucun contenu ici.</p> : (
        <ul className="rows">
          {shown.map((c) => (
            <li key={c.id}>
              <Link className="row" href={`/admin/contenus/${c.id}`}>
                <span className="row-main">
                  <strong>{c.reference}</strong>
                  <span className="excerpt">{c.verseText}</span>
                </span>
                <span className="row-side small">
                  <span className={c.reviewed ? 'tag ok' : 'tag'}>{c.reviewed ? 'Publié' : 'À relire'}</span>
                  <span>{c.theme}</span>
                  {c.lastDate && <span>{formatDay(c.lastDate)}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
