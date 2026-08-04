import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { categoryById } from '@/data/catalog';
import { Product } from '@/domain/models';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, spacing } from '@/theme/tokens';
import { hashString, makeRng, rngInt } from '@/utils/random';

/**
 * Generated cover art.
 *
 * Shipping a real photo per SKU would mean a network round-trip on every card
 * — the exact thing that makes retail grids feel slow — and would break the
 * offline mode outright. Instead each product renders a deterministic cover
 * derived from its id: same art on every device, every launch, zero bytes
 * fetched, and it degrades to a clean tile at any size.
 *
 * Swapping in real imagery later is a one-component change: render an
 * `expo-image` with this as the placeholder.
 */

const STATIONERY_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  'cat-stylos': 'pencil',
  'cat-cahiers': 'reader',
  'cat-fournitures': 'briefcase',
  'cat-papeterie': 'documents',
};

export interface ProductCoverProps {
  product: Product;
  width: number;
  height?: number;
  /** Hides the typography for very small renders (cart rows, search results). */
  compact?: boolean;
  /**
   * Draws the “SALAWATI” imprint in the top corner. Off inside `ProductCard`,
   * where the favourite button already occupies that corner.
   */
  showImprint?: boolean;
  style?: StyleProp<ViewStyle>;
  cornerRadius?: number;
}

export function ProductCover({
  product,
  width,
  height,
  compact = false,
  showImprint = true,
  style,
  cornerRadius,
}: ProductCoverProps) {
  const theme = useTheme();
  const resolvedHeight = height ?? width * 1.35;
  const br = cornerRadius ?? radius.sm;

  const art = useMemo(() => {
    const category = categoryById(product.categoryId);
    const base = category?.accent ?? '#10307E';
    const rng = makeRng(hashString(product.id));
    return {
      base,
      /* Two-stop gradient with a deterministic angle keeps the shelf varied
         without ever looking random. */
      tilt: rngInt(rng, 0, 3),
      pattern: rngInt(rng, 0, 3),
      dark: shade(base, -0.34),
      light: shade(base, 0.14),
    };
  }, [product.id, product.categoryId]);

  const isBook = product.kind === 'book';
  const scale = width / 150;

  return (
    <View
      style={[
        {
          width,
          height: resolvedHeight,
          borderRadius: br,
          overflow: 'hidden',
          backgroundColor: art.base,
        },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel={`Couverture de ${product.name}`}
    >
      <LinearGradient
        colors={[art.light, art.base, art.dark]}
        start={{ x: art.tilt % 2 === 0 ? 0 : 1, y: 0 }}
        end={{ x: art.tilt % 2 === 0 ? 1 : 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <CoverPattern variant={art.pattern} width={width} height={resolvedHeight} />

      {isBook ? (
        <View style={[styles.bookBody, { padding: Math.max(spacing.sm, spacing.md * scale) }]}>
          {/* Spine rule — the detail that reads as “book” at thumbnail size. */}
          <View style={[styles.spine, { width: Math.max(3, 5 * scale) }]} />

          {!compact && showImprint && (
            <Text
              variant="caption"
              uppercase
              weight="bold"
              numberOfLines={1}
              style={[styles.publisher, { fontSize: Math.max(7, 8.5 * scale) }]}
            >
              {product.language === 'ar' ? 'صلواتي' : 'SALAWATI'}
            </Text>
          )}

          {/* The title stays even in compact renders: a bare coloured
              rectangle in a cart row reads as a failed image load. */}
          <View style={styles.bookTitle}>
            {!compact && <View style={[styles.rule, { width: Math.max(14, 22 * scale) }]} />}
            <Text
              weight="extrabold"
              numberOfLines={compact ? 3 : 4}
              style={[
                styles.title,
                {
                  fontSize: compact ? 8 : Math.max(9, Math.min(15, 13 * scale)),
                  lineHeight: compact ? 10 : Math.max(12, Math.min(19, 16.5 * scale)),
                },
              ]}
            >
              {product.name}
            </Text>
          </View>

          {!compact && product.author && (
            <Text
              numberOfLines={1}
              style={[styles.author, { fontSize: Math.max(7.5, 9 * scale) }]}
            >
              {product.author}
            </Text>
          )}
        </View>
      ) : (
        <View style={styles.stationeryBody}>
          <View style={[styles.iconHalo, { width: width * 0.46, height: width * 0.46, borderRadius: width * 0.23 }]}>
            <Ionicons
              name={STATIONERY_ICONS[product.categoryId] ?? 'cube'}
              size={width * 0.24}
              color="rgba(255,255,255,0.96)"
            />
          </View>
          {!compact && showImprint && (
            <Text
              variant="caption"
              uppercase
              weight="bold"
              numberOfLines={1}
              style={[styles.publisher, { position: 'absolute', bottom: spacing.md, fontSize: Math.max(7, 8.5 * scale) }]}
            >
              SALAWATI
            </Text>
          )}
        </View>
      )}

      {/* Inner hairline lifts the art off the page in both themes. */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: br, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.scrim },
        ]}
        pointerEvents="none"
      />
    </View>
  );
}

/** Four low-contrast geometric motifs, picked deterministically per product. */
function CoverPattern({ variant, width, height }: { variant: number; width: number; height: number }) {
  const stroke = 'rgba(255,255,255,0.14)';

  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {variant === 0 &&
        Array.from({ length: 7 }, (_, i) => (
          <Path
            key={i}
            d={`M ${-height + i * (width / 3)} ${height} L ${i * (width / 3)} 0`}
            stroke={stroke}
            strokeWidth={1.4}
          />
        ))}
      {variant === 1 &&
        Array.from({ length: 4 }, (_, i) => (
          <Circle
            key={i}
            cx={width * 0.82}
            cy={height * 0.18}
            r={width * (0.18 + i * 0.16)}
            stroke={stroke}
            strokeWidth={1.4}
            fill="none"
          />
        ))}
      {variant === 2 &&
        Array.from({ length: 5 }, (_, i) => (
          <Rect
            key={i}
            x={width * 0.1 + i * 4}
            y={height * 0.62 + i * 4}
            width={width * 0.8 - i * 8}
            height={height * 0.3 - i * 8}
            stroke={stroke}
            strokeWidth={1.2}
            fill="none"
          />
        ))}
      {variant === 3 && (
        <>
          <Circle cx={width * 0.2} cy={height * 0.78} r={width * 0.34} stroke={stroke} strokeWidth={1.4} fill="none" />
          <Path d={`M 0 ${height * 0.42} L ${width} ${height * 0.28}`} stroke={stroke} strokeWidth={1.4} />
          <Path d={`M 0 ${height * 0.52} L ${width} ${height * 0.38}`} stroke={stroke} strokeWidth={1.4} />
        </>
      )}
    </Svg>
  );
}

/** Lightens (`amount > 0`) or darkens a hex colour without a colour library. */
function shade(hex: string, amount: number): string {
  const value = hex.replace('#', '');
  const num = parseInt(value, 16);
  const channels = [num >> 16, (num >> 8) & 0xff, num & 0xff].map((c) => {
    const next = amount > 0 ? c + (255 - c) * amount : c * (1 + amount);
    return Math.max(0, Math.min(255, Math.round(next)));
  });
  return `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const styles = StyleSheet.create({
  bookBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  spine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  publisher: {
    color: 'rgba(255,255,255,0.72)',
    letterSpacing: 1.6,
    alignSelf: 'flex-end',
  },
  bookTitle: {
    gap: 6,
  },
  rule: {
    height: 2.5,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  title: {
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  author: {
    color: 'rgba(255,255,255,0.82)',
    letterSpacing: 0.3,
  },
  stationeryBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconHalo: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
});
