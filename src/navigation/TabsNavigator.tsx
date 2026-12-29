import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { MyBookingsScreen } from '@/screens/MyBookingsScreen';
import { ProfileScreen } from '@/screens/ProfileScreen';
import { SessionsScreen } from '@/screens/SessionsScreen';
import type { TabsParamList } from '@/navigation/types';
import { colors } from '@/utils/theme';

const Tab = createBottomTabNavigator<TabsParamList>();

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const icons: Record<keyof TabsParamList, { active: IoniconName; idle: IoniconName }> = {
  Sessions: { active: 'grid', idle: 'grid-outline' },
  MyBookings: { active: 'calendar', idle: 'calendar-outline' },
  Profile: { active: 'person', idle: 'person-outline' },
};

/** Bottom tabs: Sessions, My Bookings and Profile. */
export function TabsNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.navy,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons
            name={focused ? icons[route.name].active : icons[route.name].idle}
            size={size}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen
        name="Sessions"
        component={SessionsScreen}
        options={{ tabBarLabel: 'Sessions' }}
      />
      <Tab.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{ tabBarLabel: 'My Bookings' }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}
