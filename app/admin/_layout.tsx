import { Redirect, Stack } from 'expo-router';
import React from 'react';

import { isStaffRole } from '@/domain/permissions';
import { useAuthStore } from '@/store/authStore';

/**
 * Back-office detail screens.
 *
 * These live outside the `(admin)` tab group on purpose: they are destinations
 * you push into and pop out of, not places you park. Keeping them in a stack
 * means the tab bar stays where it belongs and the back gesture works.
 */
export default function AdminStackLayout() {
  const role = useAuthStore((s) => s.user?.role);

  if (!isStaffRole(role)) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}
