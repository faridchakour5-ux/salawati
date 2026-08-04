import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Logo } from '@/components/layout/Logo';
import { Screen } from '@/components/layout/Screen';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { DEMO_ACCOUNTS } from '@/data/seed';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, isStaffRole } from '@/domain/permissions';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';

/**
 * Sign-in.
 *
 * The demo-account switcher is deliberately part of the screen rather than
 * hidden behind a gesture: the whole point of this build is that a reviewer
 * can see the caissier's view and the admin's view without hunting for
 * credentials.
 */
export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const signIn = useAuthStore((s) => s.signIn);
  const signInAs = useAuthStore((s) => s.signInAs);
  const pending = useAuthStore((s) => s.pending);
  const error = useAuthStore((s) => s.error);

  const [email, setEmail] = useState('client@salawati.ma');
  const [password, setPassword] = useState('salawati');

  const submit = async () => {
    const ok = await signIn(email, password);
    if (ok) {
      toast.show({ title: 'Bienvenue !', message: 'Connexion réussie.', tone: 'success' });
      router.replace('/(shop)');
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + spacing.lg, paddingHorizontal: gutter, paddingBottom: insets.bottom + spacing['4xl'] },
          ]}
        >
          <View style={styles.topBar}>
            <IconButton icon="close" accessibilityLabel="Fermer" onPress={() => router.replace('/(shop)')} />
          </View>

          <Animated.View entering={FadeInDown.duration(360)} style={styles.brand}>
            <Logo size={58} />
            <Text variant="display" weight="extrabold" style={styles.wordmark}>
              SALAWATI
            </Text>
            <Text variant="callout" color="secondary" align="center">
              Votre librairie et papeterie, dans la poche.
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(80).duration(360)} style={styles.form}>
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
            />
            <Input
              label="Mot de passe"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
              autoComplete="password"
              icon="lock-closed-outline"
              size="lg"
              error={error}
            />

            <PressableScale
              onPress={() =>
                toast.show({
                  title: 'Réinitialisation',
                  message: 'Un lien vous sera envoyé par e-mail.',
                  tone: 'info',
                })
              }
              accessibilityLabel="Mot de passe oublié"
              style={styles.forgot}
            >
              <Text variant="footnote" weight="semibold" color="primary">
                Mot de passe oublié ?
              </Text>
            </PressableScale>

            <Button label="Se connecter" size="lg" fullWidth loading={pending} onPress={submit} />

            <View style={styles.separator}>
              <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
              <Text variant="caption" color="muted" uppercase>
                ou
              </Text>
              <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
            </View>

            <Button
              label="Continuer sans compte"
              variant="secondary"
              size="lg"
              fullWidth
              icon="arrow-forward"
              iconPosition="trailing"
              onPress={() => router.replace('/(shop)')}
            />
          </Animated.View>

          {/* Demo accounts */}
          <Animated.View entering={FadeInDown.delay(160).duration(360)} style={styles.demo}>
            <Text variant="overline" color="muted" uppercase>
              Comptes de démonstration · mot de passe « salawati »
            </Text>
            <View style={styles.demoGrid}>
              {DEMO_ACCOUNTS.map((account) => (
                <PressableScale
                  key={account.id}
                  onPress={() => {
                    signInAs(account.role);
                    toast.show({
                      title: `Connecté · ${ROLE_LABELS[account.role]}`,
                      message: account.fullName,
                      tone: 'success',
                    });
                    router.replace(isStaffRole(account.role) ? '/(admin)' : '/(shop)');
                  }}
                  scaleTo={0.96}
                  accessibilityLabel={`Se connecter comme ${ROLE_LABELS[account.role]}`}
                  style={[
                    styles.demoCard,
                    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  ]}
                >
                  <View style={[styles.demoIcon, { backgroundColor: theme.colors.primarySoft }]}>
                    <Ionicons
                      name={
                        account.role === 'admin'
                          ? 'shield-checkmark-outline'
                          : account.role === 'manager'
                            ? 'briefcase-outline'
                            : account.role === 'cashier'
                              ? 'card-outline'
                              : account.role === 'staff'
                                ? 'cube-outline'
                                : 'person-outline'
                      }
                      size={16}
                      color={theme.colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="footnote" weight="bold">
                      {ROLE_LABELS[account.role]}
                    </Text>
                    <Text variant="caption" color="muted" numberOfLines={1}>
                      {account.email}
                    </Text>
                  </View>
                </PressableScale>
              ))}
              <PressableScale
                onPress={() => {
                  signInAs('customer');
                  router.replace('/(shop)');
                }}
                scaleTo={0.96}
                accessibilityLabel="Se connecter comme client"
                style={[styles.demoCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              >
                <View style={[styles.demoIcon, { backgroundColor: theme.colors.primarySoft }]}>
                  <Ionicons name="person-outline" size={16} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="footnote" weight="bold">
                    Client
                  </Text>
                  <Text variant="caption" color="muted" numberOfLines={1}>
                    {ROLE_DESCRIPTIONS.customer}
                  </Text>
                </View>
              </PressableScale>
            </View>
          </Animated.View>

          <View style={styles.footer}>
            <Text variant="footnote" color="secondary">
              Pas encore de compte ?
            </Text>
            <PressableScale onPress={() => router.push('/(auth)/register')} accessibilityLabel="Créer un compte">
              <Text variant="footnote" weight="bold" color="primary">
                Créer un compte
              </Text>
            </PressableScale>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing['2xl'],
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  brand: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  wordmark: {
    letterSpacing: 3,
    marginTop: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  forgot: {
    alignSelf: 'flex-end',
    marginTop: -spacing.sm,
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth * 2,
  },
  demo: {
    gap: spacing.md,
  },
  demoGrid: {
    gap: spacing.sm,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  demoIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
});
