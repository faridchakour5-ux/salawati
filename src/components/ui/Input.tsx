import { Ionicons } from '@expo/vector-icons';
import React, { forwardRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { duration, radius, spacing, typeScale } from '@/theme/tokens';

import { Text } from './Text';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  hint?: string;
  error?: string | null;
  icon?: keyof typeof Ionicons.glyphMap;
  trailingIcon?: keyof typeof Ionicons.glyphMap;
  onTrailingPress?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  size?: 'md' | 'lg';
}

/**
 * Text field with an animated focus ring.
 *
 * The border colour is interpolated on the UI thread rather than driven by
 * React state, so focusing a field in a long form never drops a frame.
 */
export const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    label,
    hint,
    error,
    icon,
    trailingIcon,
    onTrailingPress,
    containerStyle,
    size = 'md',
    onFocus,
    onBlur,
    secureTextEntry,
    ...rest
  },
  ref,
) {
  const theme = useTheme();
  const focus = useSharedValue(0);
  const [revealed, setRevealed] = useState(false);

  const isPassword = Boolean(secureTextEntry);

  const animatedBorder = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focus.value,
      [0, 1],
      [error ? theme.colors.danger : theme.colors.border, error ? theme.colors.danger : theme.colors.primary],
    ),
  }));

  return (
    <View style={containerStyle}>
      {label && (
        <Text variant="footnote" weight="semibold" color="secondary" style={styles.label} uppercase>
          {label}
        </Text>
      )}

      <Animated.View
        style={[
          styles.field,
          {
            backgroundColor: theme.colors.surface,
            borderRadius: radius.sm,
            height: size === 'lg' ? 54 : 48,
            paddingHorizontal: spacing.lg,
          },
          animatedBorder,
        ]}
      >
        {icon && <Ionicons name={icon} size={18} color={theme.colors.textMuted} />}

        <TextInput
          ref={ref}
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry={isPassword && !revealed}
          onFocus={(event) => {
            focus.value = withTiming(1, { duration: duration.fast });
            onFocus?.(event);
          }}
          onBlur={(event) => {
            focus.value = withTiming(0, { duration: duration.fast });
            onBlur?.(event);
          }}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              fontFamily: typeScale.body.family,
              fontSize: typeScale.body.fontSize,
            },
          ]}
          {...rest}
        />

        {isPassword && (
          <Pressable
            onPress={() => setRevealed((r) => !r)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          >
            <Ionicons
              name={revealed ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={theme.colors.textMuted}
            />
          </Pressable>
        )}

        {trailingIcon && !isPassword && (
          <Pressable onPress={onTrailingPress} hitSlop={10} accessibilityRole="button" accessibilityLabel="Action">
            <Ionicons name={trailingIcon} size={18} color={theme.colors.textMuted} />
          </Pressable>
        )}
      </Animated.View>

      {(error || hint) && (
        <Text
          variant="caption"
          color={error ? 'danger' : 'muted'}
          style={styles.hint}
        >
          {error ?? hint}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  label: {
    marginBottom: spacing.sm,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  input: {
    flex: 1,
    padding: 0,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  hint: {
    marginTop: spacing.xs + 2,
  },
});
