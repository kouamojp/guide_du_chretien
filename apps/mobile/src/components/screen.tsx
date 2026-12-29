import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@gdc/shared';
import { useLang } from '@/lib/lang';
import { Body, Button, LinkButton } from './ui';

export function Screen({ children }: { children: ReactNode }) {
  const { t } = useLang();
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.bar}>
        <LinkButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>{t.back}</LinkButton>
      </View>
      {children}
    </SafeAreaView>
  );
}

export function Waiting({ error, retry }: { error?: string; retry: () => void }) {
  const { t } = useLang();
  return (
    <View style={styles.waiting}>
      {error
        ? <><Body>{error}</Body><Button onPress={retry}>{t.retry}</Button></>
        : <ActivityIndicator color={colors.gold} size="large" accessibilityLabel={t.loading} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  bar: { paddingHorizontal: 20, alignItems: 'flex-start' },
  waiting: { flex: 1, justifyContent: 'center', padding: 20, gap: 16 },
});
