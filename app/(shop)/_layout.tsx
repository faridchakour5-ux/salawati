import { Tabs } from 'expo-router';
import React from 'react';

import { TabBar } from '@/components/layout/TabBar';

/**
 * Customer-facing tab shell.
 *
 * Six destinations is the ceiling for a thumb-reachable bar; anything more
 * belongs behind “Mon compte”. Order follows the shopping funnel — browse,
 * find, save, buy, manage.
 */
export default function ShopLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, lazy: true }}
    >
      <Tabs.Screen name="index" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="categories" options={{ title: 'Catégories' }} />
      <Tabs.Screen name="search" options={{ title: 'Recherche' }} />
      <Tabs.Screen name="favorites" options={{ title: 'Favoris' }} />
      <Tabs.Screen name="cart" options={{ title: 'Panier' }} />
      <Tabs.Screen name="account" options={{ title: 'Compte' }} />
    </Tabs>
  );
}
