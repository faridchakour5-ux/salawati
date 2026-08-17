/**
 * Formatage des montants.
 *
 * Comme dans l'application mobile, les prix sont stockés en **centimes**
 * (18000 = 180,00 DH). On ne manipule jamais de flottant pour de l'argent :
 * 0.1 + 0.2 ne fait pas 0.3 en JavaScript, et sur un panier ça finit par se
 * voir au centime près.
 */
export type Money = number;

export function formatMoney(amount: Money, options: { showDecimals?: boolean } = {}): string {
  const { showDecimals = true } = options;
  const units = amount / 100;
  const formatted = units.toLocaleString('fr-FR', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
  return `${formatted} DH`;
}

export function pluralise(count: number, singular: string, plural?: string): string {
  return count > 1 ? (plural ?? `${singular}s`) : singular;
}
