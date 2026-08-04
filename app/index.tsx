import { Redirect } from 'expo-router';
import React from 'react';

/**
 * Entry point.
 *
 * The shop is the default surface for everyone — staff reach the back office
 * from their account screen. Sending employees straight to the dashboard would
 * hide the thing they most often need on the floor: the catalogue.
 */
export default function Index() {
  return <Redirect href="/(shop)" />;
}
