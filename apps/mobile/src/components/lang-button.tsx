import { useState } from 'react';
import { View } from 'react-native';
import { ApiError, langNames } from '@gdc/shared';
import { useLang } from '@/lib/lang';
import { useSession } from '@/lib/session';
import { ErrorText, LinkButton } from './ui';

/** Passe à l'autre langue. Le nom affiché est celui de la langue proposée. */
export function LangButton() {
  const { lang, t } = useLang();
  const { setLanguage } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const other = lang === 'fr' ? 'en' : 'fr';

  async function change() {
    setBusy(true);
    setError('');
    try {
      await setLanguage(other);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.errors.unknown);
    }
    setBusy(false);
  }

  return (
    <View>
      <LinkButton disabled={busy} onPress={change}>{langNames[other]}</LinkButton>
      {!!error && <ErrorText>{error}</ErrorText>}
    </View>
  );
}
