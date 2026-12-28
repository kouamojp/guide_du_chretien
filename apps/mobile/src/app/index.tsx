import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, colors, formatDay, frenchSpacing, parseReference, type TodayResponse } from '@gdc/shared';
import { FavoriteButton } from '@/components/favorite-button';
import { Body, Button, ErrorText, fonts, LinkButton, Small, Title } from '@/components/ui';
import { useSession } from '@/lib/session';

const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Une erreur est survenue.');

export default function Today() {
  const { today, logout, deleteAccount } = useSession();
  const [data, setData] = useState<TodayResponse>();
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await today());
      setError('');
    } catch (e) {
      setError(messageOf(e));
    }
  }, [today]);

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
    Alert.alert('Supprimer mon compte ?', 'Votre compte et vos données seront effacés définitivement.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => void deleteAccount().catch((e) => setError(messageOf(e))) },
    ]);
  }

  if (!data) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        {error ? (
          <>
            <Title>Le verset n’a pas pu s’afficher</Title>
            <Body>{error}</Body>
            <Button busy={refreshing} onPress={refresh}>Réessayer</Button>
            <LinkButton onPress={logout}>Se déconnecter</LinkButton>
          </>
        ) : (
          <ActivityIndicator color={colors.gold} size="large" accessibilityLabel="Chargement" />
        )}
      </SafeAreaView>
    );
  }

  const { user, content, favorite } = data;
  const place = parseReference(content.verse.reference);
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      >
        <Body style={{ color: colors.ivoryDim }}>{formatDay(content.date)}, thème : {content.theme.toLowerCase()}</Body>
        <Title>Bonjour {user.name}</Title>
        {!!error && <ErrorText>{error}</ErrorText>}
        <View style={styles.leaf}>
          <View style={styles.reference}>
            <Text style={styles.chapter} importantForAccessibility="no" accessibilityElementsHidden>{place?.chapter}</Text>
            <Small style={styles.dim}>{content.verse.reference}{'\n'}{content.verse.version}</Small>
          </View>
          <Text style={styles.verseText}>{content.verse.text}</Text>
          {place && (
            <LinkButton
              color={colors.crimson}
              onPress={() => router.push({
                pathname: '/bible/[book]/[chapter]',
                params: { book: place.book, chapter: String(place.chapter), verse: String(place.verse ?? '') },
              })}
            >
              Lire le chapitre
            </LinkButton>
          )}
          {place?.verse && (
            <FavoriteButton
              key={`${content.verse.reference}${favorite}`} color={colors.crimson} name={content.verse.reference} kept={favorite}
              place={{ book: place.book, chapter: place.chapter, verse: place.verse }}
            />
          )}
          <Part title="Comprendre" text={content.explanation} />
          <Part title="Prier" text={content.prayer} />
          <Part title="Méditer" text={content.meditation} />
          <Part title="Agir aujourd’hui" text={content.action} />
          {!content.reviewed && <Small style={styles.dim}>Commentaire provisoire, en attente de relecture.</Small>}
        </View>
        <Button onPress={() => router.push('/bible')}>Ouvrir la Bible</Button>
        <View>
          <LinkButton onPress={() => router.push('/favoris')}>Mes favoris</LinkButton>
          <LinkButton onPress={logout}>Se déconnecter</LinkButton>
          <LinkButton onPress={confirmDelete}>Supprimer mon compte</LinkButton>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Part({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text accessibilityRole="header" style={styles.partTitle}>{title}</Text>
      <Body style={{ color: colors.ink }}>{frenchSpacing(text)}</Body>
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
