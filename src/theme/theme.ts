import {
  ElevationLevel,
  elevationDark,
  elevationLight,
  palette,
} from './tokens';

export type ColorScheme = 'light' | 'dark';

/**
 * Semantic colour contract. Screens speak in *roles* (`bg`, `textMuted`,
 * `danger`) rather than in hues, so flipping the art direction never means
 * touching a screen file.
 */
export interface ThemeColors {
  /* surfaces */
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceAlt: string;
  surfaceSunken: string;
  overlay: string;
  scrim: string;

  /* strokes */
  border: string;
  borderStrong: string;
  divider: string;

  /* text */
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;

  /* brand */
  primary: string;
  primaryHover: string;
  primaryPressed: string;
  primarySoft: string;
  onPrimary: string;

  /* sale — the one loud colour */
  sale: string;
  saleSoft: string;
  onSale: string;

  /* semantic */
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;

  /* misc */
  star: string;
  skeleton: string;
  skeletonHighlight: string;
  tabBarBg: string;
  headerBg: string;
}

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  elevation: Record<ElevationLevel, object>;
  /** True when the user asked the OS to reduce motion. */
  reduceMotion: boolean;
}

const lightColors: ThemeColors = {
  bg: palette.slate[25],
  bgElevated: palette.slate[0],
  surface: palette.slate[0],
  surfaceAlt: palette.slate[50],
  surfaceSunken: palette.slate[100],
  overlay: 'rgba(255,255,255,0.86)',
  scrim: 'rgba(13,12,11,0.42)',

  border: palette.slate[150],
  borderStrong: palette.slate[200],
  divider: palette.slate[100],

  text: palette.navy[900],
  textSecondary: palette.slate[500],
  textMuted: palette.slate[400],
  textInverse: palette.slate[0],

  primary: palette.navy[500],
  primaryHover: palette.navy[600],
  primaryPressed: palette.navy[700],
  primarySoft: palette.navy[50],
  onPrimary: '#FFFFFF',

  sale: palette.sale[500],
  saleSoft: palette.sale[50],
  onSale: '#FFFFFF',

  success: palette.green[500],
  successSoft: palette.green[100],
  warning: '#B06713',
  warningSoft: '#FDEBC6',
  danger: palette.red[500],
  dangerSoft: palette.red[100],
  info: palette.blue[500],
  infoSoft: palette.blue[100],

  star: '#F0A431',
  skeleton: palette.slate[100],
  skeletonHighlight: palette.slate[50],
  tabBarBg: 'rgba(255,255,255,0.94)',
  headerBg: 'rgba(252,251,249,0.92)',
};

const darkColors: ThemeColors = {
  bg: palette.slate[950],
  bgElevated: palette.slate[900],
  surface: palette.slate[850],
  surfaceAlt: palette.slate[800],
  surfaceSunken: palette.slate[900],
  overlay: 'rgba(20,19,18,0.86)',
  scrim: 'rgba(0,0,0,0.6)',

  border: palette.slate[750],
  borderStrong: palette.slate[700],
  divider: palette.slate[800],

  text: '#F6F4F1',
  textSecondary: '#ADA79E',
  textMuted: palette.slate[400],
  textInverse: palette.slate[900],

  /* Navy is too dark to read on a dark canvas — lift it two steps. */
  primary: palette.navy[300],
  primaryHover: palette.navy[200],
  primaryPressed: palette.navy[400],
  primarySoft: 'rgba(114,136,196,0.16)',
  onPrimary: palette.navy[900],

  sale: palette.sale[400],
  saleSoft: 'rgba(240,59,76,0.16)',
  onSale: '#FFFFFF',

  success: palette.green[300],
  successSoft: 'rgba(41,164,108,0.18)',
  warning: '#F5BC53',
  warningSoft: 'rgba(240,164,49,0.16)',
  danger: palette.red[300],
  dangerSoft: 'rgba(229,72,77,0.18)',
  info: palette.blue[300],
  infoSoft: 'rgba(62,123,250,0.18)',

  star: '#F5BC53',
  skeleton: palette.slate[800],
  skeletonHighlight: palette.slate[750],
  tabBarBg: 'rgba(20,19,18,0.94)',
  headerBg: 'rgba(8,8,7,0.9)',
};

export function buildTheme(scheme: ColorScheme, reduceMotion = false): Theme {
  return {
    scheme,
    colors: scheme === 'dark' ? darkColors : lightColors,
    elevation: scheme === 'dark' ? elevationDark : elevationLight,
    reduceMotion,
  };
}

export const themes = {
  light: buildTheme('light'),
  dark: buildTheme('dark'),
};
