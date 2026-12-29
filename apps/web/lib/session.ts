import 'server-only';
import { cookies } from 'next/headers';
import type { Favorite, TodayResponse } from '@gdc/shared';
import { getT } from './i18n';

type Session = { state: 'guest' } | { state: 'error'; message: string } | { state: 'user'; data: TodayResponse };

export async function getToday(): Promise<Session> {
  const session = (await cookies()).get('gdc_session');
  if (!session) return { state: 'guest' };
  const { lang, t } = await getT();
  const fallback = t.errors.unavailable;
  try {
    const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/today`, {
      headers: { Cookie: `gdc_session=${session.value}`, 'Accept-Language': lang },
      cache: 'no-store',
    });
    if (res.status === 401) return { state: 'guest' };
    const body = await res.json();
    if (!res.ok) return { state: 'error', message: body.error ?? fallback };
    return { state: 'user', data: body as TodayResponse };
  } catch {
    return { state: 'error', message: fallback };
  }
}

/** Favoris du compte connecté, ou null pour un visiteur. */
export async function getFavorites(query = ''): Promise<Favorite[] | null> {
  const session = (await cookies()).get('gdc_session');
  if (!session) return null;
  const { lang } = await getT();
  const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/favorites${query}`, {
    headers: { Cookie: `gdc_session=${session.value}`, 'Accept-Language': lang },
    cache: 'no-store',
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`API : ${res.status}`);
  return res.json() as Promise<Favorite[]>;
}
