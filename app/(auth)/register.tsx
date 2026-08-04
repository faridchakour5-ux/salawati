import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Screen, ScreenHeader } from '@/components/layout/Screen';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/Progress';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';

/** Scores a password 0–1 across length, case mix, digits and symbols. */
function scorePassword(value: string): { score: number; label: string; tone: 'danger' | 'warning' | 'success' } {
  let score = 0;
  if (value.length >= 8) score += 0.3;
  if (value.length >= 12) score += 0.15;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 0.2;
  if (/\d/.test(value)) score += 0.2;
  if (/[^A-Za-z0-9]/.test(value)) score += 0.15;
  const clamped = Math.min(1, score);
  if (clamped < 0.4) return { score: clamped, label: 'Faible', tone: 'danger' };
  if (clamped < 0.75) return { score: clamped, label: 'Moyen', tone: 'warning' };
  return { score: clamped, label: 'Robuste', tone: 'success' };
}

export default function RegisterScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { gutter } = useResponsive();

  const register = useAuthStore((s) => s.register);
  const pending = useAuthStore((s) => s.pending);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [touched, setTouched] = useState(false);

  const strength = useMemo(() => scorePassword(password), [password]);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const valid = fullName.trim().length > 2 && emailValid && password.length >= 8 && accepted;

  const submit = async () => {
    setTouched(true);
    if (!valid) return;
    await register({ fullName: fullName.trim(), email: email.trim(), password });
    toast.show({
      title: 'Compte créé 🎉',
      message: '100 points de bienvenue ont été ajoutés à votre carte fidélité.',
      tone: 'success',
    });
    router.replace('/(shop)');
  };

  return (
    <Screen>
      <ScreenHeader title="Créer un compte" subtitle="Gratuit, sans engagement" />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        >
          <Animated.View entering={FadeInDown.duration(340)} style={styles.form}>
            <Input
              label="Nom complet"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Sanaa Idrissi"
              autoComplete="name"
              icon="person-outline"
              size="lg"
              error={touched && fullName.trim().length <= 2 ? 'Indiquez votre nom complet.' : null}
            />
            <Input
              label="Adresse e-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="vous@exemple.ma"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              icon="mail-outline"
              size="lg"
              error={touched && !emailValid ? 'Cette adresse e-mail semble invalide.' : null}
            />
            <Input
              label="Téléphone (optionnel)"
              value={phone}
              onChangeText={setPhone}
              placeholder="+212 6.. .. .. .."
              keyboardType="phone-pad"
              icon="call-outline"
              size="lg"
              hint="Utilisé uniquement pour le suivi de livraison."
            />
            <View style={{ gap: spacing.sm }}>
              <Input
                label="Mot de passe"
                value={password}
                onChangeText={setPassword}
                placeholder="8 caractères minimum"
                secureTextEntry
                icon="lock-closed-outline"
                size="lg"
                error={touched && password.length < 8 ? 'Au moins 8 caractères.' : null}
              />
              {password.length > 0 && (
                <View style={styles.strength}>
                  <ProgressBar value={strength.score} tone={strength.tone} height={5} style={{ flex: 1 }} />
                  <Text variant="caption" weight="bold" color={strength.tone === 'danger' ? 'danger' : strength.tone === 'warning' ? 'warning' : 'success'}>
                    {strength.label}
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              onPress={() => setAccepted((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted }}
              accessibilityLabel="Accepter les conditions générales"
              style={styles.consent}
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    backgroundColor: accepted ? theme.colors.primary : 'transparent',
                    borderColor: accepted ? theme.colors.primary : theme.colors.borderStrong,
                  },
                ]}
              >
                {accepted && <Ionicons name="checkmark" size={14} color={theme.colors.onPrimary} />}
              </View>
              <Text variant="caption" color="secondary" style={{ flex: 1 }}>
                J’accepte les conditions générales de vente et la politique de confidentialité de
                Salawati.
              </Text>
            </Pressable>

            <Button
              label="Créer mon compte"
              size="lg"
              fullWidth
              loading={pending}
              disabled={touched && !valid}
              onPress={submit}
            />

            <View style={[styles.perk, { backgroundColor: theme.colors.primarySoft }]}>
              <Ionicons name="gift-outline" size={17} color={theme.colors.primary} />
              <Text variant="caption" color="secondary" style={{ flex: 1 }}>
                100 points de bienvenue offerts, soit 10 DH de réduction dès votre première commande.
              </Text>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: spacing.xl,
    paddingBottom: spacing['5xl'],
  },
  form: {
    gap: spacing.lg,
  },
  strength: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  consent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
  },
});
