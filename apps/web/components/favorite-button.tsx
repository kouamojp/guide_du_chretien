'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@gdc/shared';
import { api } from '@/lib/api';
import { useT } from './lang-provider';

interface Props {
  place: { book: string; chapter: number; verse: number };
  /** « Jean 3:16 », lu par les lecteurs d'écran après le libellé. */
  name: string;
  kept: boolean;
  onChange?: (kept: boolean) => void;
}

export function FavoriteButton({ place, name, kept: initial, onChange }: Props) {
  const { t } = useT();
  const router = useRouter();
  const [kept, setKept] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      await api.favorites.set(place.book, place.chapter, place.verse, !kept);
      setKept(!kept);
      onChange?.(!kept);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.errors.unknown);
    }
    setBusy(false);
  }

  const text = kept ? t.favorites.remove : t.favorites.add;
  return (
    <>
      <button type="button" className="link" disabled={busy} aria-label={t.favorites.named(text, name)} onClick={toggle}>{text}</button>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  );
}
