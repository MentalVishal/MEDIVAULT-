import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem('mv_token'));

  useEffect(() => {
    if (!localStorage.getItem('mv_token')) return;
    api.get('/auth/me')
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem('mv_token'))
      .finally(() => setLoading(false));
  }, []);

  const authenticate = async (path, payload) => {
    const { data } = await api.post(`/auth/${path}`, payload);
    localStorage.setItem('mv_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const value = {
    user,
    loading,
    setUser,
    login: (p) => authenticate('login', p),
    register: (p) => authenticate('register', p),
    logout: () => {
      localStorage.removeItem('mv_token');
      setUser(null);
    },
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
