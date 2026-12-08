import { useEffect, useState, type ReactNode } from 'react';
import { getCurrentUser, login, logout, type CurrentUser } from '../api/auth';
import { ApiError } from '../api/events';
import { AuthContext } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getCurrentUser(controller.signal)
      .then((current) => {
        setUser(current);
        setError(false);
      })
      .catch((failure: unknown) => {
        if (controller.signal.aborted) return;
        setUser(null);
        setError(!(failure instanceof ApiError && failure.status === 401));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  async function signIn(username: string, password: string) {
    const current = await login(username, password);
    setUser(current);
    setError(false);
  }

  async function signOut() {
    await logout();
    setUser(null);
    setError(false);
  }

  function retry() {
    setLoading(true);
    setError(false);
    setAttempt((value) => value + 1);
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, signIn, signOut, retry }}>
      {children}
    </AuthContext.Provider>
  );
}
