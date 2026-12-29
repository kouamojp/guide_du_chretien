'use client';

import { useT } from './lang-provider';

export function LoadError({ page }: { page: 'bible' | 'favorites' }) {
  const { t } = useT();
  return (
    <>
      <h1 className="admin-title">{t[page].failed}</h1>
      <p className="intro">{t.errors.unavailable}</p>
      <button className="button" onClick={() => window.location.reload()}>{t.retry}</button>
    </>
  );
}
