import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ApiError, bookNames, colors, type Favorite } from '@gdc/shared';
import { FavoriteButton } from '@/components/favorite-button';
import { Screen, Waiting } from '@/components/screen';
import { Body, Button, fonts, Title } from '@/components/ui';
import { api } from '@/lib/session';

const nameOf = (f: Favorite) => `${bookNames[f.book]} ${f.chapter}:${f.verse}`;

/** Un verset retiré reste affiché jusqu'au prochain passage : on peut encore se raviser. */
export default function Favorites() {
  const [data, setData] = useState<{ list: Favorite[]; visit: number }>();
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api.favorites.list().then(
      (list) => setData((old) => ({ list, visit: (old?.visit ?? 0) + 1 })),
      (e: unknown) => setError(e instanceof ApiError ? e.message : 'Une erreur est survenue.'),
    );
  }, []);
  useFocusEffect(load);

  return (
    <Screen back="Retour">
      {!data ? <Waiting error={error} retry={load} /> : (
        <FlatList
          data={data.list}
          keyExtractor={(f) => `${data.visit} ${nameOf(f)}`}
          contentContainerStyle={styles.list}
          ListHeaderComponent={<Title>Mes favoris</Title>}
          ListEmptyComponent={(
            <View style={styles.empty}>
              <Body>Aucun verset gardé pour l’instant. Pendant votre lecture, touchez un verset pour l’ajouter ici.</Body>
              <Button onPress={() => router.push('/bible')}>Ouvrir la Bible</Button>
            </View>
          )}
          renderItem={({ item }) => (
            <View style={styles.item}>
              <Pressable
                accessibilityRole="button" style={({ pressed }) => pressed && styles.pressed}
                onPress={() => router.push({
                  pathname: '/bible/[book]/[chapter]',
                  params: { book: item.book, chapter: String(item.chapter), verse: String(item.verse) },
                })}
              >
                <Text style={styles.place}>{nameOf(item)}</Text>
                <Body>{item.text}</Body>
              </Pressable>
              <FavoriteButton place={item} name={nameOf(item)} kept />
            </View>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingBottom: 56, gap: 12 },
  empty: { gap: 16 },
  item: { paddingTop: 14, borderTopWidth: 1, borderColor: 'rgba(201,168,76,0.25)' },
  pressed: { opacity: 0.6 },
  place: { fontFamily: fonts.uiStrong, fontSize: 15, lineHeight: 24, color: colors.goldLight },
});
