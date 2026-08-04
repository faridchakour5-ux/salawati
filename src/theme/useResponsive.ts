import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { layout, spacing } from './tokens';

export type Breakpoint = 'phone' | 'large' | 'tablet' | 'desktop';

export interface Responsive {
  width: number;
  height: number;
  breakpoint: Breakpoint;
  isTablet: boolean;
  isLandscape: boolean;
  /** Page gutter, widened on bigger canvases so content keeps breathing. */
  gutter: number;
  /** Columns for the product grid at this size. */
  productColumns: number;
  /** Columns for the category grid at this size. */
  categoryColumns: number;
  /** Clamp helper so wide screens never stretch a text column edge to edge. */
  contentWidth: number;
  /** Picks the value matching the current breakpoint, falling back downwards. */
  select: <T>(options: Partial<Record<Breakpoint, T>> & { phone: T }) => T;
}

const ORDER: Breakpoint[] = ['phone', 'large', 'tablet', 'desktop'];

export function useResponsive(): Responsive {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const bp: Breakpoint =
      width >= layout.breakpoints.desktop
        ? 'desktop'
        : width >= layout.breakpoints.tablet
          ? 'tablet'
          : width >= layout.breakpoints.large
            ? 'large'
            : 'phone';

    const isTablet = bp === 'tablet' || bp === 'desktop';

    const select = <T,>(options: Partial<Record<Breakpoint, T>> & { phone: T }): T => {
      for (let i = ORDER.indexOf(bp); i >= 0; i--) {
        const key = ORDER[i];
        const found = options[key];
        if (found !== undefined) return found;
      }
      return options.phone;
    };

    return {
      width,
      height,
      breakpoint: bp,
      isTablet,
      isLandscape: width > height,
      gutter: select({ phone: layout.gutter, tablet: spacing['3xl'], desktop: spacing['4xl'] }),
      productColumns: select({ phone: 2, tablet: 3, desktop: 4 }),
      categoryColumns: select({ phone: 3, large: 4, tablet: 6, desktop: 8 }),
      contentWidth: Math.min(width, layout.maxContentWidth),
      select,
    };
  }, [width, height]);
}
