import 'server-only';
import { cookies } from 'next/headers';
import type { TodayResponse } from '@gdc/shared';

type Session = { state: 'guest' } | { state: 'error'; message: string } | { state: 'user'; data: TodayResponse };

export async function getToday(): Promise<Session> {
  const session = (await cookies()).get('gdc_session');
  if (!session) return { state: 'guest' };
  const fallback = 'Le service ne répond pas. Réessayez dans un instant.';
  try {
    const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/today`, {
      headers: { Cookie: `gdc_session=${session.value}` },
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
