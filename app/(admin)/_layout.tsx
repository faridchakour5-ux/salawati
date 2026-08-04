import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import React from 'react';

import { TabBar } from '@/components/layout/TabBar';
import { isStaffRole } from '@/domain/permissions';
import { useAuthStore } from '@/store/authStore';
import { useOrderStore } from '@/store/orderStore';
import { useProducts } from '@/store/catalogStore';
import { stockStateOf } from '@/domain/models';

const ADMIN_ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }> = {
  index: { active: 'speedometer', inactive: 'speedometer-outline' },
  products: { active: 'pricetags', inactive: 'pricetags-outline' },
  stock: { active: 'cube', inactive: 'cube-outline' },
  orders: { active: 'receipt', inactive: 'receipt-outline' },
  more: { active: 'ellipsis-horizontal-circle', inactive: 'ellipsis-horizontal-circle-outline' },
};

/**
 * Back-office shell.
 *
 * Guarded by role rather than by a hidden route: a customer who deep-links
 * into `/(admin)` is redirected to sign-in instead of seeing an empty shell.
 * The badges on Stock and Commandes are the two numbers a manager checks
 * first thing in the morning, so they live in the chrome.
 */
export default function AdminLayout() {
  const role = useAuthStore((s) => s.user?.role);
  const products = useProducts();
  const orders = useOrderStore((s) => s.orders);

  if (!isStaffRole(role)) {
    return <Redirect href="/(auth)/login" />;
  }

  const alerts = products.filter((p) => stockStateOf(p) !== 'in-stock').length;
  const pending = orders.filter((o) => ['pending', 'confirmed', 'preparing'].includes(o.status)).length;

  return (
    <Tabs
      tabBar={(props) => (
        <TabBar {...props} icons={ADMIN_ICONS} badges={{ stock: alerts, orders: pending }} />
      )}
      screenOptions={{ headerShown: false, lazy: true }}
    >
      <Tabs.Screen name="index" options={{ title: 'Tableau' }} />
      <Tabs.Screen name="products" options={{ title: 'Produits' }} />
      <Tabs.Screen name="stock" options={{ title: 'Stock' }} />
      <Tabs.Screen name="orders" options={{ title: 'Commandes' }} />
      <Tabs.Screen name="more" options={{ title: 'Plus' }} />
    </Tabs>
  );
}
