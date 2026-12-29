import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps } from 'react-native';
import { colors } from '@gdc/shared';
import { useLang } from '@/lib/lang';

export const fonts = {
  title: 'Cinzel_600SemiBold',
  body: 'CormorantGaramond_500Medium',
  ui: 'Inter_400Regular',
  uiStrong: 'Inter_600SemiBold',
};

export const Title = (props: TextProps) => <Text accessibilityRole="header" {...props} style={[styles.title, props.style]} />;
export const Body = (props: TextProps) => <Text {...props} style={[styles.body, props.style]} />;
export const Small = (props: TextProps) => <Text {...props} style={[styles.small, props.style]} />;
export const ErrorText = (props: TextProps) => <Text accessibilityLiveRegion="polite" {...props} style={[styles.small, styles.error]} />;

export function Button({ children, busy = false, onPress }: { children: string; busy?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {busy ? <ActivityIndicator color={colors.night} /> : <Text style={styles.buttonText}>{children}</Text>}
    </Pressable>
  );
}

export function LinkButton({ children, onPress, color, label, disabled }: {
  children: string; onPress: () => void; color?: string; label?: string; disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.linkPressed]}
    >
      <Text style={[styles.linkText, !!color && { color }]}>{children}</Text>
    </Pressable>
  );
}

export function Field({ label, error, hint, secureTextEntry, ...input }: { label: string; error?: string; hint?: string } & TextInputProps) {
  const { t } = useLang();
  const [shown, setShown] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          placeholderTextColor={colors.ivoryDim}
          selectionColor={colors.gold}
          {...input}
          secureTextEntry={secureTextEntry && !shown}
          style={[styles.input, secureTextEntry && { paddingRight: 100 }, !!error && styles.inputError]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button" accessibilityLabel={shown ? t.auth.hidePassword : t.auth.showPassword}
            onPress={() => setShown(!shown)} style={({ pressed }) => [styles.reveal, pressed && styles.linkPressed]}
          >
            <Text style={styles.linkText}>{shown ? t.auth.hide : t.auth.show}</Text>
          </Pressable>
        )}
      </View>
      <Note error={error} hint={hint} />
    </View>
  );
}

export function Note({ error, hint }: { error?: string; hint?: string }): ReactNode {
  if (error) return <ErrorText>{error}</ErrorText>;
  return hint ? <Small>{hint}</Small> : null;
}

export const styles = StyleSheet.create({
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 38, color: colors.ivory },
  body: { fontFamily: fonts.body, fontSize: 21, lineHeight: 32, color: colors.ivory },
  small: { fontFamily: fonts.ui, fontSize: 14, lineHeight: 21, color: colors.ivoryDim },
  error: { color: colors.error },
  button: { minHeight: 50, borderRadius: 6, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  pressed: { backgroundColor: colors.goldLight },
  buttonText: { fontFamily: fonts.uiStrong, fontSize: 16, color: colors.night },
  linkPressed: { opacity: 0.6 },
  reveal: { position: 'absolute', right: 4, top: 0, minHeight: 50, paddingHorizontal: 12, justifyContent: 'center' },
  link: { minHeight: 48, justifyContent: 'center' },
  linkText: { fontFamily: fonts.ui, fontSize: 15, color: colors.goldLight, textDecorationLine: 'underline' },
  field: { gap: 6 },
  label: { fontFamily: fonts.uiStrong, fontSize: 15, color: colors.ivory },
  input: {
    minHeight: 50, paddingHorizontal: 14, borderRadius: 6, borderWidth: 1, borderColor: colors.line,
    backgroundColor: colors.surface, color: colors.ivory, fontFamily: fonts.ui, fontSize: 16,
  },
  inputError: { borderColor: colors.error },
});
