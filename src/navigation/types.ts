import type { NavigatorScreenParams } from '@react-navigation/native';

/** Screens inside the bottom tab navigator. */
export type TabsParamList = {
  Sessions: undefined;
  MyBookings: undefined;
  Profile: undefined;
};

/** Root native stack: auth screens, the tabs, and the pushed screens. */
export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Tabs: NavigatorScreenParams<TabsParamList> | undefined;
  SessionDetails: { sessionId: number };
  BookSession: { sessionId: number };
};

/**
 * Makes the root stack types the default for useNavigation,
 * so screens can navigate with full type checking.
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
