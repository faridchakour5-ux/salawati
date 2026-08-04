/**
 * Deterministic pseudo-random helpers.
 *
 * The seed catalogue must be identical on every launch and on every device —
 * otherwise prices, stock levels and charts would shuffle between renders and
 * the demo would look broken. `Math.random` is therefore never used here.
 */

/** mulberry32 — small, fast, good enough distribution for fixtures. */
export function makeRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Stable 32-bit hash of a string — used to derive per-item seeds. */
export function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function rngInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function rngPick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

export function rngBool(rng: () => number, probability = 0.5): boolean {
  return rng() < probability;
}

/** Computes the ISBN-13 / EAN-13 check digit for a 12-digit prefix. */
export function checkDigit13(prefix12: string): string {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(prefix12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return String((10 - (sum % 10)) % 10);
}

export function makeBarcode(rng: () => number, prefix: '978' | '611'): string {
  let body = prefix;
  while (body.length < 12) body += String(rngInt(rng, 0, 9));
  return body + checkDigit13(body);
}

/** ISO string for “n days ago”, anchored to a fixed reference for stable fixtures. */
export function daysAgo(days: number, from: Date = REFERENCE_NOW): string {
  const date = new Date(from.getTime() - days * 86400_000);
  return date.toISOString();
}

export function hoursAgo(hours: number, from: Date = REFERENCE_NOW): string {
  return new Date(from.getTime() - hours * 3600_000).toISOString();
}

export function daysAhead(days: number, from: Date = REFERENCE_NOW): string {
  return new Date(from.getTime() + days * 86400_000).toISOString();
}

/**
 * The clock the fixtures are anchored to. Using the real `new Date()` keeps
 * relative labels (“il y a 2 h”) truthful while remaining stable within a session.
 */
export const REFERENCE_NOW = new Date();
