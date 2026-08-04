import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { COUPONS } from '@/data/seed';
import { CartLine, Coupon, FulfilmentMethod, Money, PaymentMethod, Product } from '@/domain/models';

import { persisted } from './persist';

/** Free delivery threshold, in centimes. */
export const FREE_SHIPPING_THRESHOLD = 30000;
export const SHIPPING_FLAT_RATE = 3000;

export interface CartTotals {
  subtotal: Money;
  discount: Money;
  shipping: Money;
  tax: Money;
  total: Money;
  itemCount: number;
  /** Amount still needed to unlock free delivery, 0 once reached. */
  remainingForFreeShipping: Money;
  loyaltyPoints: number;
}

export interface CartState {
  lines: CartLine[];
  fulfilment: FulfilmentMethod;
  paymentMethod: PaymentMethod;
  couponCode: string | null;
  /** Store chosen for click & collect. */
  pickupStoreId: string | null;
  addressId: string | null;
  note: string;

  add: (product: Product, quantity?: number) => void;
  remove: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  increment: (productId: string) => void;
  decrement: (productId: string) => void;
  clear: () => void;
  setFulfilment: (method: FulfilmentMethod) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  setPickupStore: (storeId: string) => void;
  setAddress: (addressId: string) => void;
  setNote: (note: string) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      fulfilment: 'delivery',
      paymentMethod: 'cash-on-delivery',
      couponCode: null,
      pickupStoreId: null,
      addressId: null,
      note: '',

      add(product, quantity = 1) {
        const lines = get().lines;
        const existing = lines.find((l) => l.productId === product.id);
        /* Never let the cart promise more units than the shelf holds. */
        const cap = Math.max(0, product.stock);
        if (cap === 0) return;

        if (existing) {
          set({
            lines: lines.map((l) =>
              l.productId === product.id
                ? { ...l, quantity: Math.min(cap, l.quantity + quantity) }
                : l,
            ),
          });
          return;
        }
        set({
          lines: [
            ...lines,
            {
              productId: product.id,
              quantity: Math.min(cap, quantity),
              unitPrice: product.price,
              addedAt: new Date().toISOString(),
            },
          ],
        });
      },

      remove(productId) {
        set({ lines: get().lines.filter((l) => l.productId !== productId) });
      },

      setQuantity(productId, quantity) {
        if (quantity <= 0) {
          get().remove(productId);
          return;
        }
        set({
          lines: get().lines.map((l) => (l.productId === productId ? { ...l, quantity } : l)),
        });
      },

      increment(productId) {
        const line = get().lines.find((l) => l.productId === productId);
        if (line) get().setQuantity(productId, line.quantity + 1);
      },

      decrement(productId) {
        const line = get().lines.find((l) => l.productId === productId);
        if (line) get().setQuantity(productId, line.quantity - 1);
      },

      clear() {
        set({ lines: [], couponCode: null, note: '' });
      },

      setFulfilment(method) {
        set({
          fulfilment: method,
          /* Cash on delivery makes no sense when collecting in store. */
          paymentMethod:
            method !== 'delivery' && get().paymentMethod === 'cash-on-delivery'
              ? 'card'
              : get().paymentMethod,
        });
      },

      setPaymentMethod(method) {
        set({ paymentMethod: method });
      },

      applyCoupon(code) {
        const normalised = code.trim().toUpperCase();
        const coupon = COUPONS.find((c) => c.code === normalised);
        if (!coupon) return { ok: false, message: 'Ce code promo n’existe pas.' };
        if (coupon.used) return { ok: false, message: 'Ce code a déjà été utilisé.' };
        if (new Date(coupon.expiresAt) < new Date()) {
          return { ok: false, message: 'Ce code promo a expiré.' };
        }
        set({ couponCode: normalised });
        return { ok: true, message: `Code « ${normalised} » appliqué.` };
      },

      removeCoupon() {
        set({ couponCode: null });
      },

      setPickupStore(storeId) {
        set({ pickupStoreId: storeId, fulfilment: 'click-and-collect' });
      },

      setAddress(addressId) {
        set({ addressId });
      },

      setNote(note) {
        set({ note });
      },
    }),
    persisted<CartState>('cart'),
  ),
);

/* ------------------------------------------------------------------ */
/* Derived                                                             */
/* ------------------------------------------------------------------ */

export function computeTotals(
  lines: CartLine[],
  products: Product[],
  options: { fulfilment: FulfilmentMethod; couponCode: string | null },
): CartTotals {
  const resolved = lines
    .map((line) => ({ line, product: products.find((p) => p.id === line.productId) }))
    .filter((entry): entry is { line: CartLine; product: Product } => Boolean(entry.product));

  const subtotal = resolved.reduce((sum, { line, product }) => sum + product.price * line.quantity, 0);
  const tax = resolved.reduce(
    (sum, { line, product }) => sum + Math.round(product.price * line.quantity * product.taxRate),
    0,
  );

  const coupon: Coupon | undefined = options.couponCode
    ? COUPONS.find((c) => c.code === options.couponCode)
    : undefined;

  let discount = 0;
  if (coupon && subtotal >= coupon.minimumSpend) {
    discount = coupon.kind === 'percent' ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  }

  const shipping =
    options.fulfilment !== 'delivery' || subtotal === 0 || subtotal - discount >= FREE_SHIPPING_THRESHOLD
      ? 0
      : SHIPPING_FLAT_RATE;

  const total = Math.max(0, subtotal + tax + shipping - discount);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);

  return {
    subtotal,
    discount,
    shipping,
    tax,
    total,
    itemCount,
    remainingForFreeShipping: Math.max(0, FREE_SHIPPING_THRESHOLD - (subtotal - discount)),
    loyaltyPoints: Math.round(total / 1000),
  };
}

export const useCartCount = () =>
  useCartStore((s) => s.lines.reduce((sum, l) => sum + l.quantity, 0));

export const useCartLine = (productId: string) =>
  useCartStore((s) => s.lines.find((l) => l.productId === productId));
