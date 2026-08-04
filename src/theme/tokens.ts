/**
 * Design tokens — the single source of truth for the Salawati visual language.
 *
 * Nothing in the UI layer should hard-code a colour, a radius or a pixel gap.
 * Everything flows from here so that themes, density and platform tweaks stay
 * a one-file change.
 */

/* ------------------------------------------------------------------ */
/* Palette                                                             */
/* ------------------------------------------------------------------ */

/**
 * Raw brand ramp. Never consumed directly by screens — go through `useTheme`.
 *
 * Art direction: Primark. A single deep navy carries the whole identity,
 * sitting on warm off-white paper. Colour is used sparingly and loudly —
 * navy for everything structural, one hot red reserved strictly for SALE.
 */
export const palette = {
  /** Primark navy — the Salawati signature. Used for headers, CTAs, wordmark. */
  navy: {
    50: '#EDF0F8',
    100: '#D6DDEF',
    200: '#AAB8DD',
    300: '#7288C4',
    400: '#3E57A3',
    500: '#10307E',
    600: '#0B2464',
    700: '#07194A',
    800: '#041133',
    900: '#020A1F',
  },
  /** SALE red. Never decorative — only price cuts, clearance and stock alerts. */
  sale: {
    50: '#FFECEE',
    100: '#FFD1D6',
    200: '#FCA0A9',
    300: '#F76B78',
    400: '#F03B4C',
    500: '#E8112D',
    600: '#C00A22',
    700: '#8E0618',
  },
  /**
   * Warm neutral ramp. The 25/50 steps are a cream “paper” tone rather than a
   * cold grey — it is what makes the retail surfaces feel printed, not clinical.
   */
  slate: {
    0: '#FFFFFF',
    25: '#FCFBF9',
    50: '#F7F5F1',
    100: '#EFECE6',
    150: '#E4E0D8',
    200: '#D5D0C6',
    300: '#B3ADA1',
    400: '#8A8479',
    500: '#5E5952',
    600: '#45413B',
    700: '#2E2B27',
    750: '#24221F',
    800: '#1A1917',
    850: '#141312',
    900: '#0D0C0B',
    950: '#080807',
  },
  red: { 100: '#FDE7E7', 300: '#F08A8C', 500: '#E5484D', 700: '#A31E22' },
  green: { 100: '#E3F5EC', 300: '#7FCFA6', 500: '#29A46C', 700: '#186B45' },
  blue: { 100: '#E5EDFF', 300: '#8FAEFB', 500: '#3E7BFA', 700: '#2049A8' },
  violet: { 100: '#EFE9FE', 300: '#B7A2F5', 500: '#7C5CE6', 700: '#4B32A0' },
} as const;

/* ------------------------------------------------------------------ */
/* Spacing — 4pt grid                                                  */
/* ------------------------------------------------------------------ */

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
  '5xl': 48,
  '6xl': 64,
  '7xl': 80,
} as const;

export type SpacingToken = keyof typeof spacing;

/* ------------------------------------------------------------------ */
/* Radii                                                               */
/* ------------------------------------------------------------------ */

export const radius = {
  none: 0,
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  '2xl': 30,
  '3xl': 38,
  pill: 999,
} as const;

/* ------------------------------------------------------------------ */
/* Typography                                                          */
/* ------------------------------------------------------------------ */

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

/**
 * Type scale. Sizes track the iOS HIG ramp; letter-spacing tightens as the
 * size grows, which is what makes large type feel “designed” rather than
 * merely big.
 */
export const typeScale = {
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.8, family: fontFamily.extrabold },
  title1: { fontSize: 28, lineHeight: 34, letterSpacing: -0.6, family: fontFamily.bold },
  title2: { fontSize: 22, lineHeight: 28, letterSpacing: -0.4, family: fontFamily.bold },
  title3: { fontSize: 18, lineHeight: 24, letterSpacing: -0.3, family: fontFamily.semibold },
  headline: { fontSize: 16, lineHeight: 22, letterSpacing: -0.2, family: fontFamily.semibold },
  body: { fontSize: 15, lineHeight: 22, letterSpacing: -0.1, family: fontFamily.regular },
  callout: { fontSize: 14, lineHeight: 20, letterSpacing: -0.1, family: fontFamily.regular },
  subhead: { fontSize: 13, lineHeight: 18, letterSpacing: 0, family: fontFamily.medium },
  footnote: { fontSize: 12, lineHeight: 16, letterSpacing: 0, family: fontFamily.medium },
  caption: { fontSize: 11, lineHeight: 14, letterSpacing: 0.1, family: fontFamily.medium },
  overline: { fontSize: 10, lineHeight: 13, letterSpacing: 0.9, family: fontFamily.bold },
} as const;

export type TypeVariant = keyof typeof typeScale;

/* ------------------------------------------------------------------ */
/* Motion                                                              */
/* ------------------------------------------------------------------ */

/**
 * Durations are deliberately short. Anything above ~360ms starts to feel
 * like the app is thinking rather than responding.
 */
export const duration = {
  instant: 90,
  fast: 160,
  base: 240,
  slow: 340,
  lazy: 520,
} as const;

/** Spring presets used across press feedback and shared-element transitions. */
export const spring = {
  /** Snappy, no visible overshoot — buttons, chips, toggles. */
  press: { damping: 26, stiffness: 380, mass: 0.9 },
  /** Gentle overshoot — cards entering, sheets settling. */
  soft: { damping: 20, stiffness: 190, mass: 1 },
  /** Playful bounce — cart badge, favourite heart. */
  bouncy: { damping: 11, stiffness: 260, mass: 0.8 },
} as const;

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export const layout = {
  /** Horizontal page gutter. Scales up on tablets via `useResponsive`. */
  gutter: spacing.xl,
  /** Minimum touch target (Apple HIG / WCAG 2.5.5). */
  touchTarget: 44,
  /** Height of the collapsed header, excluding the safe-area inset. */
  headerCollapsed: 56,
  /** Height of the expanded header, excluding the safe-area inset. */
  headerExpanded: 112,
  tabBar: 62,
  /** Breakpoints in dp. */
  breakpoints: { phone: 0, large: 400, tablet: 700, desktop: 1024 },
  /** Content never stretches past this on tablets/desktop — keeps line length sane. */
  maxContentWidth: 1080,
} as const;

/* ------------------------------------------------------------------ */
/* Elevation                                                           */
/* ------------------------------------------------------------------ */

/**
 * Shadows are intentionally *very* light: a premium interface separates
 * surfaces with hairline borders first, shadow second.
 */
export type ElevationLevel = 0 | 1 | 2 | 3 | 4;

export const elevationLight: Record<ElevationLevel, object> = {
  0: {},
  1: {
    shadowColor: '#2E2B27',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  2: {
    shadowColor: '#2E2B27',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  3: {
    shadowColor: '#2E2B27',
    shadowOpacity: 0.08,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  4: {
    shadowColor: '#2E2B27',
    shadowOpacity: 0.12,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 18 },
    elevation: 12,
  },
};

/** Dark mode leans on lighter borders instead of darker shadows. */
export const elevationDark: Record<ElevationLevel, object> = {
  0: {},
  1: { shadowColor: '#000000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  2: { shadowColor: '#000000', shadowOpacity: 0.38, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  3: { shadowColor: '#000000', shadowOpacity: 0.46, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 6 },
  4: { shadowColor: '#000000', shadowOpacity: 0.55, shadowRadius: 36, shadowOffset: { width: 0, height: 20 }, elevation: 12 },
};
