import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { COLORS, FONTS } from '../../src/constants/theme';

export default function ClientLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          height: 85,
          paddingBottom: 28,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontFamily: FONTS.bodyMedium,
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Missions',
          tabBarIcon: ({ color, size }) => <Feather name="briefcase" size={size} color={color} />,
          tabBarTestID: 'client-tab-missions',
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Interprètes',
          tabBarIcon: ({ color, size }) => <Feather name="search" size={size} color={color} />,
          tabBarTestID: 'client-tab-search',
        }}
      />
      <Tabs.Screen
        name="my-missions"
        options={{
          title: 'Mes missions',
          tabBarIcon: ({ color, size }) => <Feather name="clipboard" size={size} color={color} />,
          tabBarTestID: 'client-tab-my-missions',
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Messages',
          tabBarIcon: ({ color, size }) => <Feather name="message-circle" size={size} color={color} />,
          tabBarTestID: 'client-tab-chat',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />,
          tabBarTestID: 'client-tab-profile',
        }}
      />
    </Tabs>
  );
}
