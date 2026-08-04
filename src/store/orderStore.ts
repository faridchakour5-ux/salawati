import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  DELIVERIES,
  INVOICES,
  ORDERS,
  ORDER_STATUS_LABELS,
  RESERVATIONS,
  RETURNS,
} from '@/data/seed';
import {
  Address,
  CartLine,
  Delivery,
  FulfilmentMethod,
  Invoice,
  Order,
  OrderLine,
  OrderStatus,
  PaymentMethod,
  Product,
  Reservation,
  ReturnRequest,
  User,
} from '@/domain/models';

import { CartTotals } from './cartStore';
import { persisted } from './persist';
import { useSyncStore } from './syncStore';

export interface OrderState {
  orders: Order[];
  invoices: Invoice[];
  deliveries: Delivery[];
  reservations: Reservation[];
  returns: ReturnRequest[];

  placeOrder: (input: {
    user: User;
    lines: CartLine[];
    products: Product[];
    totals: CartTotals;
    fulfilment: FulfilmentMethod;
    paymentMethod: PaymentMethod;
    storeId: string;
    address?: Address;
    couponCode?: string | null;
  }) => Order;
  advanceStatus: (orderId: string, status: OrderStatus, actor: string) => void;
  cancelOrder: (orderId: string, actor: string) => void;
  requestReturn: (orderId: string, reason: string) => void;
}

let orderCounter = 0;

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: ORDERS,
      invoices: INVOICES,
      deliveries: DELIVERIES,
      reservations: RESERVATIONS,
      returns: RETURNS,

      placeOrder({ user, lines, products, totals, fulfilment, paymentMethod, storeId, address, couponCode }) {
        const now = new Date().toISOString();
        orderCounter += 1;
        const id = `ord-live-${Date.now()}`;

        const orderLines: OrderLine[] = lines.flatMap((line) => {
          const product = products.find((p) => p.id === line.productId);
          if (!product) return [];
          return [
            {
              productId: product.id,
              name: product.name,
              sku: product.sku,
              quantity: line.quantity,
              unitPrice: product.price,
              taxRate: product.taxRate,
              discount: 0,
            },
          ];
        });

        const order: Order = {
          id,
          reference: `CMD-2026-${1201 + orderCounter}`,
          customerId: user.id,
          customerName: user.fullName,
          storeId,
          channel: fulfilment === 'in-store' ? 'pos' : 'online',
          lines: orderLines,
          status: 'pending',
          fulfilment,
          payment: {
            method: paymentMethod,
            status: paymentMethod === 'cash-on-delivery' ? 'pending' : 'paid',
            paidAt: paymentMethod === 'cash-on-delivery' ? undefined : now,
          },
          subtotal: totals.subtotal,
          discountTotal: totals.discount,
          shippingTotal: totals.shipping,
          taxTotal: totals.tax,
          total: totals.total,
          couponCode: couponCode ?? undefined,
          loyaltyPointsEarned: totals.loyaltyPoints,
          address,
          createdAt: now,
          updatedAt: now,
          timeline: [
            { at: now, status: 'pending', label: ORDER_STATUS_LABELS.pending, actor: user.fullName },
          ],
        };

        set({ orders: [order, ...get().orders] });
        useSyncStore.getState().enqueue({
          kind: 'order.create',
          label: `Commande ${order.reference}`,
          payload: { orderId: order.id, total: order.total },
        });
        return order;
      },

      advanceStatus(orderId, status, actor) {
        const now = new Date().toISOString();
        set({
          orders: get().orders.map((order) =>
            order.id === orderId
              ? {
                  ...order,
                  status,
                  updatedAt: now,
                  timeline: [
                    ...order.timeline,
                    { at: now, status, label: ORDER_STATUS_LABELS[status], actor },
                  ],
                }
              : order,
          ),
        });
        useSyncStore.getState().enqueue({
          kind: 'order.status',
          label: `Statut → ${ORDER_STATUS_LABELS[status]}`,
          payload: { orderId, status },
        });
      },

      cancelOrder(orderId, actor) {
        get().advanceStatus(orderId, 'cancelled', actor);
      },

      requestReturn(orderId, reason) {
        const order = get().orders.find((o) => o.id === orderId);
        if (!order) return;
        const request: ReturnRequest = {
          id: `ret-${Date.now()}`,
          orderId,
          orderReference: order.reference,
          customerName: order.customerName,
          reason,
          quantity: order.lines.reduce((sum, l) => sum + l.quantity, 0),
          refundAmount: order.total,
          status: 'requested',
          createdAt: new Date().toISOString(),
        };
        set({ returns: [request, ...get().returns] });
      },
    }),
    persisted<OrderState>('orders', {
      partialize: (state) => ({ orders: state.orders.slice(0, 80), returns: state.returns }),
    }),
  ),
);

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export const useOrdersFor = (customerId: string | undefined) =>
  useOrderStore((s) => (customerId ? s.orders.filter((o) => o.customerId === customerId) : []));

export const useOrder = (orderId: string | undefined) =>
  useOrderStore((s) => (orderId ? s.orders.find((o) => o.id === orderId) : undefined));
