import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('maareeye_user') || 'null'); }
    catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem('maareeye_token'));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) localStorage.setItem('maareeye_token', token);
    else localStorage.removeItem('maareeye_token');
  }, [token]);

  useEffect(() => {
    if (user) localStorage.setItem('maareeye_user', JSON.stringify(user));
    else localStorage.removeItem('maareeye_user');
  }, [user]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const requestRegister = async (payload) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register/request', payload);
      return data;
    } finally { setLoading(false); }
  };

  const verifyRegister = async (email, code) => {
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register/verify', { email, code });
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } finally { setLoading(false); }
  };

  const completeGoogleLogin = (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  };

  const logout = () => { setToken(null); setUser(null); };

  const refresh = async () => {
    const { data } = await api.get('/auth/me');
    setUser(data.user);
    return data.user;
  };

  const value = useMemo(() => ({ user, token, loading, login, requestRegister, verifyRegister, completeGoogleLogin, logout, refresh, setUser }),
    [user, token, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
