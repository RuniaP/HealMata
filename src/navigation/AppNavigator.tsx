import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../types';
import { useAuthStore } from '../features/auth';
import { HomeScreen } from '../features/home/screens/HomeScreen';
import { FirstSetupScreen } from '../features/firstSetup/screens';
import { ScreenPlaceholder } from '../components';

const Stack = createNativeStackNavigator<AppStackParamList>();

const ModulePlaceholder = () => <ScreenPlaceholder title="Module (coming soon)" />;

export function AppNavigator() {
  const firstSetupCompleted = useAuthStore((s) => s.firstSetupCompleted);
  return (
    <Stack.Navigator
      initialRouteName={firstSetupCompleted ? 'Home' : 'FirstSetup'}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="FirstSetup" component={FirstSetupScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Medication" component={ModulePlaceholder} />
      <Stack.Screen name="Family" component={ModulePlaceholder} />
      <Stack.Screen name="Notification" component={ModulePlaceholder} />
      <Stack.Screen name="Subscription" component={ModulePlaceholder} />
    </Stack.Navigator>
  );
}