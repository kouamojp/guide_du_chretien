import { bookFromSlug, bookSlug, mainVerse, toEnglish, toFrench, type BiblePlace, type Lang } from '@gdc/shared';

/** Le français garde ses adresses, l'anglais vit sous /en. Les pages sont rangées sous leur nom français. */
const english: Record<string, string> = {
  '/connexion': '/login',
  '/inscription': '/sign-up',
  '/favoris': '/favorites',
  '/bible/recherche': '/bible/search',
};

/** Adresse publique d'une page, à partir de son adresse française. */
export function localPath(path: string, lang: Lang) {
  if (lang === 'fr') return path;
  const [, page = '/', rest = ''] = /^([^?#]*)(.*)$/.exec(path)!;
  return `/en${english[page] ?? (page === '/' ? '' : page)}${rest}`;
}

/** L'inverse : langue et page française d'une adresse publique. */
export function readPath(pathname: string): { lang: Lang; page: string } {
  const [, prefix, rest = ''] = /^\/(fr|en)(\/.*)?$/.exec(pathname) ?? [];
  if (!prefix) return { lang: 'fr', page: pathname };
  const page = rest || '/';
  if (prefix === 'fr') return { lang: 'fr', page };
  return { lang: 'en', page: Object.keys(english).find((p) => english[p] === page) ?? page };
}

/** La même page dans l'autre langue, nom du livre et numéro du verset compris. */
export function switchPath(pathname: string, to: Lang, search = '') {
  const { lang, page } = readPath(pathname);
  const [, slug = '', chapter] = /^\/bible\/([^/]+)\/(\d+)$/.exec(page) ?? [];
  const book = bookFromSlug(slug, lang);
  const verse = Number(new URLSearchParams(search).get('verset'));
  if (book && verse && lang !== to) {
    const from = { book, chapter: Number(chapter), verse };
    return placeHref(mainVerse(to === 'en' ? toEnglish(from) : toFrench(from)) ?? { book, chapter: from.chapter }, to);
  }
  const translated = page.replace(/^\/bible\/([^/]+)/, (same, slug: string) => {
    const book = bookFromSlug(slug, lang);
    return book ? `/bible/${bookSlug(book, to)}` : same;
  });
  return localPath(translated + search, to);
}

export const placeHref = (p: BiblePlace, lang: Lang) =>
  localPath(`/bible/${bookSlug(p.book, lang)}/${p.chapter}${p.verse ? `?verset=${p.verse}#v${p.verse}` : ''}`, lang);
