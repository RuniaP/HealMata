import { Button } from 'react-native';
import { ScreenPlaceholder } from '../../../components';
import { useAuthStore } from '../../auth';

export function HomeScreen() {
  const { logout, expireSession } = useAuthStore();
  return (
    <ScreenPlaceholder title="Home">
      <Button title="Logout" onPress={logout} />
      <Button title="Simulate 401" onPress={expireSession} />
    </ScreenPlaceholder>
  );
}