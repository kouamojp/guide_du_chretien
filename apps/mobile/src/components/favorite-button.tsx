import { useState } from 'react';
import { View } from 'react-native';
import { ApiError } from '@gdc/shared';
import { useLang } from '@/lib/lang';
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
  const { t } = useLang();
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
      setError(e instanceof ApiError ? e.message : t.errors.unknown);
    }
    setBusy(false);
  }

  const text = kept ? t.favorites.remove : t.favorites.add;
  return (
    <View>
      <LinkButton color={color} disabled={busy} label={t.favorites.named(text, name)} onPress={toggle}>{text}</LinkButton>
      {!!error && <Small accessibilityLiveRegion="polite" style={!!color && { color }}>{error}</Small>}
    </View>
  );
}
