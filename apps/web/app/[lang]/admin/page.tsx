import Link from 'next/link';
import { formatDay, themes, type AdminContent, type AdminOverview } from '@gdc/shared';
import { ThemeFilter } from '@/components/theme-filter';
import { adminGet } from '@/lib/admin';

const filters = [
  { key: undefined, label: 'Tous' },
  { key: 'brouillons', label: 'Français à relire' },
  { key: 'anglais', label: 'Anglais à relire' },
  { key: 'publies', label: 'Publiés' },
] as const;

const matches = (c: AdminContent, key?: (typeof filters)[number]['key']) =>
  key === 'anglais' ? !c.english?.reviewed : !key || c.reviewed === (key === 'publies');

export default async function Page({ searchParams }: { searchParams: Promise<{ etat?: string | string[]; theme?: string | string[] }> }) {
  const { etat, theme: wanted } = await searchParams;
  const { contents: all, accounts } = await adminGet<AdminOverview>('/contents');
  const theme = themes.find((t) => t === wanted);
  const contents = theme ? all.filter((c) => c.theme === theme) : all;
  const active = filters.find((f) => f.key === etat) ?? filters[0];
  const hrefOf = (key?: string) => {
    const query = new URLSearchParams({ ...(key ? { etat: key } : {}), ...(theme ? { theme } : {}) }).toString();
    return query ? `/admin?${query}` : '/admin';
  };
  const shown = contents.filter((c) => matches(c, active.key));

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">Contenus</h1>
        <Link className="button" href="/admin/contenus/nouveau">Nouveau contenu</Link>
      </div>
      <p className="small">{accounts} {accounts > 1 ? 'comptes inscrits' : 'compte inscrit'}</p>
      {!all.some((c) => c.reviewed) && (
        <p className="small notice">Aucun contenu n’est publié. En production, le verset du jour ne s’affichera pas.</p>
      )}
      <ThemeFilter state={active.key} theme={theme} />
      <nav className="nav filters" aria-label="Filtrer les contenus">
        {filters.map((f) => (
          <Link key={f.label} href={hrefOf(f.key)} aria-current={f === active ? 'page' : undefined}>{f.label} ({contents.filter((c) => matches(c, f.key)).length})</Link>
        ))}
      </nav>
      {shown.length === 0 ? <p className="intro">Aucun contenu ici.</p> : (
        <ul className="rows">
          {shown.map((c) => (
            <li key={c.id}>
              <Link className="row" href={`/admin/contenus/${c.id}${active.key === 'anglais' ? '/anglais' : ''}`}>
                <span className="row-main">
                  <strong>{c.reference}</strong>
                  <span className="excerpt">{c.verseText}</span>
                </span>
                <span className="row-side small">
                  <span className={c.reviewed ? 'tag ok' : 'tag'}>Français {c.reviewed ? 'publié' : 'à relire'}</span>
                  <span className={c.english?.reviewed ? 'tag ok' : 'tag'}>
                    Anglais {c.english ? (c.english.reviewed ? 'publié' : 'à relire') : 'à écrire'}
                  </span>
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
