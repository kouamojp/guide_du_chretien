import { Cinzel_600SemiBold } from '@expo-google-fonts/cinzel/600SemiBold';
import { CormorantGaramond_500Medium } from '@expo-google-fonts/cormorant-garamond/500Medium';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { colors } from '@gdc/shared';
import { LangProvider, useLang } from '@/lib/lang';
import { SessionProvider, useSession } from '@/lib/session';

void SplashScreen.preventAutoHideAsync();

export default function Layout() {
  return (
    <LangProvider>
      <SessionProvider>
        <StatusBar style="light" />
        <Screens />
      </SessionProvider>
    </LangProvider>
  );
}

function Screens() {
  const { ready, signedIn } = useSession();
  const { ready: langReady } = useLang();
  const [loaded, fontError] = useFonts({
    Cinzel_600SemiBold, CormorantGaramond_500Medium, Inter_400Regular, Inter_600SemiBold,
  });
  // Une police absente ne doit pas bloquer l'application.
  const show = ready && langReady && (loaded || !!fontError);

  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);

  if (!show) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.night } }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="favoris" />
        <Stack.Screen name="bible/index" />
        <Stack.Screen name="bible/[book]/index" />
        <Stack.Screen name="bible/[book]/[chapter]" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="inscription" />
        <Stack.Screen name="connexion" />
      </Stack.Protected>
    </Stack>
  );
}
