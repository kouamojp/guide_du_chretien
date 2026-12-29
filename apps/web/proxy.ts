import { NextResponse, type NextRequest } from 'next/server';
import { pickLang } from '@gdc/shared';
import { readPath } from './lib/paths';

/** Range chaque adresse publique sous app/[lang] sans la changer dans le navigateur. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { lang, page } = readPath(pathname);
  const to = (path: string) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    return url;
  };

  // Une seule adresse par page : ni /fr, ni administration en anglais.
  if (/^\/fr(\/|$)/.test(pathname)) return NextResponse.redirect(to(page));
  if (lang === 'en' && /^\/admin(\/|$)/.test(page)) return NextResponse.redirect(to(page));

  // Première arrivée sur l'accueil : le navigateur décide, sauf si la personne a déjà choisi.
  if (
    pathname === '/' && request.headers.get('sec-fetch-site') !== 'same-origin'
    && !request.cookies.has('gdc_lang') && !request.cookies.has('gdc_session')
    && pickLang(request.headers.get('accept-language')) === 'en'
  ) return NextResponse.redirect(to('/en'));

  return NextResponse.rewrite(to(`/${lang}${page === '/' ? '' : page}`));
}

// Ni l'API, ni les fichiers.
export const config = { matcher: ['/((?!api(?:/|$)|_next/|.*\\.).*)'] };
