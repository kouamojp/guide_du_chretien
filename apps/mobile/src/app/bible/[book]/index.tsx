import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { bookNames, colors } from '@gdc/shared';
import { Screen, Waiting } from '@/components/screen';
import { fonts, Small, Title } from '@/components/ui';
import { api } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

export default function Chapters() {
  const { book } = useLocalSearchParams<{ book: string }>();
  const { data, error, retry } = useLoad(api.bible.books);
  const count = data?.find((b) => b.book === book)?.chapters ?? 0;
  return (
    <Screen back="Retour">
      {!data ? <Waiting error={error} retry={retry} /> : (
        <ScrollView contentContainerStyle={styles.content}>
          <Title>{bookNames[book]}</Title>
          <Small>Choisir un chapitre</Small>
          <View style={styles.grid}>
            {Array.from({ length: count }, (_, i) => String(i + 1)).map((chapter) => (
              <Pressable
                key={chapter} accessibilityRole="button" accessibilityLabel={`Chapitre ${chapter}`}
                onPress={() => router.push({ pathname: '/bible/[book]/[chapter]', params: { book, chapter } })}
                style={({ pressed }) => [styles.chapter, pressed && { backgroundColor: colors.purple }]}
              >
                <Text style={styles.number}>{chapter}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingTop: 0, paddingBottom: 56, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chapter: { width: 54, height: 54, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  number: { fontFamily: fonts.ui, fontSize: 16, color: colors.ivory },
});
