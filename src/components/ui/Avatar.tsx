import React, { useMemo } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { initialsOf } from '@/utils/format';
import { hashString } from '@/utils/random';

import { Text } from './Text';

const AVATAR_HUES = ['#10307E', '#0B2464', '#3E57A3', '#0B7A62', '#B06713', '#7C5CE6', '#8E0618'];

export interface AvatarProps {
  name: string;
  size?: number;
  /** Small dot in the corner — online/active indicator. */
  status?: 'online' | 'offline' | 'none';
  style?: StyleProp<ViewStyle>;
}

/**
 * Initials avatar with a deterministic colour.
 *
 * No network round-trip, no missing-image flash, identical every launch —
 * which also keeps the offline mode honest.
 */
export function Avatar({ name, size = 40, status = 'none', style }: AvatarProps) {
  const theme = useTheme();
  const background = useMemo(
    () => AVATAR_HUES[hashString(name) % AVATAR_HUES.length],
    [name],
  );

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Avatar de ${name}`}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size >= 56 ? radius.md : radius.sm,
          backgroundColor: background,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text
        weight="bold"
        style={{ color: '#FFFFFF', fontSize: size * 0.36, lineHeight: size * 0.44 }}
      >
        {initialsOf(name)}
      </Text>

      {status !== 'none' && (
        <View
          style={[
            styles.status,
            {
              width: size * 0.28,
              height: size * 0.28,
              borderRadius: size * 0.14,
              borderColor: theme.colors.surface,
              backgroundColor: status === 'online' ? theme.colors.success : theme.colors.textMuted,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  status: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    borderWidth: 2,
  },
});
