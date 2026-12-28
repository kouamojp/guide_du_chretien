import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { bookNames, colors, type BiblePlace } from '@gdc/shared';
import { Screen, Waiting } from '@/components/screen';
import { Button, fonts, LinkButton, Small } from '@/components/ui';
import { api } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

export default function Chapter() {
  const { book, chapter, verse } = useLocalSearchParams<{ book: string; chapter: string; verse?: string }>();
  const { data, error, retry } = useLoad(useCallback(() => api.bible.chapter(book, Number(chapter)), [book, chapter]));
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
            const chosen = String(v.verse) === verse;
            return (
              <Text
                key={v.verse} style={[styles.verse, chosen && styles.chosen]}
                onLayout={chosen ? (e) => scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 120), animated: false }) : undefined}
              >
                <Text style={styles.number}>{v.verse} </Text>{v.text}
              </Text>
            );
          })}
          <Small style={styles.source}>Louis Segond 1910</Small>
          {data.next && <Button onPress={() => turn(data.next!)}>{label(data.next)}</Button>}
          {data.previous && <LinkButton color={colors.crimson} onPress={() => turn(data.previous!)}>{label(data.previous)}</LinkButton>}
        </ScrollView>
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
  source: { color: colors.inkDim, marginVertical: 10 },
});
