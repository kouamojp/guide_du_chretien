import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, colors, formatDay, type TodayResponse } from '@gdc/shared';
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

  useEffect(() => {
    void load();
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
            <Title>Le verset n&apos;a pas pu s&apos;afficher</Title>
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

  const { user, content } = data;
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      >
        <Body style={{ color: colors.ivoryDim }}>{formatDay(content.date)}, thème : {content.theme.toLowerCase()}</Body>
        <Title>Bonjour {user.name}</Title>
        {!!error && <ErrorText>{error}</ErrorText>}
        {!content.reviewed && (
          <Small style={styles.notice}>
            Commentaire provisoire, en attente de relecture. Le texte biblique est celui de l&apos;édition indiquée.
          </Small>
        )}
        <View style={styles.verse}>
          <Text style={styles.verseText}>{content.verse.text}</Text>
          <Small style={{ color: colors.goldLight }}>{content.verse.reference}, {content.verse.version}</Small>
        </View>
        <Part title="Comprendre" text={content.explanation} />
        <Part title="Prier" text={content.prayer} />
        <Part title="Méditer" text={content.meditation} />
        <View style={styles.action}><Part title="Agir aujourd'hui" text={content.action} /></View>
        <View>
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
      <Body>{text}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  center: { justifyContent: 'center', padding: 20, gap: 16 },
  content: { padding: 20, paddingBottom: 56, gap: 22 },
  notice: { padding: 12, borderRadius: 6, backgroundColor: colors.surface },
  verse: { paddingVertical: 24, gap: 14, borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(201,168,76,0.35)' },
  verseText: { fontFamily: fonts.verse, fontSize: 28, lineHeight: 40, color: colors.ivory },
  partTitle: { fontFamily: fonts.title, fontSize: 17, lineHeight: 26, color: colors.goldLight },
  action: { padding: 18, borderRadius: 8, backgroundColor: colors.surfaceRaised },
});
