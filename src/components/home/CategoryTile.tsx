import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { PressableScale } from '@/components/ui/Pressable';
import { Text } from '@/components/ui/Text';
import { Category } from '@/domain/models';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';

export interface CategoryTileProps {
  category: Category;
  size: number;
  style?: StyleProp<ViewStyle>;
  showCount?: boolean;
}

/**
 * Category entry point.
 *
 * The tinted square carries the category's accent at low opacity rather than
 * full strength — at grid density, six saturated tiles fight each other and
 * nothing reads. The icon holds the accent, the surface stays calm.
 */
export function CategoryTile({ category, size, style, showCount = true }: CategoryTileProps) {
  const theme = useTheme();
  const router = useRouter();

  return (
    <PressableScale
      onPress={() => router.push(`/category/${category.slug}`)}
      scaleTo={0.94}
      accessibilityLabel={`Catégorie ${category.name}, ${category.productCount} produits`}
      style={[{ width: size }, styles.root, style]}
    >
      <View
        style={[
          styles.tile,
          {
            width: size,
            height: size,
            borderRadius: radius.md,
            backgroundColor: theme.scheme === 'dark' ? theme.colors.surfaceAlt : `${category.accent}14`,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <Ionicons name={category.icon as never} size={size * 0.38} color={category.accent} />
      </View>

      <Text variant="caption" weight="semibold" numberOfLines={1} align="center">
        {category.name}
      </Text>
      {showCount && (
        <Text variant="caption" color="muted" align="center" style={{ fontSize: 10 }}>
          {category.productCount}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});
