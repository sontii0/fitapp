// Единое решение «куда попадает пользователь» — на его основе строятся защищённые маршруты.
import { useAuth } from './auth/AuthProvider';
import { useProfile } from './profile/ProfileProvider';

export type Gate = 'misconfigured' | 'loading' | 'profileError' | 'signedOut' | 'onboarding' | 'ready';

export function useGate(): Gate {
  const { status } = useAuth();
  const p = useProfile();
  if (status === 'misconfigured') return 'misconfigured';
  if (status === 'loading') return 'loading';
  if (status === 'signedOut') return 'signedOut';
  if (p.status === 'error') return 'profileError';
  if (p.status !== 'ready') return 'loading';
  return p.complete ? 'ready' : 'onboarding';
}
