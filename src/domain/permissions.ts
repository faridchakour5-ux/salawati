import { Permission, Role } from './models';

/**
 * Role → permission matrix.
 *
 * Kept as data rather than scattered `if (role === 'admin')` checks so that
 * adding a role is a one-line change and the UI can render a real permission
 * table in the employees screen.
 */
const MATRIX: Record<Role, Permission[]> = {
  admin: [
    'dashboard.view',
    'product.read',
    'product.write',
    'stock.read',
    'stock.write',
    'order.read',
    'order.write',
    'pos.sell',
    'customer.read',
    'customer.write',
    'supplier.manage',
    'employee.manage',
    'purchase.manage',
    'expense.manage',
    'report.view',
    'report.export',
    'settings.manage',
    'store.manage',
    'shop.browse',
  ],
  manager: [
    'dashboard.view',
    'product.read',
    'product.write',
    'stock.read',
    'stock.write',
    'order.read',
    'order.write',
    'pos.sell',
    'customer.read',
    'customer.write',
    'supplier.manage',
    'purchase.manage',
    'expense.manage',
    'report.view',
    'report.export',
    'shop.browse',
  ],
  cashier: [
    'dashboard.view',
    'product.read',
    'stock.read',
    'order.read',
    'order.write',
    'pos.sell',
    'customer.read',
    'shop.browse',
  ],
  staff: ['product.read', 'stock.read', 'stock.write', 'order.read', 'shop.browse'],
  customer: ['shop.browse'],
};

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrateur',
  manager: 'Gérant',
  cashier: 'Caissier',
  staff: 'Employé',
  customer: 'Client',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: 'Accès total, y compris les réglages, les magasins et les exports.',
  manager: 'Pilote le magasin : stock, achats, dépenses et rapports.',
  cashier: 'Encaisse en caisse, consulte le stock et les commandes.',
  staff: 'Réceptionne le stock et prépare les commandes.',
  customer: 'Parcourt la boutique et suit ses commandes.',
};

export function permissionsFor(role: Role): Permission[] {
  return MATRIX[role];
}

export function can(role: Role | undefined, permission: Permission): boolean {
  if (!role) return false;
  return MATRIX[role].includes(permission);
}

/** True when the role should see the back-office at all. */
export function isStaffRole(role: Role | undefined): boolean {
  return role === 'admin' || role === 'manager' || role === 'cashier' || role === 'staff';
}

export const ALL_PERMISSIONS: Permission[] = MATRIX.admin;

export const PERMISSION_LABELS: Record<Permission, string> = {
  'dashboard.view': 'Voir le tableau de bord',
  'product.read': 'Consulter les produits',
  'product.write': 'Créer / modifier des produits',
  'stock.read': 'Consulter le stock',
  'stock.write': 'Mouvements de stock',
  'order.read': 'Consulter les commandes',
  'order.write': 'Modifier les commandes',
  'pos.sell': 'Encaisser (caisse)',
  'customer.read': 'Consulter les clients',
  'customer.write': 'Modifier les clients',
  'supplier.manage': 'Gérer les fournisseurs',
  'employee.manage': 'Gérer les employés',
  'purchase.manage': 'Commandes fournisseurs',
  'expense.manage': 'Gérer les dépenses',
  'report.view': 'Consulter les rapports',
  'report.export': 'Exporter (PDF / Excel)',
  'settings.manage': 'Modifier les réglages',
  'store.manage': 'Gérer les magasins',
  'shop.browse': 'Parcourir la boutique',
};
