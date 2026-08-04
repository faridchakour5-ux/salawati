import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { formatNumber } from '@/utils/format';

import { Text } from './Text';

export interface RatingProps {
  value: number;
  count?: number;
  size?: number;
  showValue?: boolean;
  /** Turns the row into a 1–5 picker. */
  onChange?: (value: number) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Star rating. Renders halves by overlaying a clipped filled star, which is
 * cheaper and sharper than swapping in a dedicated half-star glyph.
 */
export function Rating({ value, count, size = 13, showValue = true, onChange, style }: RatingProps) {
  const theme = useTheme();
  const interactive = Boolean(onChange);

  return (
    <View
      style={[styles.row, style]}
      accessibilityRole={interactive ? 'adjustable' : 'text'}
      accessibilityLabel={`Note ${value.toFixed(1)} sur 5${count ? `, ${count} avis` : ''}`}
    >
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((index) => {
          const fill = Math.max(0, Math.min(1, value - (index - 1)));
          const star = (
            <View key={index} style={{ width: size, height: size }}>
              <Ionicons name="star" size={size} color={theme.colors.border} style={StyleSheet.absoluteFill} />
              {fill > 0 && (
                <View style={{ width: size * fill, overflow: 'hidden' }}>
                  <Ionicons name="star" size={size} color={theme.colors.star} />
                </View>
              )}
            </View>
          );
          return interactive ? (
            <Pressable key={index} onPress={() => onChange?.(index)} hitSlop={6}>
              {star}
            </Pressable>
          ) : (
            star
          );
        })}
      </View>

      {showValue && (
        <Text variant="caption" weight="semibold" color="secondary">
          {value.toFixed(1).replace('.', ',')}
        </Text>
      )}
      {count !== undefined && (
        <Text variant="caption" color="muted">
          ({formatNumber(count)})
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stars: {
    flexDirection: 'row',
    gap: 1.5,
  },
});
