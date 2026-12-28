import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { ApiError, createClient, type LoginInput, type RegisterInput } from '@gdc/shared';

const KEY = 'gdc_session';

// En développement, l'API tourne sur l'ordinateur qui sert l'application.
const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
// Dans l'émulateur Android, 10.0.2.2 désigne l'ordinateur ; localhost désignerait l'émulateur lui-même.
const devHost = Platform.OS === 'android' && ['localhost', '127.0.0.1'].includes(host) ? '10.0.2.2' : host;
const baseUrl = process.env.EXPO_PUBLIC_API_URL || `http://${devHost}:4000`;

let token: string | null = null;
export const api = createClient({ baseUrl, client: 'mobile', getToken: () => token });

function useSessionValue() {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    SecureStore.getItemAsync(KEY)
      .catch(() => null)
      .then((stored) => {
        token = stored;
        setSignedIn(!!stored);
        setReady(true);
      });
  }, []);

  return useMemo(() => {
    async function save(next: string | null) {
      token = next;
      if (next) await SecureStore.setItemAsync(KEY, next);
      else await SecureStore.deleteItemAsync(KEY);
      setSignedIn(!!next);
    }
    return {
      ready,
      signedIn,
      register: async (input: RegisterInput) => save((await api.register(input)).token ?? null),
      login: async (input: LoginInput) => save((await api.login(input)).token ?? null),
      logout: async () => {
        // Hors connexion, on déconnecte quand même l'appareil.
        await api.logout().catch(() => undefined);
        await save(null);
      },
      deleteAccount: async () => {
        await api.deleteAccount();
        await save(null);
      },
      today: async () => {
        try {
          return await api.today();
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) await save(null);
          throw e;
        }
      },
    };
  }, [ready, signedIn]);
}

const SessionContext = createContext<ReturnType<typeof useSessionValue> | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  return <SessionContext value={useSessionValue()}>{children}</SessionContext>;
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession doit être utilisé dans SessionProvider.');
  return session;
}
