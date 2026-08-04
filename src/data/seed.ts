import {
  ActivityEntry,
  AppNotification,
  ChatMessage,
  Coupon,
  DashboardSnapshot,
  Delivery,
  Expense,
  InventorySession,
  Invoice,
  Order,
  OrderLine,
  OrderStatus,
  Product,
  Promotion,
  PurchaseOrder,
  Reservation,
  ReturnRequest,
  StockMovement,
  StockMovementType,
  Store,
  Supplier,
  User,
} from '@/domain/models';
import {
  daysAgo,
  daysAhead,
  hashString,
  hoursAgo,
  makeRng,
  rngBool,
  rngInt,
  rngPick,
} from '@/utils/random';

import { CATEGORIES, PRODUCTS } from './catalog';

/* ------------------------------------------------------------------ */
/* Stores                                                              */
/* ------------------------------------------------------------------ */

export const STORES: Store[] = [
  {
    id: 'str-medina',
    name: 'Salawati — Médina',
    city: 'Casablanca',
    address: '42, rue Ibn Batouta, Habous',
    phone: '+212 522 30 14 88',
    isPrimary: true,
    openingHours: '09:00 – 20:00 · 7j/7',
  },
  {
    id: 'str-maarif',
    name: 'Salawati — Maârif',
    city: 'Casablanca',
    address: '118, boulevard Bir Anzarane',
    phone: '+212 522 25 77 03',
    isPrimary: false,
    openingHours: '09:30 – 21:00 · Lun–Sam',
  },
  {
    id: 'str-agdal',
    name: 'Salawati — Agdal',
    city: 'Rabat',
    address: '7, avenue de France, Agdal',
    phone: '+212 537 67 42 19',
    isPrimary: false,
    openingHours: '09:00 – 20:30 · Lun–Sam',
  },
];

export const PRIMARY_STORE = STORES[0];

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

export const DEMO_ACCOUNTS: User[] = [
  {
    id: 'usr-admin',
    fullName: 'Farid Chakour',
    email: 'admin@salawati.ma',
    phone: '+212 661 22 45 08',
    role: 'admin',
    avatarSeed: 'farid',
    storeId: 'str-medina',
    createdAt: daysAgo(720),
    lastActiveAt: hoursAgo(1),
    loyaltyPoints: 0,
    loyaltyTier: 'platinum',
    addresses: [],
    active: true,
  },
  {
    id: 'usr-manager',
    fullName: 'Leila Bennani',
    email: 'gerant@salawati.ma',
    phone: '+212 662 71 30 12',
    role: 'manager',
    avatarSeed: 'leila',
    storeId: 'str-maarif',
    createdAt: daysAgo(410),
    lastActiveAt: hoursAgo(3),
    loyaltyPoints: 0,
    loyaltyTier: 'gold',
    addresses: [],
    active: true,
  },
  {
    id: 'usr-cashier',
    fullName: 'Younes Alaoui',
    email: 'caisse@salawati.ma',
    role: 'cashier',
    avatarSeed: 'younes',
    storeId: 'str-medina',
    createdAt: daysAgo(180),
    lastActiveAt: hoursAgo(0.4),
    loyaltyPoints: 0,
    loyaltyTier: 'bronze',
    addresses: [],
    active: true,
  },
  {
    id: 'usr-staff',
    fullName: 'Hind Ouazzani',
    email: 'employe@salawati.ma',
    role: 'staff',
    avatarSeed: 'hind',
    storeId: 'str-agdal',
    createdAt: daysAgo(96),
    lastActiveAt: hoursAgo(20),
    loyaltyPoints: 0,
    loyaltyTier: 'bronze',
    addresses: [],
    active: true,
  },
  {
    id: 'usr-client',
    fullName: 'Sanaa Idrissi',
    email: 'client@salawati.ma',
    phone: '+212 670 55 21 74',
    role: 'customer',
    avatarSeed: 'sanaa',
    createdAt: daysAgo(260),
    lastActiveAt: hoursAgo(2),
    loyaltyPoints: 1840,
    loyaltyTier: 'gold',
    addresses: [
      {
        id: 'adr-1',
        label: 'Domicile',
        line1: '18, rue Al Massira, appt 4',
        city: 'Casablanca',
        postalCode: '20250',
        country: 'Maroc',
        isDefault: true,
      },
      {
        id: 'adr-2',
        label: 'Bureau',
        line1: 'Twin Center, tour A, 9e étage',
        city: 'Casablanca',
        postalCode: '20100',
        country: 'Maroc',
        isDefault: false,
      },
    ],
    active: true,
  },
];

const CUSTOMER_NAMES = [
  'Sanaa Idrissi', 'Amine Berrada', 'Ghita Lamrani', 'Othmane Fassi', 'Rim Sekkat',
  'Bilal Cherkaoui', 'Kenza Tazi', 'Ayoub Naciri', 'Meryem Boujida', 'Zakaria Rifai',
  'Loubna Amrani', 'Hamza Skalli', 'Dounia El Malki', 'Ilyas Benjelloun', 'Nour Sabri',
  'Tarik Hilali', 'Widad Chraibi', 'Marouane Ziani', 'Assia Benkirane', 'Soufiane Aït',
];

export const CUSTOMERS: User[] = CUSTOMER_NAMES.map((fullName, i) => {
  const id = `cus-${String(i + 1).padStart(3, '0')}`;
  const rng = makeRng(hashString(id));
  const points = rngInt(rng, 0, 6200);
  return {
    id: i === 0 ? 'usr-client' : id,
    fullName,
    email: `${fullName.toLowerCase().replace(/[^a-z]+/g, '.')}@mail.ma`,
    phone: `+212 6${rngInt(rng, 10, 99)} ${rngInt(rng, 10, 99)} ${rngInt(rng, 10, 99)} ${rngInt(rng, 10, 99)}`,
    role: 'customer' as const,
    avatarSeed: fullName,
    createdAt: daysAgo(rngInt(rng, 10, 900)),
    lastActiveAt: hoursAgo(rngInt(rng, 1, 700)),
    loyaltyPoints: points,
    loyaltyTier: points > 5000 ? 'platinum' : points > 2500 ? 'gold' : points > 800 ? 'silver' : 'bronze',
    addresses: [],
    active: rngBool(rng, 0.94),
  };
});

export const EMPLOYEES: User[] = [
  ...DEMO_ACCOUNTS.filter((u) => u.role !== 'customer'),
  {
    id: 'usr-staff-2',
    fullName: 'Rachid Belkacem',
    email: 'rachid.b@salawati.ma',
    role: 'staff',
    avatarSeed: 'rachid',
    storeId: 'str-maarif',
    createdAt: daysAgo(340),
    lastActiveAt: hoursAgo(30),
    loyaltyPoints: 0,
    loyaltyTier: 'bronze',
    addresses: [],
    active: true,
  },
  {
    id: 'usr-cashier-2',
    fullName: 'Salma Kettani',
    email: 'salma.k@salawati.ma',
    role: 'cashier',
    avatarSeed: 'salma',
    storeId: 'str-agdal',
    createdAt: daysAgo(210),
    lastActiveAt: hoursAgo(8),
    loyaltyPoints: 0,
    loyaltyTier: 'bronze',
    addresses: [],
    active: false,
  },
];

/* ------------------------------------------------------------------ */
/* Suppliers & purchasing                                              */
/* ------------------------------------------------------------------ */

export const SUPPLIERS: Supplier[] = [
  { id: 'sup-1', name: 'Sochepress Distribution', contactName: 'M. Kabbaj', email: 'commandes@sochepress.ma', phone: '+212 522 44 12 00', city: 'Casablanca', leadTimeDays: 4, balance: 4820000, rating: 4.6, productCount: 18, active: true },
  { id: 'sup-2', name: 'Dar Al Maarifa — Dépôt', contactName: 'Mme Zahra', email: 'depot@daralmaarifa.ma', phone: '+212 537 22 87 41', city: 'Rabat', leadTimeDays: 7, balance: 1265000, rating: 4.9, productCount: 12, active: true },
  { id: 'sup-3', name: 'Papeterie Atlas SARL', contactName: 'M. Ouahbi', email: 'contact@papeterie-atlas.ma', phone: '+212 523 31 09 55', city: 'Settat', leadTimeDays: 3, balance: 0, rating: 4.2, productCount: 22, active: true },
  { id: 'sup-4', name: 'EuroBooks Import', contactName: 'C. Marchand', email: 'sales@eurobooks.eu', phone: '+33 1 44 12 88 90', city: 'Paris', leadTimeDays: 18, balance: 9740000, rating: 3.9, productCount: 9, active: true },
  { id: 'sup-5', name: 'Scolaris Fournitures', contactName: 'M. Idrissi', email: 'pro@scolaris.ma', phone: '+212 528 84 33 21', city: 'Agadir', leadTimeDays: 5, balance: 318000, rating: 4.4, productCount: 14, active: false },
];

export const PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: 'po-1', reference: 'ACH-2026-041', supplierId: 'sup-1', supplierName: 'Sochepress Distribution',
    status: 'sent',
    lines: [
      { productId: PRODUCTS[0].id, name: PRODUCTS[0].name, quantity: 40, received: 0, unitCost: PRODUCTS[0].costPrice },
      { productId: PRODUCTS[7].id, name: PRODUCTS[7].name, quantity: 25, received: 0, unitCost: PRODUCTS[7].costPrice },
    ],
    total: 40 * PRODUCTS[0].costPrice + 25 * PRODUCTS[7].costPrice,
    createdAt: daysAgo(3), expectedAt: daysAhead(1),
  },
  {
    id: 'po-2', reference: 'ACH-2026-040', supplierId: 'sup-3', supplierName: 'Papeterie Atlas SARL',
    status: 'partially-received',
    lines: [
      { productId: PRODUCTS[38].id, name: PRODUCTS[38].name, quantity: 200, received: 150, unitCost: PRODUCTS[38].costPrice },
      { productId: PRODUCTS[43].id, name: PRODUCTS[43].name, quantity: 60, received: 60, unitCost: PRODUCTS[43].costPrice },
    ],
    total: 200 * PRODUCTS[38].costPrice + 60 * PRODUCTS[43].costPrice,
    createdAt: daysAgo(9), expectedAt: daysAgo(2),
  },
  {
    id: 'po-3', reference: 'ACH-2026-039', supplierId: 'sup-2', supplierName: 'Dar Al Maarifa — Dépôt',
    status: 'received',
    lines: [
      { productId: PRODUCTS[10].id, name: PRODUCTS[10].name, quantity: 30, received: 30, unitCost: PRODUCTS[10].costPrice },
    ],
    total: 30 * PRODUCTS[10].costPrice,
    createdAt: daysAgo(21), expectedAt: daysAgo(14),
  },
  {
    id: 'po-4', reference: 'ACH-2026-042', supplierId: 'sup-4', supplierName: 'EuroBooks Import',
    status: 'draft',
    lines: [
      { productId: PRODUCTS[30].id, name: PRODUCTS[30].name, quantity: 12, received: 0, unitCost: PRODUCTS[30].costPrice },
    ],
    total: 12 * PRODUCTS[30].costPrice,
    createdAt: hoursAgo(6), expectedAt: daysAhead(20),
  },
];

export const EXPENSES: Expense[] = [
  { id: 'exp-1', label: 'Loyer — Médina', category: 'loyer', amount: 1400000, paidAt: daysAgo(4), storeId: 'str-medina' },
  { id: 'exp-2', label: 'Salaires équipe (5 pers.)', category: 'salaires', amount: 4250000, paidAt: daysAgo(4), storeId: 'str-medina' },
  { id: 'exp-3', label: 'Campagne rentrée — réseaux', category: 'marketing', amount: 380000, paidAt: daysAgo(11), storeId: 'str-medina', note: 'Instagram + affichage Habous' },
  { id: 'exp-4', label: 'Transport livraisons', category: 'transport', amount: 165000, paidAt: daysAgo(2), storeId: 'str-maarif' },
  { id: 'exp-5', label: 'Rouleaux thermiques + sacs', category: 'fournitures', amount: 47000, paidAt: daysAgo(6), storeId: 'str-medina' },
  { id: 'exp-6', label: 'Maintenance TPE', category: 'divers', amount: 29000, paidAt: daysAgo(17), storeId: 'str-agdal' },
];

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

const ORDER_STATUS_FLOW: OrderStatus[] = [
  'pending', 'confirmed', 'preparing', 'ready', 'shipped', 'delivered',
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  draft: 'Brouillon',
  pending: 'Commande reçue',
  confirmed: 'Commande confirmée',
  preparing: 'En préparation',
  ready: 'Prête au retrait',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
  returned: 'Retournée',
};

export const ORDER_STATUS_LABELS = STATUS_LABELS;

function buildOrder(index: number): Order {
  const id = `ord-${String(index + 1).padStart(4, '0')}`;
  const rng = makeRng(hashString(id));
  const customer = rngPick(rng, CUSTOMERS);
  const lineCount = rngInt(rng, 1, 4);

  const lines: OrderLine[] = Array.from({ length: lineCount }, () => {
    const product = rngPick(rng, PRODUCTS);
    const quantity = rngInt(rng, 1, 3);
    return {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      quantity,
      unitPrice: product.price,
      taxRate: product.taxRate,
      discount: 0,
    };
  });

  const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
  const taxTotal = lines.reduce((sum, l) => sum + Math.round(l.unitPrice * l.quantity * l.taxRate), 0);
  const fulfilment = rngPick(rng, ['delivery', 'click-and-collect', 'in-store'] as const);
  const shippingTotal = fulfilment === 'delivery' ? (subtotal > 30000 ? 0 : 3000) : 0;
  const discountTotal = rngBool(rng, 0.22) ? Math.round(subtotal * 0.1) : 0;
  const total = subtotal + taxTotal + shippingTotal - discountTotal;

  /* Recent orders sit early in the pipeline; older ones are settled. The
     0.8-day step keeps roughly a third of the book in flight, which is what
     makes the delivery and “à traiter” screens worth opening. */
  const ageDays = Math.round(index * 0.8 * 10) / 10;
  const progress = ageDays < 1 ? 0 : ageDays < 2 ? 1 : ageDays < 3 ? 2 : ageDays < 4 ? 3 : ageDays < 6 ? 4 : 5;
  let status: OrderStatus = ORDER_STATUS_FLOW[Math.min(progress, 5)];
  if (rngBool(rng, 0.05) && ageDays > 4) status = 'cancelled';
  else if (rngBool(rng, 0.04) && ageDays > 8) status = 'returned';
  if (fulfilment !== 'delivery' && status === 'shipped') status = 'ready';

  const createdAt = daysAgo(ageDays);
  const timeline = ORDER_STATUS_FLOW.slice(0, Math.min(progress, 5) + 1).map((s, i) => ({
    at: daysAgo(Math.max(0, ageDays - i * 0.6)),
    status: s,
    label: STATUS_LABELS[s],
    actor: i === 0 ? customer.fullName : 'Équipe Salawati',
  }));

  const paymentMethod = rngPick(rng, ['cash-on-delivery', 'card', 'mobile', 'cash'] as const);
  const paid = status === 'delivered' || paymentMethod !== 'cash-on-delivery';

  return {
    id,
    reference: `CMD-${2026}-${String(1200 - index)}`,
    customerId: customer.id,
    customerName: customer.fullName,
    storeId: rngPick(rng, STORES).id,
    channel: fulfilment === 'in-store' ? 'pos' : 'online',
    lines,
    status,
    fulfilment,
    payment: {
      method: paymentMethod,
      status: status === 'cancelled' ? 'failed' : status === 'returned' ? 'refunded' : paid ? 'paid' : 'pending',
      paidAt: paid ? createdAt : undefined,
    },
    subtotal,
    discountTotal,
    shippingTotal,
    taxTotal,
    total,
    couponCode: discountTotal ? 'RENTREE10' : undefined,
    loyaltyPointsEarned: Math.round(total / 1000),
    createdAt,
    updatedAt: timeline[timeline.length - 1]?.at ?? createdAt,
    timeline,
    invoiceId: paid ? `inv-${index + 1}` : undefined,
  };
}

export const ORDERS: Order[] = Array.from({ length: 48 }, (_, i) => buildOrder(i));

export const INVOICES: Invoice[] = ORDERS.filter((o) => o.invoiceId).map((o, i) => ({
  id: o.invoiceId!,
  number: `FCT-2026-${String(880 - i).padStart(4, '0')}`,
  orderId: o.id,
  customerName: o.customerName,
  issuedAt: o.createdAt,
  dueAt: daysAhead(30, new Date(o.createdAt)),
  total: o.total,
  taxTotal: o.taxTotal,
  status: o.payment.status === 'paid' ? 'paid' : 'issued',
}));

export const DELIVERIES: Delivery[] = ORDERS.filter(
  (o) => o.fulfilment === 'delivery' && ['preparing', 'ready', 'shipped', 'delivered'].includes(o.status),
)
  .slice(0, 14)
  .map((o, i) => {
    const rng = makeRng(hashString(`dlv-${o.id}`));
    return {
      id: `dlv-${i + 1}`,
      orderId: o.id,
      orderReference: o.reference,
      carrier: rngPick(rng, ['Amana', 'CTM Messagerie', 'Coursier Salawati', 'Cathedis']),
      trackingNumber: `TRK${rngInt(rng, 100000, 999999)}MA`,
      driver: rngPick(rng, ['Hicham R.', 'Jamal B.', 'Said O.', 'Nabil M.']),
      city: rngPick(rng, ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Tanger', 'Agadir']),
      status: o.status === 'delivered' ? 'delivered' : o.status === 'shipped' ? 'in-transit' : 'preparing',
      scheduledFor: daysAhead(rngInt(rng, 0, 3), new Date(o.createdAt)),
      deliveredAt: o.status === 'delivered' ? o.updatedAt : undefined,
    };
  });

export const RESERVATIONS: Reservation[] = Array.from({ length: 7 }, (_, i) => {
  const rng = makeRng(hashString(`res-${i}`));
  const product = rngPick(rng, PRODUCTS);
  const customer = rngPick(rng, CUSTOMERS);
  return {
    id: `res-${i + 1}`,
    productId: product.id,
    productName: product.name,
    customerId: customer.id,
    customerName: customer.fullName,
    quantity: rngInt(rng, 1, 3),
    createdAt: daysAgo(rngInt(rng, 0, 8)),
    expiresAt: daysAhead(rngInt(rng, 1, 5)),
    status: rngPick(rng, ['active', 'active', 'active', 'collected', 'expired'] as const),
  };
});

export const RETURNS: ReturnRequest[] = ORDERS.filter((o) => o.status === 'returned' || o.status === 'delivered')
  .slice(0, 6)
  .map((o, i) => {
    const rng = makeRng(hashString(`ret-${o.id}`));
    return {
      id: `ret-${i + 1}`,
      orderId: o.id,
      orderReference: o.reference,
      customerName: o.customerName,
      reason: rngPick(rng, [
        'Article endommagé à la réception',
        'Erreur de référence',
        'Ne correspond pas à la description',
        'Doublon — déjà possédé',
        'Changement d’avis',
      ]),
      quantity: 1,
      refundAmount: Math.round(o.total * 0.5),
      status: rngPick(rng, ['requested', 'approved', 'refunded', 'rejected'] as const),
      createdAt: daysAgo(rngInt(rng, 1, 20)),
    };
  });

/* ------------------------------------------------------------------ */
/* Stock movements & inventory                                         */
/* ------------------------------------------------------------------ */

const MOVEMENT_REASONS: Record<StockMovementType, string[]> = {
  entry: ['Réception fournisseur', 'Transfert entrant', 'Réassort'],
  exit: ['Transfert sortant', 'Retour fournisseur'],
  sale: ['Vente caisse', 'Vente en ligne'],
  return: ['Retour client accepté'],
  adjustment: ['Correction inventaire', 'Régularisation'],
  transfer: ['Transfert inter-magasins'],
  loss: ['Casse', 'Perte', 'Vol constaté'],
};

export const STOCK_MOVEMENTS: StockMovement[] = Array.from({ length: 60 }, (_, i) => {
  const rng = makeRng(hashString(`mov-${i}`));
  const product = rngPick(rng, PRODUCTS);
  const type = rngPick(rng, [
    'sale', 'sale', 'sale', 'entry', 'entry', 'adjustment', 'return', 'loss', 'transfer',
  ] as StockMovementType[]);
  const magnitude = type === 'entry' ? rngInt(rng, 10, 80) : rngInt(rng, 1, 6);
  const signed = type === 'entry' || type === 'return' ? magnitude : -magnitude;
  return {
    id: `mov-${i + 1}`,
    productId: product.id,
    productName: product.name,
    type,
    quantity: signed,
    balanceAfter: Math.max(0, product.stock + signed),
    reason: rngPick(rng, MOVEMENT_REASONS[type]),
    actor: rngPick(rng, ['Younes Alaoui', 'Leila Bennani', 'Hind Ouazzani', 'Système']),
    storeId: rngPick(rng, STORES).id,
    createdAt: hoursAgo(i * 3.7),
  };
});

export const INVENTORY_SESSIONS: InventorySession[] = [
  { id: 'inv-1', reference: 'INV-2026-03', storeId: 'str-medina', status: 'open', countedItems: 184, discrepancies: 6, startedAt: hoursAgo(5) },
  { id: 'inv-2', reference: 'INV-2026-02', storeId: 'str-maarif', status: 'closed', countedItems: 512, discrepancies: 11, startedAt: daysAgo(34), closedAt: daysAgo(33) },
  { id: 'inv-3', reference: 'INV-2026-01', storeId: 'str-agdal', status: 'closed', countedItems: 498, discrepancies: 3, startedAt: daysAgo(64), closedAt: daysAgo(63) },
];

/* ------------------------------------------------------------------ */
/* Marketing                                                           */
/* ------------------------------------------------------------------ */

export const PROMOTIONS: Promotion[] = [
  {
    id: 'pro-1',
    title: 'RENTRÉE SCOLAIRE',
    subtitle: "Jusqu'à −30 % sur toute la papeterie",
    code: 'RENTREE30',
    kind: 'percent',
    value: 30,
    accent: '#10307E',
    startsAt: daysAgo(6),
    endsAt: daysAhead(12),
    categoryId: 'cat-papeterie',
    active: true,
  },
  {
    id: 'pro-2',
    title: 'NOUVEAUTÉS LITTÉRAIRES',
    subtitle: 'Les sorties du mois, déjà en rayon',
    kind: 'percent',
    value: 10,
    accent: '#0B2464',
    startsAt: daysAgo(2),
    endsAt: daysAhead(20),
    categoryId: 'cat-romans',
    active: true,
  },
  {
    id: 'pro-3',
    title: 'LIVRAISON OFFERTE',
    subtitle: 'Dès 300 DH d’achat, partout au Maroc',
    code: 'LIVRAISON0',
    kind: 'free-shipping',
    value: 0,
    accent: '#E8112D',
    startsAt: daysAgo(15),
    endsAt: daysAhead(45),
    active: true,
  },
  {
    id: 'pro-4',
    title: '2 ACHETÉS = 1 OFFERT',
    subtitle: 'Sur la collection jeunesse',
    kind: 'bogo',
    value: 1,
    accent: '#07194A',
    startsAt: daysAgo(1),
    endsAt: daysAhead(9),
    categoryId: 'cat-enfants',
    active: true,
  },
];

export const COUPONS: Coupon[] = [
  { id: 'cpn-1', code: 'RENTREE30', label: '−30 % papeterie', kind: 'percent', value: 30, minimumSpend: 10000, expiresAt: daysAhead(12), used: false },
  { id: 'cpn-2', code: 'FIDELITE50', label: '−50 DH fidélité', kind: 'amount', value: 5000, minimumSpend: 20000, expiresAt: daysAhead(60), used: false },
  { id: 'cpn-3', code: 'BIENVENUE10', label: '−10 % première commande', kind: 'percent', value: 10, minimumSpend: 0, expiresAt: daysAgo(3), used: true },
];

/* ------------------------------------------------------------------ */
/* Notifications & chat                                                */
/* ------------------------------------------------------------------ */

export const NOTIFICATIONS: AppNotification[] = [
  { id: 'ntf-1', kind: 'order-shipped', title: 'Commande expédiée', body: `Votre commande ${ORDERS[3].reference} vient de quitter notre entrepôt.`, createdAt: hoursAgo(1.2), read: false, href: `/order/${ORDERS[3].id}` },
  { id: 'ntf-2', kind: 'promotion', title: 'Rentrée : −30 % papeterie', body: 'Profitez de la promotion jusqu’au 20 du mois sur toute la papeterie.', createdAt: hoursAgo(6), read: false, href: '/category/papeterie' },
  { id: 'ntf-3', kind: 'low-stock', title: 'Stock faible', body: `« ${PRODUCTS[6].name} » : il ne reste que ${PRODUCTS[6].stock} exemplaires.`, createdAt: hoursAgo(9), read: false, href: '/admin/stock' },
  { id: 'ntf-4', kind: 'payment-received', title: 'Paiement reçu', body: `Règlement de ${ORDERS[6].reference} confirmé par carte bancaire.`, createdAt: hoursAgo(22), read: true, href: `/order/${ORDERS[6].id}` },
  { id: 'ntf-5', kind: 'new-product', title: 'Nouveauté en rayon', body: `« ${PRODUCTS[28].name} » vient d’arriver à la librairie.`, createdAt: daysAgo(1.4), read: true, href: `/product/${PRODUCTS[28].id}` },
  { id: 'ntf-6', kind: 'order-delivered', title: 'Commande livrée', body: `${ORDERS[9].reference} a bien été remise à ${ORDERS[9].customerName}.`, createdAt: daysAgo(2.1), read: true, href: `/order/${ORDERS[9].id}` },
  { id: 'ntf-7', kind: 'order-received', title: 'Nouvelle commande', body: `${ORDERS[0].customerName} vient de passer commande (${ORDERS[0].lines.length} article(s)).`, createdAt: hoursAgo(0.3), read: false, href: `/order/${ORDERS[0].id}` },
];

export const CHAT_HISTORY: ChatMessage[] = [
  { id: 'msg-1', from: 'store', body: 'Bonjour et bienvenue chez Salawati 👋 Comment pouvons-nous vous aider ?', at: hoursAgo(26) },
  { id: 'msg-2', from: 'customer', body: 'Bonjour, est-ce que vous avez « Le Pain nu » en version arabe ?', at: hoursAgo(25.6) },
  { id: 'msg-3', from: 'store', body: 'Oui, nous l’avons en rayon à la Médina. Souhaitez-vous que nous le mettions de côté ?', at: hoursAgo(25.4) },
  { id: 'msg-4', from: 'customer', body: 'Volontiers, je passe demain matin.', at: hoursAgo(25.1) },
  { id: 'msg-5', from: 'store', body: 'C’est noté ✅ Réservation valable 48 h au comptoir, sous le nom Sanaa Idrissi.', at: hoursAgo(25) },
];

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

function buildSeries(days: number): DashboardSnapshot['series'] {
  const rng = makeRng(20260315);
  return Array.from({ length: days }, (_, i) => {
    const weekday = (new Date().getDay() - (days - 1 - i) + 70) % 7;
    /* Weekends and Wednesdays are the busy days for a Moroccan bookshop. */
    const weight = weekday === 5 || weekday === 6 ? 1.45 : weekday === 3 ? 1.2 : 1;
    /* 8 200 – 21 800 DH a day: the range a busy Casablanca bookshop actually
       turns over once school supplies are counted alongside books. */
    const revenue = Math.round((rngInt(rng, 8200, 21800) * 100 * weight) / 10) * 10;
    return {
      label: WEEKDAYS[(weekday + 6) % 7],
      revenue,
      /* ~180 DH average basket. */
      orders: Math.round(revenue / 18000) + rngInt(rng, 1, 5),
      profit: Math.round(revenue * (0.31 + rng() * 0.08)),
    };
  });
}

function buildActivity(): ActivityEntry[] {
  return [
    { id: 'act-1', icon: 'cart-outline', label: 'Nouvelle commande en ligne', detail: `${ORDERS[0].reference} · ${ORDERS[0].customerName}`, at: hoursAgo(0.3), accent: 'primary' },
    { id: 'act-2', icon: 'card-outline', label: 'Paiement encaissé', detail: 'Carte bancaire · TPE Médina', at: hoursAgo(0.9), accent: 'success' },
    { id: 'act-3', icon: 'alert-circle-outline', label: 'Rupture de stock', detail: PRODUCTS.find((p) => p.stock === 0)?.name ?? 'Article en rupture', at: hoursAgo(2.4), accent: 'danger' },
    { id: 'act-4', icon: 'cube-outline', label: 'Réception fournisseur', detail: 'ACH-2026-040 · 150/200 reçus', at: hoursAgo(4.1), accent: 'info' },
    { id: 'act-5', icon: 'person-add-outline', label: 'Nouveau client inscrit', detail: CUSTOMERS[4].fullName, at: hoursAgo(5.8), accent: 'primary' },
    { id: 'act-6', icon: 'return-down-back-outline', label: 'Retour enregistré', detail: `${RETURNS[0]?.orderReference ?? 'CMD-2026-1183'} · remboursement partiel`, at: hoursAgo(7.2), accent: 'warning' },
    { id: 'act-7', icon: 'bicycle-outline', label: 'Livraison effectuée', detail: `${DELIVERIES[0]?.city ?? 'Casablanca'} · ${DELIVERIES[0]?.driver ?? 'Hicham R.'}`, at: hoursAgo(9.5), accent: 'success' },
  ];
}

export function buildDashboard(products: Product[] = PRODUCTS): DashboardSnapshot {
  const series = buildSeries(7);
  const revenueToday = series[series.length - 1].revenue;
  const revenueMonth = Math.round(series.reduce((s, p) => s + p.revenue, 0) * 4.35);
  const profitMonth = Math.round(series.reduce((s, p) => s + p.profit, 0) * 4.35);
  const ordersToday = series[series.length - 1].orders;

  const topProducts = [...products]
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 6)
    .map((p) => ({ productId: p.id, name: p.name, units: p.soldCount, revenue: p.soldCount * p.price }));

  const categoryMix = CATEGORIES.filter((c) => c.parentId !== null)
    .slice(0, 6)
    .map((c) => {
      const items = products.filter((p) => p.categoryId === c.id);
      return {
        categoryId: c.id,
        label: c.name,
        value: items.reduce((sum, p) => sum + p.soldCount * p.price, 0),
        accent: c.accent,
      };
    })
    .sort((a, b) => b.value - a.value);

  return {
    revenueToday,
    revenueMonth,
    revenueYear: revenueMonth * 11,
    profitMonth,
    ordersToday,
    ordersPending: ORDERS.filter((o) => ['pending', 'confirmed', 'preparing'].includes(o.status)).length,
    deliveriesActive: DELIVERIES.filter((d) => d.status !== 'delivered').length,
    averageBasket: Math.round(revenueMonth / Math.max(1, ordersToday * 30)),
    customersNew: 34,
    outOfStockCount: products.filter((p) => p.stock === 0).length,
    lowStockCount: products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold).length,
    trend: { revenue: 12.4, orders: 8.1, basket: -2.3, customers: 21.7 },
    series,
    categoryMix,
    topProducts,
    recentActivity: buildActivity(),
  };
}
