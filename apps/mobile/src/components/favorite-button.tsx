import { useState } from 'react';
import { View } from 'react-native';
import { ApiError } from '@gdc/shared';
import { api } from '@/lib/session';
import { LinkButton, Small } from './ui';

interface Props {
  place: { book: string; chapter: number; verse: number };
  name: string;
  kept: boolean;
  color?: string;
  onChange?: (kept: boolean) => void;
}

export function FavoriteButton({ place, name, kept: initial, color, onChange }: Props) {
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
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Une erreur est survenue.');
    }
    setBusy(false);
  }

  const text = kept ? 'Retirer des favoris' : 'Ajouter aux favoris';
  return (
    <View>
      <LinkButton color={color} disabled={busy} label={`${text} : ${name}`} onPress={toggle}>{text}</LinkButton>
      {!!error && <Small accessibilityLiveRegion="polite" style={!!color && { color }}>{error}</Small>}
    </View>
  );
}
