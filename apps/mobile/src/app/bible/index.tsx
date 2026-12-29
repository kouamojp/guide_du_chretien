import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { bookName, colors, markWords, parseReference, placeName, searchWords, type BiblePlace, type BibleSearch } from '@gdc/shared';
import { Screen, Waiting } from '@/components/screen';
import { Body, Button, ErrorText, Field, fonts, LinkButton, Small, Title } from '@/components/ui';
import { useLang } from '@/lib/lang';
import { api } from '@/lib/session';
import { useLoad } from '@/lib/use-load';

const open = (p: BiblePlace) => router.push({
  pathname: '/bible/[book]/[chapter]',
  params: { book: p.book, chapter: String(p.chapter), verse: String(p.verse ?? '') },
});

export default function Bible() {
  const { lang, t } = useLang();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [hint, setHint] = useState('');

  function search() {
    const q = text.trim();
    const usable = !q || searchWords(q).length > 0 || parseReference(q, lang) !== null;
    setHint(usable ? '' : t.errors.searchTooShort);
    if (usable) setQuery(q);
  }

  return (
    <Screen>
      <View style={styles.head}>
        <Title>{t.bible.title}</Title>
        {!!t.frenchOnly.bible && <Small>{t.frenchOnly.bible}</Small>}
        <Field
          label={t.search.label} placeholder={t.search.placeholder} onChangeText={setText} maxLength={100}
          returnKeyType="search" autoCorrect={false} autoCapitalize="none" onSubmitEditing={search}
        />
        {!!hint && <ErrorText>{hint}</ErrorText>}
      </View>
      {query ? <Results key={query} query={query} onClose={() => setQuery('')} /> : <Books />}
    </Screen>
  );
}

function Books() {
  const { lang, t } = useLang();
  const { data, error, retry } = useLoad(api.bible.books);
  if (!data) return <Waiting error={error} retry={retry} />;
  const split = data.findIndex((b) => b.book === 'MAT');
  return (
    <SectionList
      sections={[{ title: t.bible.old, data: data.slice(0, split) }, { title: t.bible.new, data: data.slice(split) }]}
      keyExtractor={(b) => b.book}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.list}
      renderSectionHeader={({ section }) => <Text accessibilityRole="header" style={styles.section}>{section.title}</Text>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button" style={({ pressed }) => [styles.book, pressed && styles.pressed]}
          onPress={() => router.push({ pathname: '/bible/[book]', params: { book: item.book } })}
        >
          <Body>{bookName(item.book, lang)}</Body>
        </Pressable>
      )}
    />
  );
}

function Results({ query, onClose }: { query: string; onClose: () => void }) {
  const { lang, t } = useLang();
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
          {reference && <Button onPress={() => open(reference)}>{t.search.read(placeName(reference, lang))}</Button>}
          {!(reference && data.total === 0) && (
            <Small accessibilityLiveRegion="polite">
              {data.total === 0 ? t.search.none : t.search.verses(data.total)}
            </Small>
          )}
          <LinkButton onPress={onClose}>{t.search.backToBooks}</LinkButton>
        </View>
      )}
      renderItem={({ item }) => (
        <Pressable accessibilityRole="button" onPress={() => open(item)} style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
          <Text style={styles.place}>{placeName(item, lang)}</Text>
          <Body>{markWords(item.text, query).map((w, i) => (w.found ? <Text key={i} style={styles.found}>{w.part}</Text> : w.part))}</Body>
        </Pressable>
      )}
      ListFooterComponent={page < data.pages ? (
        <View style={styles.summary}>
          {failed && <ErrorText>{t.search.moreFailed}</ErrorText>}
          <Button busy={busy} onPress={next}>{t.search.more}</Button>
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
