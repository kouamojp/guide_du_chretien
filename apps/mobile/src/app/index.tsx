import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, colors, formatDay, placeName, themeName, typeset, type TodayResponse } from '@gdc/shared';
import { FavoriteButton } from '@/components/favorite-button';
import { LangButton } from '@/components/lang-button';
import { Body, Button, ErrorText, fonts, LinkButton, Small, Title } from '@/components/ui';
import { useLang } from '@/lib/lang';
import { useSession } from '@/lib/session';

export default function Today() {
  const { lang, t } = useLang();
  const { today, logout, deleteAccount } = useSession();
  const [data, setData] = useState<TodayResponse>();
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const messageOf = useCallback((e: unknown) => (e instanceof ApiError ? e.message : t.errors.unknown), [t]);

  const load = useCallback(async () => {
    try {
      setData(await today());
      setError('');
    } catch (e) {
      setError(messageOf(e));
    }
  }, [today, messageOf]);

  // Au retour d'un autre écran, le verset a pu être gardé ou retiré.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  useEffect(() => {
    // Le jour a pu changer pendant que l'application était en arrière-plan.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => sub.remove();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function confirmDelete() {
    Alert.alert(t.account.confirmTitle, t.account.confirmText, [
      { text: t.cancel, style: 'cancel' },
      { text: t.account.confirm, style: 'destructive', onPress: () => void deleteAccount().catch((e) => setError(messageOf(e))) },
    ]);
  }

  if (!data) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        {error ? (
          <>
            <Title>{t.today.failed}</Title>
            <Body>{error}</Body>
            <Button busy={refreshing} onPress={refresh}>{t.retry}</Button>
            <LinkButton onPress={logout}>{t.signOut}</LinkButton>
          </>
        ) : (
          <ActivityIndicator color={colors.gold} size="large" accessibilityLabel={t.loading} />
        )}
      </SafeAreaView>
    );
  }

  const { user, content, favorite } = data;
  const { place } = content.verse;
  const name = placeName(place, lang);
  const spaced = (text: string) => typeset(text, content.commentaryLang);
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      >
        <Body style={{ color: colors.ivoryDim }}>{t.today.line(formatDay(content.date, lang), themeName(content.theme, lang))}</Body>
        <Title>{t.today.hello(user.name)}</Title>
        {!!error && <ErrorText>{error}</ErrorText>}
        <View style={styles.leaf}>
          <View style={styles.reference}>
            <Text style={styles.chapter} importantForAccessibility="no" accessibilityElementsHidden>{place.chapter}</Text>
            <Small style={styles.dim}>{name}{'\n'}{content.verse.version}</Small>
          </View>
          <Text style={styles.verseText}>{content.verse.text}</Text>
          <LinkButton
            color={colors.crimson}
            onPress={() => router.push({
              pathname: '/bible/[book]/[chapter]',
              params: { book: place.book, chapter: String(place.chapter), verse: String(place.verse) },
            })}
          >
            {t.leaf.read}
          </LinkButton>
          <FavoriteButton key={`${name}${favorite}`} color={colors.crimson} name={name} kept={favorite} place={place} />
          <Part title={t.leaf.understand} text={spaced(content.explanation)} />
          <Part title={t.leaf.pray} text={spaced(content.prayer)} />
          <Part title={t.leaf.meditate} text={spaced(content.meditation)} />
          <Part title={t.leaf.act} text={spaced(content.action)} />
          {!content.reviewed && <Small style={styles.dim}>{t.leaf.draft}</Small>}
          {content.commentaryLang !== lang && !!t.frenchCommentary && <Small style={styles.dim}>{t.frenchCommentary}</Small>}
        </View>
        <Button onPress={() => router.push('/bible')}>{t.openBible}</Button>
        <View>
          <LangButton />
          <LinkButton onPress={() => router.push('/favoris')}>{t.favorites.title}</LinkButton>
          <LinkButton onPress={logout}>{t.signOut}</LinkButton>
          <LinkButton onPress={confirmDelete}>{t.account.delete}</LinkButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Part({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text accessibilityRole="header" style={styles.partTitle}>{title}</Text>
      <Body style={{ color: colors.ink }}>{text}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  center: { justifyContent: 'center', padding: 20, gap: 16 },
  content: { padding: 20, paddingBottom: 56, gap: 22 },
  // La page ivoire, comme sur le site.
  leaf: { padding: 22, paddingBottom: 30, gap: 20, backgroundColor: colors.ivory },
  reference: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  chapter: { fontFamily: fonts.title, fontSize: 54, lineHeight: 64, color: colors.crimson },
  dim: { color: colors.inkDim },
  verseText: { fontFamily: fonts.body, fontSize: 28, lineHeight: 38, color: colors.ink },
  partTitle: { fontFamily: fonts.title, fontSize: 17, lineHeight: 26, color: colors.crimson },
});
