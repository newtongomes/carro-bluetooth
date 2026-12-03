import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminApi, api, tokenStore } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);

  useEffect(() => {
    if (!tokenStore.get()) return;
    adminApi('/me').then(setUser).catch(logout).finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => {
    window.addEventListener('ck:unauthorized', logout);
    return () => window.removeEventListener('ck:unauthorized', logout);
  }, [logout]);

  const login = async (email, password) => {
    const { token } = await api('/admin/login', { method: 'POST', body: { email, password } });
    tokenStore.set(token);
    setUser(await adminApi('/me'));
  };

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
