import { ColorScheme } from '@/theme/theme';

/**
 * Categorical chart palette.
 *
 * Both ramps were run through the six-check validator (lightness band, chroma
 * floor, CVD separation, normal-vision floor, contrast vs surface) against the
 * real chart surfaces — `#FCFBF9` in light, `#141312` in dark. Do not reorder
 * or extend these arrays without re-validating: the order *is* the guarantee,
 * since only adjacent pairs are checked for separation.
 *
 * The dark ramp is a deliberate re-step from the same hues, not a brightened
 * copy of the light one.
 *
 * Known caveat: in dark mode the green↔red pair sits at ΔE 6.5 for deuteranopia,
 * inside the 6–8 floor band. That is only legal alongside secondary encoding, so
 * every consumer of this palette ships direct labels *and* a legend — never
 * colour alone. `DonutChart` and `BarChart` enforce this.
 */
const CATEGORICAL: Record<ColorScheme, string[]> = {
  light: ['#2A4CC7', '#E8112D', '#0E9E7A', '#8B5CF6', '#C77A08', '#0E8AA8'],
  dark: ['#5C7CE0', '#EF4E70', '#0F9E7C', '#9376E2', '#B37D1C', '#1E90AE'],
};

/** Hues are assigned in fixed order and never cycled. */
export function categoricalColor(scheme: ColorScheme, index: number): string {
  const ramp = CATEGORICAL[scheme];
  return ramp[Math.min(index, ramp.length - 1)];
}

export function categoricalRamp(scheme: ColorScheme): string[] {
  return CATEGORICAL[scheme];
}

/** Maximum number of distinct series before the rest folds into “Autres”. */
export const MAX_SERIES = 6;
