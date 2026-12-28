import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { bookNames, colors, markWords, parseReference, searchWords, type BiblePlace, type BibleSearch } from '@gdc/shared';
import { Screen, Waiting } from '@/components/screen';
import { Body, Button, ErrorText, Field, fonts, LinkButton, Small, Title } from '@/components/ui';
import { api } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

const nameOf = (p: BiblePlace) => `${bookNames[p.book]} ${p.chapter}${p.verse ? `:${p.verse}` : ''}`;
const open = (p: BiblePlace) => router.push({
  pathname: '/bible/[book]/[chapter]',
  params: { book: p.book, chapter: String(p.chapter), verse: String(p.verse ?? '') },
});

export default function Bible() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [hint, setHint] = useState('');

  function search() {
    const q = text.trim();
    const usable = !q || searchWords(q).length > 0 || parseReference(q) !== null;
    setHint(usable ? '' : 'Écrivez un mot d’au moins deux lettres, ou une référence comme Jean 3:16.');
    if (usable) setQuery(q);
  }

  return (
    <Screen back="Retour">
      <View style={styles.head}>
        <Title>La Bible</Title>
        <Field
          label="Chercher un mot ou un passage" placeholder="berger, ou Jean 3:16" onChangeText={setText} maxLength={100}
          returnKeyType="search" autoCorrect={false} autoCapitalize="none" onSubmitEditing={search}
        />
        {!!hint && <ErrorText>{hint}</ErrorText>}
      </View>
      {query ? <Results key={query} query={query} onClose={() => setQuery('')} /> : <Books />}
    </Screen>
  );
}

function Books() {
  const { data, error, retry } = useLoad(api.bible.books);
  if (!data) return <Waiting error={error} retry={retry} />;
  const split = data.findIndex((b) => b.book === 'MAT');
  return (
    <SectionList
      sections={[{ title: 'Ancien Testament', data: data.slice(0, split) }, { title: 'Nouveau Testament', data: data.slice(split) }]}
      keyExtractor={(b) => b.book}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.list}
      renderSectionHeader={({ section }) => <Text accessibilityRole="header" style={styles.section}>{section.title}</Text>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button" style={({ pressed }) => [styles.book, pressed && styles.pressed]}
          onPress={() => router.push({ pathname: '/bible/[book]', params: { book: item.book } })}
        >
          <Body>{bookNames[item.book]}</Body>
        </Pressable>
      )}
    />
  );
}

function Results({ query, onClose }: { query: string; onClose: () => void }) {
  const { data, error, retry } = useLoad(useCallback(() => api.bible.search(query), [query]));
  const [more, setMore] = useState<BibleSearch['results']>([]);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function next() {
    setBusy(true);
    setFailed(false);
    try {
      const found = await api.bible.search(query, page + 1);
      setMore((list) => [...list, ...found.results]);
      setPage(page + 1);
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  if (!data) return <Waiting error={error} retry={retry} />;
  const { reference } = data;
  return (
    <FlatList
      data={[...data.results, ...more]}
      keyExtractor={(r) => `${r.book}${r.chapter}:${r.verse}`}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={(
        <View style={styles.summary}>
          {reference && <Button onPress={() => open(reference)}>{`Lire ${nameOf(reference)}`}</Button>}
          {!(reference && data.total === 0) && (
            <Small accessibilityLiveRegion="polite">
              {data.total === 0 ? 'Aucun verset ne contient tous ces mots. Essayez avec un seul mot, ou son début.'
                : `${data.total} ${data.total > 1 ? 'versets' : 'verset'}`}
            </Small>
          )}
          <LinkButton onPress={onClose}>Revenir à la liste des livres</LinkButton>
        </View>
      )}
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button" onPress={() => open(item)} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
          <Text style={styles.place}>{nameOf(item)}</Text>
          <Body>{markWords(item.text, query).map((w, i) => (w.found ? <Text key={i} style={styles.found}>{w.part}</Text> : w.part))}</Body>
        </Pressable>
      )}
      ListFooterComponent={page < data.pages ? (
        <View style={styles.summary}>
          {failed && <ErrorText>La suite n’a pas pu être chargée. Réessayez.</ErrorText>}
          <Button busy={busy} onPress={next}>Voir plus</Button>
        </View>
      ) : undefined}
    />
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 20, paddingBottom: 12, gap: 14 },
  list: { paddingHorizontal: 20, paddingBottom: 56 },
  section: { fontFamily: fonts.title, fontSize: 17, lineHeight: 26, color: colors.goldLight, marginTop: 22, marginBottom: 6 },
  book: { minHeight: 48, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  summary: { gap: 12, paddingVertical: 12 },
  result: { paddingVertical: 14, gap: 4, borderTopWidth: 1, borderColor: 'rgba(201,168,76,0.25)' },
  place: { fontFamily: fonts.uiStrong, fontSize: 15, color: colors.goldLight },
  found: { color: colors.goldLight },
});
