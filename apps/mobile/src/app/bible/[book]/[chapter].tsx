import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { bookNames, colors, type BiblePlace } from '@gdc/shared';
import { Screen, Waiting } from '@/components/screen';
import { FavoriteButton } from '@/components/favorite-button';
import { Button, fonts, LinkButton, Small } from '@/components/ui';
import { api } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

export default function Chapter() {
  const { book, chapter, verse } = useLocalSearchParams<{ book: string; chapter: string; verse?: string }>();
  const { data, error, retry } = useLoad(useCallback(() => api.bible.chapter(book, Number(chapter)), [book, chapter]));
  const [selected, setSelected] = useState<number>();
  const [favorites, setFavorites] = useState<number[]>([]);
  useEffect(() => {
    let current = true;
    setSelected(undefined);
    setFavorites([]);
    // Le chapitre reste lisible même si les favoris ne répondent pas.
    api.favorites.chapter(book, Number(chapter)).then((list) => current && setFavorites(list.map((f) => f.verse)), () => undefined);
    return () => { current = false; };
  }, [book, chapter]);
  const scroll = useRef<ScrollViewInstance>(null);
  // Remplace l'écran : « Retour » ramène à la liste, pas à chaque chapitre parcouru.
  const turn = (p: BiblePlace) => router.replace({
    pathname: '/bible/[book]/[chapter]', params: { book: p.book, chapter: String(p.chapter) },
  });
  const label = (p: BiblePlace) => `${bookNames[p.book]} ${p.chapter}`;

  return (
    <Screen back="Retour">
      {!data ? <Waiting error={error} retry={retry} /> : (
        <ScrollView ref={scroll} key={`${book}${chapter}`} style={styles.leaf} contentContainerStyle={styles.content}>
          <View style={styles.head} accessible accessibilityRole="header" accessibilityLabel={`${bookNames[book]} ${chapter}`}>
            <Text style={styles.chapter}>{chapter}</Text>
            <Text style={styles.book}>{bookNames[book]}</Text>
          </View>
          {data.verses.map((v) => {
            const target = String(v.verse) === verse;
            const chosen = selected === undefined ? target : v.verse === selected;
            const kept = favorites.includes(v.verse);
            return (
              <Text
                key={v.verse} style={[styles.verse, chosen && styles.chosen]}
                accessibilityLabel={`Verset ${v.verse}${kept ? ', dans vos favoris' : ''}. ${v.text}`}
                accessibilityHint="Touchez pour l’ajouter aux favoris ou l’en retirer"
                onPress={() => setSelected(v.verse === selected ? undefined : v.verse)}
                onLayout={target ? (e) => scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 120), animated: false }) : undefined}
              >
                <Text style={[styles.number, kept && styles.kept]}>{kept ? `\u00a0${v.verse}\u00a0` : v.verse}</Text>{' '}{v.text}
              </Text>
            );
          })}
          <Small style={styles.source}>Louis Segond 1910</Small>
          {data.next && <Button onPress={() => turn(data.next!)}>{label(data.next)}</Button>}
          {data.previous && <LinkButton color={colors.crimson} onPress={() => turn(data.previous!)}>{label(data.previous)}</LinkButton>}
        </ScrollView>
      )}
      {selected !== undefined && (
        <SafeAreaView edges={['bottom']} style={styles.bar}>
          <Text style={styles.barName} accessibilityLiveRegion="polite">{`${bookNames[book]} ${chapter}:${selected}`}</Text>
          <FavoriteButton
            key={selected} name={`${bookNames[book]} ${chapter}:${selected}`}
            place={{ book, chapter: Number(chapter), verse: selected }} kept={favorites.includes(selected)}
            onChange={(on) => setFavorites((list) => (on ? [...list, selected] : list.filter((n) => n !== selected)))}
          />
          <LinkButton onPress={() => setSelected(undefined)}>Fermer</LinkButton>
        </SafeAreaView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  leaf: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: 22, paddingBottom: 56, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  chapter: { fontFamily: fonts.title, fontSize: 54, lineHeight: 64, color: colors.crimson },
  book: { flexShrink: 1, fontFamily: fonts.title, fontSize: 22, lineHeight: 30, color: colors.crimson },
  verse: { fontFamily: fonts.body, fontSize: 22, lineHeight: 33, color: colors.ink },
  chosen: { backgroundColor: '#F0DCA6' },
  number: { fontFamily: fonts.uiStrong, fontSize: 13, color: colors.crimson },
  kept: { color: colors.ivory, backgroundColor: colors.crimson },
  bar: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 16,
    paddingHorizontal: 20, paddingVertical: 4, backgroundColor: colors.night,
  },
  barName: { fontFamily: fonts.uiStrong, fontSize: 15, color: colors.ivory },
  source: { color: colors.inkDim, marginVertical: 10 },
});
