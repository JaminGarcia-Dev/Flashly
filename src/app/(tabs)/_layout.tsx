import { Tabs } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { LiquidGlassTabBar } from '@/components/navigation/liquid-glass-tab-bar';
import { CampusTourOverlay } from '@/components/onboarding/campus-tour-overlay';

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <LiquidGlassTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            position: 'absolute',
            backgroundColor: 'transparent',
            borderTopWidth: 0,
            elevation: 0,
          },
        }}>
        <Tabs.Screen name="today" />
        <Tabs.Screen name="discover" />
        <Tabs.Screen name="profile" />
      </Tabs>
      <CampusTourOverlay />
    </View>
  );
}
