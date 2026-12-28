'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@gdc/shared';
import { api } from '@/lib/api';

interface Props {
  place: { book: string; chapter: number; verse: number };
  /** « Jean 3:16 », lu par les lecteurs d'écran après le libellé. */
  name: string;
  kept: boolean;
  onChange?: (kept: boolean) => void;
}

export function FavoriteButton({ place, name, kept: initial, onChange }: Props) {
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
      setError(e instanceof ApiError ? e.message : 'Une erreur est survenue.');
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" className="link" disabled={busy} onClick={toggle}>
        {kept ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        <span className="sr-only"> : {name}</span>
      </button>
      {error && <span className="error" role="alert">{error}</span>}
    </>
  );
}
