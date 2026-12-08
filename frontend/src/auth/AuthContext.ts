import { createContext, useContext } from 'react';
import type { CurrentUser } from '../api/auth';

export interface AuthState {
  user: CurrentUser | null;
  loading: boolean;
  error: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is required');
  return auth;
}
