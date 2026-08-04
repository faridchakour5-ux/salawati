/**
 * Tiny, allocation-light search used by the catalogue.
 *
 * A dedicated engine (Fuse, Algolia) would be overkill for a few thousand
 * SKUs on-device: normalising once and scoring on prefix/substring hits keeps
 * the “recherche ultra-rapide” promise without shipping another dependency.
 */

/** Lower-cases and strips diacritics so “Coran” matches “coran” and “Corán”. */
export function normalise(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

export interface SearchField {
  value: string;
  /** Higher weight = stronger contribution to the final score. */
  weight: number;
}

/**
 * Scores a record against a query. Returns 0 when it does not match at all,
 * so callers can filter on `score > 0`.
 */
export function scoreFields(query: string, fields: SearchField[]): number {
  const q = normalise(query);
  if (!q) return 0;
  const terms = q.split(/\s+/).filter(Boolean);

  let total = 0;
  for (const term of terms) {
    let best = 0;
    for (const field of fields) {
      const haystack = normalise(field.value);
      if (!haystack) continue;
      if (haystack === term) best = Math.max(best, 5 * field.weight);
      else if (haystack.startsWith(term)) best = Math.max(best, 4 * field.weight);
      else if (new RegExp(`\\b${escapeRegExp(term)}`).test(haystack)) best = Math.max(best, 3 * field.weight);
      else if (haystack.includes(term)) best = Math.max(best, 2 * field.weight);
    }
    /* Every term must land somewhere — an unmatched term kills the record. */
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Highlights the matched span so the UI can bold it. */
export function splitHighlight(text: string, query: string): [before: string, match: string, after: string] {
  const haystack = normalise(text);
  const needle = normalise(query);
  const index = needle ? haystack.indexOf(needle) : -1;
  if (index === -1) return [text, '', ''];
  return [text.slice(0, index), text.slice(index, index + needle.length), text.slice(index + needle.length)];
}
