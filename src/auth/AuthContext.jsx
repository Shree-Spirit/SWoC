import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { authRequest } from '../services/authClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const checkSession = useCallback(async () => {
    try {
      const data = await authRequest('me');
      setUser(data.user);
      return data.user;
    } catch (error) {
      if (/Authentication required/i.test(error.message)) {
        setUser(null);
        return null;
      }
      throw error;
    }
  }, []);

  const signOut = useCallback(async () => {
    try { await authRequest('logout', { method: 'POST' }); }
    catch { /* Clear local access even when the request cannot reach the server. */ }
    finally { setUser(null); }
  }, []);

  const value = useMemo(() => ({ user, setUser, checkSession, signOut }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
