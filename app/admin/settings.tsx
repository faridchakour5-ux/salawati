import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';

import { ContentWidth, ListRow, Screen, ScreenHeader } from '@/components/layout/Screen';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ProgressBar } from '@/components/ui/Progress';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { PRIMARY_STORE, STORES } from '@/data/seed';
import { useAuthStore } from '@/store/authStore';
import { useSyncStore } from '@/store/syncStore';
import { ThemePreference, useTheme, useThemePreference } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatRelative } from '@/utils/format';

/**
 * Back-office settings.
 *
 * Grouped by what breaks if you get it wrong: fiscal parameters first,
 * hardware second, data third. Destructive actions live at the bottom behind
 * their own visual treatment.
 */
export default function SettingsScreen() {
  const theme = useTheme();
  const toast = useToast();
  const { gutter } = useResponsive();
  const { preference, setPreference } = useThemePreference();

  const activeStoreId = useAuthStore((s) => s.activeStoreId);
  const online = useSyncStore((s) => s.online);
  const setOnline = useSyncStore((s) => s.setOnline);
  const queue = useSyncStore((s) => s.queue);
  const lastSyncAt = useSyncStore((s) => s.lastSyncAt);
  const flush = useSyncStore((s) => s.flush);

  const [vatRate, setVatRate] = useState('20');
  const [companyName, setCompanyName] = useState('Librairie Salawati SARL');
  const [ice, setIce] = useState('002458761000073');
  const [autoBackup, setAutoBackup] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState(true);
  const [printerConnected, setPrinterConnected] = useState(true);

  const store = STORES.find((s) => s.id === activeStoreId) ?? PRIMARY_STORE;

  return (
    <Screen>
      <ScreenHeader title="Réglages" subtitle={store.name} />

      <ContentWidth style={{ flex: 1 }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingHorizontal: gutter }]}
        >
          {/* Company */}
          <Group title="Entreprise">
            <Input label="Raison sociale" value={companyName} onChangeText={setCompanyName} icon="business-outline" />
            <Input label="ICE" value={ice} onChangeText={setIce} keyboardType="number-pad" icon="document-text-outline" />
            <Input
              label="Taux de TVA par défaut (%)"
              value={vatRate}
              onChangeText={setVatRate}
              keyboardType="number-pad"
              icon="calculator-outline"
              hint="Les livres restent exonérés quel que soit ce réglage."
            />
          </Group>

          {/* Appearance */}
          <Group title="Apparence">
            <SegmentedControl<ThemePreference>
              options={[
                { value: 'light', label: 'Clair' },
                { value: 'dark', label: 'Sombre' },
                { value: 'system', label: 'Système' },
              ]}
              value={preference}
              onChange={setPreference}
              size="sm"
            />
          </Group>

          {/* Hardware */}
          <Group title="Matériel">
            <ListRow
              icon="print-outline"
              label="Imprimante thermique"
              value={printerConnected ? 'Connectée' : 'Hors ligne'}
              right={
                <Switch
                  value={printerConnected}
                  onValueChange={(value) => {
                    setPrinterConnected(value);
                    toast.show({
                      title: value ? 'Imprimante connectée' : 'Imprimante déconnectée',
                      message: 'EPSON TM-T20III · Bluetooth',
                      tone: value ? 'success' : 'warning',
                    });
                  }}
                  trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <ListRow icon="barcode-outline" label="Douchette code-barres" value="USB · prête" />
            <ListRow icon="tablet-portrait-outline" label="Terminal de paiement" value="CMI · appairé" />
            <Button
              label="Imprimer un ticket de test"
              variant="secondary"
              icon="print-outline"
              fullWidth
              onPress={() =>
                toast.show({
                  title: 'Ticket de test envoyé',
                  message: 'Vérifiez la sortie de l’imprimante.',
                  tone: 'success',
                })
              }
            />
          </Group>

          {/* Alerts */}
          <Group title="Alertes">
            <ListRow
              icon="notifications-outline"
              label="Alertes de stock faible"
              right={
                <Switch
                  value={lowStockAlerts}
                  onValueChange={setLowStockAlerts}
                  trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <ListRow icon="mail-outline" label="Rapport quotidien par e-mail" value="08:00" />
            <ListRow icon="megaphone-outline" label="Notifications promotionnelles" value="Activées" />
          </Group>

          {/* Data */}
          <Group title="Données & synchronisation">
            <ListRow
              icon={online ? 'cloud-done-outline' : 'cloud-offline-outline'}
              label="Connexion"
              value={online ? 'En ligne' : 'Hors ligne'}
              right={
                <Switch
                  value={online}
                  onValueChange={setOnline}
                  trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <ListRow
              icon="sync-outline"
              label="Dernière synchronisation"
              value={lastSyncAt ? formatRelative(lastSyncAt) : 'Jamais'}
            />
            <ListRow
              icon="cloud-upload-outline"
              label="Sauvegarde automatique"
              right={
                <Switch
                  value={autoBackup}
                  onValueChange={setAutoBackup}
                  trackColor={{ true: theme.colors.primary, false: theme.colors.borderStrong }}
                  thumbColor="#FFFFFF"
                />
              }
            />

            {queue.length > 0 && (
              <View style={[styles.queue, { backgroundColor: theme.colors.warningSoft }]}>
                <View style={styles.queueHead}>
                  <Ionicons name="cloud-upload-outline" size={17} color={theme.colors.warning} />
                  <Text variant="subhead" weight="semibold" style={{ flex: 1 }}>
                    {queue.length} modification(s) en attente
                  </Text>
                  <Badge label="File locale" tone="warning" />
                </View>
                {queue.slice(0, 3).map((mutation) => (
                  <Text key={mutation.id} variant="caption" color="secondary" numberOfLines={1}>
                    · {mutation.label}
                  </Text>
                ))}
                <ProgressBar value={0.35} tone="warning" />
                <Button label="Synchroniser maintenant" size="sm" onPress={() => void flush()} />
              </View>
            )}

            <Button
              label="Sauvegarder dans le cloud"
              variant="secondary"
              icon="cloud-upload-outline"
              fullWidth
              onPress={() =>
                toast.show({
                  title: 'Sauvegarde chiffrée lancée',
                  message: 'Catalogue, commandes et clients · restauration possible sur tout appareil.',
                  tone: 'success',
                })
              }
            />
          </Group>

          {/* Danger zone */}
          <View style={[styles.danger, { borderColor: theme.colors.danger }]}>
            <Text variant="footnote" weight="bold" uppercase color="danger">
              Zone sensible
            </Text>
            <Text variant="caption" color="secondary">
              Ces actions sont irréversibles et affectent l’ensemble des appareils synchronisés.
            </Text>
            <Button
              label="Réinitialiser les données locales"
              variant="danger"
              icon="trash-outline"
              fullWidth
              onPress={() =>
                toast.show({
                  title: 'Confirmation requise',
                  message: 'Cette action demandera une double validation en production.',
                  tone: 'warning',
                })
              }
            />
          </View>

          <Text variant="caption" color="muted" align="center">
            Salawati ERP v1.0.0 · {store.name}
          </Text>
        </ScrollView>
      </ContentWidth>
    </Screen>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={styles.group}>
      <Text variant="overline" color="muted" uppercase>
        {title}
      </Text>
      <View style={[styles.groupCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing['5xl'],
  },
  group: {
    gap: spacing.md,
  },
  groupCard: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.md,
  },
  queue: {
    padding: spacing.md,
    borderRadius: radius.sm,
    gap: spacing.sm,
  },
  queueHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  danger: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderStyle: 'dashed',
    gap: spacing.md,
  },
});
