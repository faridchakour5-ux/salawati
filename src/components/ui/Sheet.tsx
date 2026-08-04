import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

import { Text } from './Text';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  /** Fraction of the screen the sheet may occupy. */
  maxHeight?: `${number}%`;
  /** Sticky footer, typically the confirm button. */
  footer?: React.ReactNode;
  scrollable?: boolean;
}

/**
 * Bottom sheet built on the platform Modal.
 *
 * A full gesture-driven sheet would need a native dependency; the surfaces we
 * use it for (filters, sort, quick actions) are short-lived and confirm-driven,
 * so the tap-to-dismiss scrim plus a spring entrance is the right trade.
 */
export function Sheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  maxHeight = '88%',
  footer,
  scrollable = true,
}: SheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const Body = scrollable ? ScrollView : View;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={StyleSheet.absoluteFill}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.scrim }]}
            onPress={onClose}
            accessibilityLabel="Fermer"
            accessibilityRole="button"
          />
        </Animated.View>

        <Animated.View
          entering={SlideInDown.springify().damping(22).mass(0.85)}
          exiting={SlideOutDown.duration(200)}
          style={[
            styles.sheet,
            theme.elevation[4],
            {
              backgroundColor: theme.colors.bgElevated,
              maxHeight,
              paddingBottom: insets.bottom + spacing.lg,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: theme.colors.borderStrong }]} />

          {title && (
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text variant="title3">{title}</Text>
                {subtitle && (
                  <Text variant="footnote" color="secondary" style={{ marginTop: 2 }}>
                    {subtitle}
                  </Text>
                )}
              </View>
              <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Fermer">
                <Ionicons name="close" size={22} color={theme.colors.textSecondary} />
              </Pressable>
            </View>
          )}

          <Body
            style={scrollable ? { flexGrow: 0 } : undefined}
            contentContainerStyle={scrollable ? styles.body : undefined}
            showsVerticalScrollIndicator={false}
          >
            {!scrollable ? <View style={styles.body}>{children}</View> : children}
          </Body>

          {footer && <View style={[styles.footer, { borderTopColor: theme.colors.divider }]}>{footer}</View>}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth * 2,
    paddingTop: spacing.sm,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  body: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
});
