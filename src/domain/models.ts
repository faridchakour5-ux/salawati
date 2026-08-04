/**
 * Domain model for the Salawati bookshop ERP.
 *
 * These types describe the business, not the screens. Every repository,
 * store and API adapter is expected to speak exactly this vocabulary, which
 * is what lets the mock backend be swapped for a real one without touching
 * a single component.
 */

export type ID = string;
export type ISODate = string;
/** Amounts are stored in **centimes** (integer) to avoid float drift. */
export type Money = number;
export type Currency = 'MAD' | 'EUR' | 'USD';

/* ------------------------------------------------------------------ */
/* Identity & access                                                   */
/* ------------------------------------------------------------------ */

export type Role = 'admin' | 'manager' | 'cashier' | 'staff' | 'customer';

/** Fine-grained capabilities. Roles are just named bundles of these. */
export type Permission =
  | 'dashboard.view'
  | 'product.read'
  | 'product.write'
  | 'stock.read'
  | 'stock.write'
  | 'order.read'
  | 'order.write'
  | 'pos.sell'
  | 'customer.read'
  | 'customer.write'
  | 'supplier.manage'
  | 'employee.manage'
  | 'purchase.manage'
  | 'expense.manage'
  | 'report.view'
  | 'report.export'
  | 'settings.manage'
  | 'store.manage'
  | 'shop.browse';

export interface User {
  id: ID;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  avatarSeed: string;
  storeId?: ID;
  createdAt: ISODate;
  lastActiveAt?: ISODate;
  loyaltyPoints: number;
  loyaltyTier: LoyaltyTier;
  addresses: Address[];
  active: boolean;
}

export type LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export interface Address {
  id: ID;
  label: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

export type ProductKind = 'book' | 'stationery';

export interface Category {
  id: ID;
  slug: string;
  name: string;
  /** `null` for a top-level category. */
  parentId: ID | null;
  icon: string;
  /** Hue used by the generated cover art and category tiles. */
  accent: string;
  productCount: number;
  order: number;
}

export interface Brand {
  id: ID;
  name: string;
  /** Publisher for books, manufacturer for stationery. */
  kind: 'publisher' | 'manufacturer';
  productCount: number;
  accent: string;
}

export interface ProductReview {
  id: ID;
  author: string;
  rating: number;
  title: string;
  body: string;
  createdAt: ISODate;
  verifiedPurchase: boolean;
}

export interface Product {
  id: ID;
  sku: string;
  /** ISBN-13 for books, EAN-13 for stationery. Drives the barcode scanner. */
  barcode: string;
  kind: ProductKind;
  name: string;
  subtitle?: string;
  description: string;
  categoryId: ID;
  brandId: ID;
  /** Author for books, `undefined` for stationery. */
  author?: string;
  language?: 'ar' | 'fr' | 'en';
  pageCount?: number;
  publishedYear?: number;

  price: Money;
  /** Set when the item is discounted; always greater than `price`. */
  compareAtPrice?: Money;
  costPrice: Money;
  taxRate: number;

  stock: number;
  lowStockThreshold: number;
  /** Physical shelf reference used by staff during picking. */
  shelf: string;

  rating: number;
  reviewCount: number;
  reviews: ProductReview[];

  tags: ProductTag[];
  createdAt: ISODate;
  /** Units sold, all time — powers “meilleures ventes”. */
  soldCount: number;
  active: boolean;
}

export type ProductTag =
  | 'nouveaute'
  | 'populaire'
  | 'meilleure-vente'
  | 'recommande'
  | 'promo'
  | 'exclusivite';

/** Derived stock state, computed rather than stored so it can never drift. */
export type StockState = 'in-stock' | 'low-stock' | 'out-of-stock';

export function stockStateOf(product: Pick<Product, 'stock' | 'lowStockThreshold'>): StockState {
  if (product.stock <= 0) return 'out-of-stock';
  if (product.stock <= product.lowStockThreshold) return 'low-stock';
  return 'in-stock';
}

export function discountPercent(product: Pick<Product, 'price' | 'compareAtPrice'>): number | null {
  if (!product.compareAtPrice || product.compareAtPrice <= product.price) return null;
  return Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100);
}

/* ------------------------------------------------------------------ */
/* Cart, orders & payments                                             */
/* ------------------------------------------------------------------ */

export interface CartLine {
  productId: ID;
  quantity: number;
  /** Snapshot of the unit price when the line was added. */
  unitPrice: Money;
  addedAt: ISODate;
}

export type FulfilmentMethod = 'delivery' | 'click-and-collect' | 'in-store';

export type PaymentMethod = 'cash-on-delivery' | 'card' | 'mobile' | 'cash' | 'store-credit';

export type PaymentStatus = 'pending' | 'authorised' | 'paid' | 'refunded' | 'failed';

export type OrderStatus =
  | 'draft'
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export interface OrderLine {
  productId: ID;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: Money;
  taxRate: number;
  discount: Money;
}

export interface Order {
  id: ID;
  reference: string;
  customerId: ID;
  customerName: string;
  storeId: ID;
  channel: 'online' | 'pos';
  lines: OrderLine[];
  status: OrderStatus;
  fulfilment: FulfilmentMethod;
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    paidAt?: ISODate;
  };
  subtotal: Money;
  discountTotal: Money;
  shippingTotal: Money;
  taxTotal: Money;
  total: Money;
  couponCode?: string;
  loyaltyPointsEarned: number;
  address?: Address;
  createdAt: ISODate;
  updatedAt: ISODate;
  timeline: OrderEvent[];
  /** Set once the customer has been invoiced. */
  invoiceId?: ID;
}

export interface OrderEvent {
  at: ISODate;
  status: OrderStatus;
  label: string;
  actor?: string;
}

export interface Invoice {
  id: ID;
  number: string;
  orderId: ID;
  customerName: string;
  issuedAt: ISODate;
  dueAt: ISODate;
  total: Money;
  taxTotal: Money;
  status: 'draft' | 'issued' | 'paid' | 'overdue';
}

export interface Reservation {
  id: ID;
  productId: ID;
  productName: string;
  customerId: ID;
  customerName: string;
  quantity: number;
  createdAt: ISODate;
  expiresAt: ISODate;
  status: 'active' | 'collected' | 'expired' | 'cancelled';
}

export interface ReturnRequest {
  id: ID;
  orderId: ID;
  orderReference: string;
  customerName: string;
  reason: string;
  quantity: number;
  refundAmount: Money;
  status: 'requested' | 'approved' | 'refunded' | 'rejected';
  createdAt: ISODate;
}

export interface Delivery {
  id: ID;
  orderId: ID;
  orderReference: string;
  carrier: string;
  trackingNumber: string;
  driver: string;
  city: string;
  status: 'preparing' | 'in-transit' | 'delivered' | 'failed';
  scheduledFor: ISODate;
  deliveredAt?: ISODate;
}

/* ------------------------------------------------------------------ */
/* Supply side                                                         */
/* ------------------------------------------------------------------ */

export interface Supplier {
  id: ID;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  city: string;
  /** Days between order and delivery, used for reorder suggestions. */
  leadTimeDays: number;
  balance: Money;
  rating: number;
  productCount: number;
  active: boolean;
}

export interface PurchaseOrder {
  id: ID;
  reference: string;
  supplierId: ID;
  supplierName: string;
  status: 'draft' | 'sent' | 'partially-received' | 'received' | 'cancelled';
  lines: { productId: ID; name: string; quantity: number; received: number; unitCost: Money }[];
  total: Money;
  createdAt: ISODate;
  expectedAt: ISODate;
}

export interface Expense {
  id: ID;
  label: string;
  category: 'loyer' | 'salaires' | 'fournitures' | 'transport' | 'marketing' | 'divers';
  amount: Money;
  paidAt: ISODate;
  storeId: ID;
  note?: string;
}

/* ------------------------------------------------------------------ */
/* Stock movements                                                     */
/* ------------------------------------------------------------------ */

export type StockMovementType =
  | 'entry'
  | 'exit'
  | 'sale'
  | 'return'
  | 'adjustment'
  | 'transfer'
  | 'loss';

export interface StockMovement {
  id: ID;
  productId: ID;
  productName: string;
  type: StockMovementType;
  /** Signed: positive adds to stock, negative removes. */
  quantity: number;
  balanceAfter: number;
  reason?: string;
  actor: string;
  storeId: ID;
  createdAt: ISODate;
}

export interface InventorySession {
  id: ID;
  reference: string;
  storeId: ID;
  status: 'open' | 'closed';
  countedItems: number;
  discrepancies: number;
  startedAt: ISODate;
  closedAt?: ISODate;
}

/* ------------------------------------------------------------------ */
/* Stores, promotions, loyalty                                         */
/* ------------------------------------------------------------------ */

export interface Store {
  id: ID;
  name: string;
  city: string;
  address: string;
  phone: string;
  isPrimary: boolean;
  openingHours: string;
}

export interface Promotion {
  id: ID;
  title: string;
  subtitle: string;
  code?: string;
  kind: 'percent' | 'amount' | 'bogo' | 'free-shipping';
  value: number;
  accent: string;
  startsAt: ISODate;
  endsAt: ISODate;
  categoryId?: ID;
  active: boolean;
}

export interface Coupon {
  id: ID;
  code: string;
  label: string;
  kind: 'percent' | 'amount';
  value: number;
  minimumSpend: Money;
  expiresAt: ISODate;
  used: boolean;
}

/* ------------------------------------------------------------------ */
/* Notifications & messaging                                           */
/* ------------------------------------------------------------------ */

export type NotificationKind =
  | 'order-received'
  | 'order-shipped'
  | 'order-delivered'
  | 'new-product'
  | 'promotion'
  | 'low-stock'
  | 'payment-received';

export interface AppNotification {
  id: ID;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: ISODate;
  read: boolean;
  /** Deep link target, e.g. `/order/ORD-1042`. */
  href?: string;
}

export interface ChatMessage {
  id: ID;
  from: 'customer' | 'store';
  body: string;
  at: ISODate;
  /** Present while the message is queued by the offline outbox. */
  pending?: boolean;
}

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

export interface SalesPoint {
  /** Bucket label, e.g. `Lun` or `12/03`. */
  label: string;
  revenue: Money;
  orders: number;
  profit: Money;
}

export interface DashboardSnapshot {
  revenueToday: Money;
  revenueMonth: Money;
  revenueYear: Money;
  profitMonth: Money;
  ordersToday: number;
  ordersPending: number;
  deliveriesActive: number;
  averageBasket: Money;
  customersNew: number;
  outOfStockCount: number;
  lowStockCount: number;
  /** Percentage change vs the previous comparable period. */
  trend: { revenue: number; orders: number; basket: number; customers: number };
  series: SalesPoint[];
  categoryMix: { categoryId: ID; label: string; value: number; accent: string }[];
  topProducts: { productId: ID; name: string; units: number; revenue: Money }[];
  recentActivity: ActivityEntry[];
}

export interface ActivityEntry {
  id: ID;
  icon: string;
  label: string;
  detail: string;
  at: ISODate;
  accent: 'primary' | 'success' | 'warning' | 'danger' | 'info';
}
