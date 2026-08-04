import { Currency, Money } from '@/domain/models';

const CURRENCY_SUFFIX: Record<Currency, string> = {
  MAD: 'DH',
  EUR: '€',
  USD: '$',
};

/**
 * Formats a centime amount for display.
 *
 * `Intl.NumberFormat` is available on every RN runtime we target (Hermes ships
 * full-icu), but we keep the suffix manual so “DH” renders the way Moroccan
 * retail actually prints it.
 */
export function formatMoney(
  amount: Money,
  options: { currency?: Currency; compact?: boolean; showDecimals?: boolean } = {},
): string {
  const { currency = 'MAD', compact = false, showDecimals = true } = options;
  const units = amount / 100;

  if (compact && Math.abs(units) >= 1000) {
    const thousands = units / 1000;
    const millions = units / 1_000_000;
    const value =
      Math.abs(units) >= 1_000_000
        ? `${trimZero(millions.toFixed(millions >= 10 ? 0 : 1))} M`
        : `${trimZero(thousands.toFixed(thousands >= 100 ? 0 : 1))} k`;
    return `${value} ${CURRENCY_SUFFIX[currency]}`;
  }

  const formatted = units.toLocaleString('fr-FR', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
  return `${formatted} ${CURRENCY_SUFFIX[currency]}`;
}

function trimZero(value: string): string {
  return value.endsWith('.0') ? value.slice(0, -2) : value;
}

export function formatNumber(value: number): string {
  return value.toLocaleString('fr-FR');
}

export function formatPercent(value: number, withSign = false): string {
  const rounded = Math.round(value * 10) / 10;
  const sign = withSign && rounded > 0 ? '+' : '';
  return `${sign}${rounded.toString().replace('.', ',')} %`;
}

const RELATIVE_STEPS: [limit: number, divisor: number, unit: Intl.RelativeTimeFormatUnit][] = [
  [60, 1, 'second'],
  [3600, 60, 'minute'],
  [86400, 3600, 'hour'],
  [604800, 86400, 'day'],
  [2592000, 604800, 'week'],
  [31536000, 2592000, 'month'],
  [Infinity, 31536000, 'year'],
];

/** “il y a 4 min”, “dans 2 jours”. */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const deltaSeconds = (new Date(iso).getTime() - now.getTime()) / 1000;
  const abs = Math.abs(deltaSeconds);
  const step = RELATIVE_STEPS.find(([limit]) => abs < limit)!;
  const rtf = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto', style: 'short' });
  return rtf.format(Math.round(deltaSeconds / step[1]), step[2]);
}

export function formatDate(iso: string, style: 'short' | 'medium' | 'long' = 'medium'): string {
  const date = new Date(iso);
  if (style === 'short') {
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  }
  if (style === 'long') {
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

/** Splits a barcode into readable groups: 9782070368228 → 978 2 07 036822 8 */
export function formatBarcode(code: string): string {
  if (code.length !== 13) return code;
  return `${code.slice(0, 3)} ${code.slice(3, 4)} ${code.slice(4, 6)} ${code.slice(6, 12)} ${code.slice(12)}`;
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * French pluralisation. Words already ending in -s/-x/-z are invariable, so
 * “85 avis” never becomes “85 aviss”.
 */
export function pluralise(count: number, singular: string, plural?: string): string {
  const resolved = plural ?? (/[sxz]$/.test(singular) ? singular : `${singular}s`);
  return `${formatNumber(count)} ${count > 1 ? resolved : singular}`;
}
