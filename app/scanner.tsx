import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen, ScreenHeader } from '@/components/layout/Screen';
import { ProductRow } from '@/components/product/ProductRow';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/Toast';
import { Product } from '@/domain/models';
import { useCartStore } from '@/store/cartStore';
import { useProducts } from '@/store/catalogStore';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, typeScale } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';
import { formatBarcode, formatMoney } from '@/utils/format';

/**
 * ISBN / EAN scanner.
 *
 * The camera is the fast path, but it is never the *only* path: a keyboard
 * entry field and a “scan an example” action keep the screen usable on the
 * web build, on a denied permission, and on a device whose camera is busy.
 */
export default function ScannerScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const { gutter } = useResponsive();

  const products = useProducts();
  const addToCart = useCartStore((s) => s.add);

  const [permission, requestPermission] = useCameraPermissions();
  const [manualCode, setManualCode] = useState('');
  const [match, setMatch] = useState<Product | null>(null);
  const [lastCode, setLastCode] = useState<string | null>(null);
  const cooldown = useRef(false);

  const sweep = useSharedValue(0);
  useEffect(() => {
    sweep.value = withRepeat(
      withTiming(1, { duration: 2100, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [sweep]);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sweep.value * 176 }],
    opacity: 0.35 + (1 - Math.abs(sweep.value - 0.5) * 2) * 0.65,
  }));

  const resolve = useCallback(
    (code: string) => {
      const clean = code.trim();
      setLastCode(clean);
      const found = products.find((p) => p.barcode === clean || p.sku === clean.toUpperCase());
      setMatch(found ?? null);
      if (found) {
        toast.show({
          title: 'Produit identifié',
          message: found.name,
          tone: 'success',
          icon: 'barcode',
        });
      } else {
        toast.show({
          title: 'Code inconnu',
          message: `${formatBarcode(clean)} n’est pas encore au catalogue.`,
          tone: 'warning',
        });
      }
    },
    [products, toast],
  );

  /* Debounce: a barcode frame fires many times a second. */
  const onScanned = useCallback(
    ({ data }: { data: string }) => {
      if (cooldown.current) return;
      cooldown.current = true;
      resolve(data);
      setTimeout(() => {
        cooldown.current = false;
      }, 1800);
    },
    [resolve],
  );

  const cameraReady = permission?.granted && Platform.OS !== 'web';

  return (
    <Screen>
      <ScreenHeader
        title="Scanner"
        subtitle="ISBN · EAN-13 · QR"
        right={
          <PressableScale
            onPress={() => resolve(products[Math.floor(products.length / 3)].barcode)}
            accessibilityLabel="Simuler un scan"
            style={styles.demoButton}
          >
            <Text variant="caption" weight="bold" color="primary" uppercase>
              Démo
            </Text>
          </PressableScale>
        }
      />

      <View style={[styles.body, { paddingHorizontal: gutter, paddingBottom: insets.bottom + spacing.xl }]}>
        {/* Viewfinder */}
        <View style={[styles.viewfinder, { backgroundColor: theme.colors.surfaceSunken }]}>
          {cameraReady ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'qr', 'code128'] }}
              onBarcodeScanned={onScanned}
            />
          ) : (
            <View style={styles.cameraFallback}>
              <Ionicons name="camera-outline" size={34} color={theme.colors.textMuted} />
              <Text variant="footnote" color="secondary" align="center" style={{ maxWidth: 260 }}>
                {Platform.OS === 'web'
                  ? 'La caméra n’est pas disponible dans cette version web. Saisissez le code ci-dessous ou utilisez « Démo ».'
                  : 'Autorisez l’accès à la caméra pour scanner un code-barres.'}
              </Text>
              {Platform.OS !== 'web' && !permission?.granted && (
                <Button label="Autoriser la caméra" size="sm" onPress={requestPermission} />
              )}
            </View>
          )}

          {/* Reticle */}
          <View style={styles.reticle} pointerEvents="none">
            <Corner style={{ top: 0, left: 0 }} />
            <Corner style={{ top: 0, right: 0, transform: [{ scaleX: -1 }] }} />
            <Corner style={{ bottom: 0, left: 0, transform: [{ scaleY: -1 }] }} />
            <Corner style={{ bottom: 0, right: 0, transform: [{ scaleX: -1 }, { scaleY: -1 }] }} />
            <Animated.View style={[styles.sweep, { backgroundColor: theme.colors.sale }, sweepStyle]} />
          </View>
        </View>

        {/* Manual entry */}
        <View style={styles.manual}>
          <View style={[styles.field, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            <Ionicons name="keypad-outline" size={18} color={theme.colors.textMuted} />
            <TextInput
              value={manualCode}
              onChangeText={setManualCode}
              onSubmitEditing={() => resolve(manualCode)}
              placeholder="Saisir un ISBN ou une référence"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="numbers-and-punctuation"
              returnKeyType="search"
              accessibilityLabel="Code-barres"
              style={[
                styles.input,
                { color: theme.colors.text, fontFamily: typeScale.body.family, fontSize: typeScale.body.fontSize },
              ]}
            />
          </View>
          <Button label="Chercher" onPress={() => resolve(manualCode)} disabled={manualCode.trim().length < 4} />
        </View>

        {/* Result */}
        {match ? (
          <Animated.View
            entering={FadeInDown.springify().damping(18)}
            style={[styles.result, { backgroundColor: theme.colors.surface, borderColor: theme.colors.success }]}
          >
            <View style={styles.resultHead}>
              <Badge label="Identifié" tone="success" icon="checkmark-circle" />
              <Text variant="caption" color="muted">
                {formatBarcode(match.barcode)}
              </Text>
            </View>

            <ProductRow product={match} showRating={false} subtitle={`Rayon ${match.shelf}`} />

            <View style={styles.resultActions}>
              <Button
                label="Ajouter au panier"
                icon="bag-add-outline"
                style={{ flex: 1 }}
                onPress={() => {
                  addToCart(match);
                  toast.show({
                    title: 'Ajouté au panier',
                    message: `${match.name} · ${formatMoney(match.price)}`,
                    tone: 'success',
                    action: { label: 'Panier', onPress: () => router.push('/(shop)/cart') },
                  });
                }}
              />
              <Button
                label="Fiche"
                variant="secondary"
                onPress={() => router.push(`/product/${match.id}`)}
              />
            </View>
          </Animated.View>
        ) : lastCode ? (
          <Animated.View
            entering={FadeIn.duration(240)}
            style={[styles.result, { backgroundColor: theme.colors.surface, borderColor: theme.colors.warning }]}
          >
            <Badge label="Code inconnu" tone="warning" icon="alert-circle" />
            <Text variant="subhead" weight="semibold">
              {formatBarcode(lastCode)}
            </Text>
            <Text variant="caption" color="secondary">
              Ce code n’est pas au catalogue. Créez la fiche produit depuis le back-office : les
              informations ISBN seront pré-remplies automatiquement.
            </Text>
            <Button
              label="Créer la fiche produit"
              variant="secondary"
              icon="add-circle-outline"
              fullWidth
              onPress={() => router.push('/(admin)/products')}
            />
          </Animated.View>
        ) : (
          <View style={[styles.hint, { borderColor: theme.colors.border }]}>
            <Ionicons name="information-circle-outline" size={17} color={theme.colors.textMuted} />
            <Text variant="caption" color="secondary" style={{ flex: 1 }}>
              Cadrez le code-barres au dos du livre. Le scan alimente aussi les entrées de stock et
              l’inventaire côté back-office.
            </Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

function Corner({ style }: { style: object }) {
  const theme = useTheme();
  return (
    <View style={[styles.corner, { borderColor: theme.colors.sale }, style]} />
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingTop: spacing.lg,
    gap: spacing.lg,
  },
  viewfinder: {
    height: 260,
    borderRadius: radius.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraFallback: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  reticle: {
    position: 'absolute',
    width: '72%',
    height: 190,
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 6,
  },
  sweep: {
    position: 'absolute',
    left: 6,
    right: 6,
    height: 2,
    borderRadius: 1,
  },
  manual: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: 46,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  input: {
    flex: 1,
    padding: 0,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  result: {
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    gap: spacing.md,
  },
  resultHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  hint: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  demoButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
