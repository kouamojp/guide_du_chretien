import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ApiError, colors, fieldErrors, goalKeys, goals, loginSchema, registerSchema,
  type FieldErrors, type Goal, type RegisterInput,
} from '@gdc/shared';
import { useSession } from '@/lib/session';
import { Body, Button, ErrorText, Field, fonts, LinkButton, Note, Small, styles as ui, Title } from './ui';

export function AuthScreen({ mode }: { mode: 'register' | 'login' }) {
  const registering = mode === 'register';
  const session = useSession();
  // Champs non contrôlés : Android garde la main sur le texte pendant la saisie.
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [goal, setGoal] = useState<Goal>();
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setMessage('');
    const login = { email, password };
    const register = { ...login, name, goal, consent, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone };
    const parsed = registering ? registerSchema.safeParse(register) : loginSchema.safeParse(login);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      if (registering) await session.register(register as RegisterInput);
      else await session.login(login);
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError('Une erreur est survenue.', 0);
      setErrors(error.fields);
      if (Object.keys(error.fields).length === 0) setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.brand}>Le Guide du Chrétien</Text>
          <Title>{registering ? 'Créer mon compte' : 'Se connecter'}</Title>
          {registering && <Body style={{ color: colors.ivoryDim }}>Un verset, une explication et une prière pour chaque jour.</Body>}

          {registering && <Field label="Prénom ou nom" onChangeText={setName} autoComplete="name" error={errors.name} />}
          <Field
            label="Adresse e-mail" onChangeText={setEmail} error={errors.email}
            keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email"
          />
          <Field
            label="Mot de passe" onChangeText={setPassword} error={errors.password} secureTextEntry
            autoCapitalize="none" autoComplete={registering ? 'new-password' : 'current-password'}
            hint={registering ? '8 caractères minimum.' : undefined}
          />

          {registering && (
            <>
              <View style={ui.field} accessibilityRole="radiogroup" accessibilityLabel="Mon objectif principal">
                <Text style={ui.label}>Mon objectif principal</Text>
                <View style={styles.choices}>
                  {goalKeys.map((key) => (
                    <Pressable
                      key={key} accessibilityRole="radio" accessibilityState={{ checked: goal === key }}
                      onPress={() => setGoal(key)} style={[styles.choice, goal === key && styles.chosen]}
                    >
                      <Text style={[styles.choiceText, goal === key && { color: colors.night }]}>{goals[key]}</Text>
                    </Pressable>
                  ))}
                </View>
                <Note error={errors.goal} />
              </View>
              <View>
                <Pressable
                  accessibilityRole="checkbox" accessibilityState={{ checked: consent }}
                  onPress={() => setConsent(!consent)} style={styles.consent}
                >
                  <View style={[styles.box, consent && styles.boxChecked]}>{consent && <Text style={styles.tick}>✓</Text>}</View>
                  <Small style={{ flex: 1 }}>
                    J&apos;accepte que mon nom, mon e-mail et mon objectif soient enregistrés pour utiliser l&apos;application. Je peux
                    supprimer mon compte à tout moment.
                  </Small>
                </Pressable>
                <Note error={errors.consent} />
              </View>
            </>
          )}

          {!!message && <ErrorText>{message}</ErrorText>}
          <Button busy={busy} onPress={submit}>{registering ? 'Créer mon compte' : 'Se connecter'}</Button>
          <LinkButton onPress={() => router.replace(registering ? '/connexion' : '/inscription')}>
            {registering ? 'Déjà inscrit ? Se connecter' : 'Pas encore de compte ? Créer mon compte'}
          </LinkButton>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.night },
  content: { padding: 20, paddingBottom: 48, gap: 18 },
  brand: { fontFamily: fonts.title, fontSize: 15, color: colors.gold, marginBottom: 12 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 6, borderWidth: 1, borderColor: '#6d6470', backgroundColor: colors.surface },
  chosen: { backgroundColor: colors.gold, borderColor: colors.gold },
  choiceText: { fontFamily: fonts.ui, fontSize: 15, color: colors.ivory },
  consent: { flexDirection: 'row', gap: 12, minHeight: 48 },
  box: { width: 24, height: 24, borderRadius: 4, borderWidth: 1, borderColor: colors.ivoryDim, alignItems: 'center', justifyContent: 'center' },
  boxChecked: { backgroundColor: colors.gold, borderColor: colors.gold },
  tick: { color: colors.night, fontSize: 16, lineHeight: 20, fontWeight: '700' },
});
