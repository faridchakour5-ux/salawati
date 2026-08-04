import React, { useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing, spring } from '@/theme/tokens';

import { PressableScale } from './Pressable';
import { Text } from './Text';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  badge?: number;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
  size?: 'sm' | 'md';
}

/**
 * iOS-style segmented control with a spring-driven thumb.
 *
 * The thumb is one absolutely-positioned view animated on the UI thread —
 * cross-fading backgrounds per segment would cost a layout pass per tap.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
  size = 'md',
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segmentWidth = width > 0 ? (width - 4) / options.length : 0;

  const thumb = useAnimatedStyle(() => ({
    width: segmentWidth,
    transform: [{ translateX: withSpring(index * segmentWidth, spring.press) }],
  }));

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.track,
        {
          backgroundColor: theme.colors.surfaceSunken,
          borderRadius: radius.sm,
          height: size === 'sm' ? 36 : 44,
        },
        style,
      ]}
    >
      {segmentWidth > 0 && (
        <Animated.View
          style={[
            styles.thumb,
            thumb,
            { backgroundColor: theme.colors.surface, borderRadius: radius.xs },
            theme.elevation[1],
          ]}
        />
      )}

      {options.map((option) => {
        const active = option.value === value;
        return (
          <PressableScale
            key={option.value}
            onPress={() => onChange(option.value)}
            scaleTo={0.97}
            haptic="light"
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            style={styles.segment}
          >
            <Text
              variant="footnote"
              weight={active ? 'bold' : 'medium'}
              color={active ? 'default' : 'secondary'}
              numberOfLines={1}
            >
              {option.label}
            </Text>
            {option.badge !== undefined && option.badge > 0 && (
              <View style={[styles.badge, { backgroundColor: theme.colors.sale }]}>
                <Text variant="caption" weight="bold" style={{ color: '#FFF', fontSize: 9 }}>
                  {option.badge}
                </Text>
              </View>
            )}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: 2,
    position: 'relative',
  },
  thumb: {
    position: 'absolute',
    top: 2,
    left: 2,
    bottom: 2,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  badge: {
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
