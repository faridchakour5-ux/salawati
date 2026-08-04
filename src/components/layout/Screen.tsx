import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/ThemeProvider';
import { layout, spacing } from '@/theme/tokens';
import { useResponsive } from '@/theme/useResponsive';

export interface ScreenProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Paints the sunken tone — used by grouped/settings-style pages. */
  tone?: 'bg' | 'surface';
}

/** Root container: applies the themed background and nothing else. */
export function Screen({ children, style, tone = 'bg' }: ScreenProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: tone === 'bg' ? theme.colors.bg : theme.colors.surface },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Defaults to `router.back()`. */
  onBack?: () => void;
  showBack?: boolean;
  right?: React.ReactNode;
  /** Sticks a hairline under the header — off for headers over a hero image. */
  bordered?: boolean;
  transparent?: boolean;
}

/**
 * Header for pushed (stack) screens.
 *
 * Deliberately not the navigator's built-in header: this one shares the app's
 * type ramp, gutters and icon buttons, so a pushed page never looks like it
 * came from a different product.
 */
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  showBack = true,
  right,
  bordered = true,
  transparent = false,
}: ScreenHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { gutter } = useResponsive();

  return (
    <View
      style={[
        styles.header,
        {
          paddingTop: insets.top,
          paddingHorizontal: gutter,
          backgroundColor: transparent ? 'transparent' : theme.colors.bg,
          borderBottomWidth: bordered ? StyleSheet.hairlineWidth * 2 : 0,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.headerRow}>
        {showBack ? (
          <IconButton
            icon={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'}
            accessibilityLabel="Retour"
            onPress={onBack ?? (() => router.back())}
            style={styles.back}
          />
        ) : (
          <View style={styles.back} />
        )}

        <View style={styles.headerTitle}>
          <Text variant="headline" weight="bold" numberOfLines={1} align="center">
            {title}
          </Text>
          {subtitle && (
            <Text variant="caption" color="muted" numberOfLines={1} align="center">
              {subtitle}
            </Text>
          )}
        </View>

        <View style={styles.right}>{right}</View>
      </View>
    </View>
  );
}

/** Page section with the standard gutter and vertical rhythm. */
export function Section({
  children,
  style,
  gutter: useGutter = true,
  gap = spacing.lg,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gutter?: boolean;
  gap?: number;
}) {
  const { gutter } = useResponsive();
  return (
    <View style={[{ paddingHorizontal: useGutter ? gutter : 0, gap }, style]}>{children}</View>
  );
}

/** Centres and clamps content on tablets so lines never run edge to edge. */
export function ContentWidth({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { isTablet } = useResponsive();
  if (!isTablet) return <>{children}</>;
  return (
    <View style={[{ width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' }, style]}>
      {children}
    </View>
  );
}

/** Chevron-terminated row used by the account and settings screens. */
export function ListRow({
  icon,
  label,
  value,
  onPress,
  tone = 'default',
  right,
  badge,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  tone?: 'default' | 'danger';
  right?: React.ReactNode;
  badge?: number;
}) {
  const theme = useTheme();
  const color = tone === 'danger' ? theme.colors.danger : theme.colors.text;

  const Wrapper = onPress ? PressableScale : View;

  return (
    <Wrapper
      onPress={onPress}
      scaleTo={0.99}
      accessibilityLabel={label}
      style={styles.listRow}
    >
      <View style={[styles.listIcon, { backgroundColor: theme.colors.surfaceAlt }]}>
        <Ionicons name={icon} size={17} color={tone === 'danger' ? theme.colors.danger : theme.colors.textSecondary} />
      </View>

      <Text variant="body" weight="medium" style={{ flex: 1, color }} numberOfLines={1}>
        {label}
      </Text>

      {badge !== undefined && badge > 0 && (
        <View style={[styles.listBadge, { backgroundColor: theme.colors.sale }]}>
          <Text variant="caption" weight="bold" style={{ color: '#FFF', fontSize: 10 }}>
            {badge}
          </Text>
        </View>
      )}

      {value && (
        <Text variant="callout" color="muted" numberOfLines={1}>
          {value}
        </Text>
      )}

      {right ?? (onPress ? <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} /> : null)}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  header: {
    zIndex: 10,
  },
  headerRow: {
    height: layout.headerCollapsed,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  back: {
    width: 40,
  },
  headerTitle: {
    flex: 1,
  },
  right: {
    minWidth: 40,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: spacing.xs,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  listIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
