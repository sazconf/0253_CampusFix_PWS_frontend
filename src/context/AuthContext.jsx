import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, clearStoredAuth, getStoredAuth, setStoredAuth } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => getStoredAuth());

  const handleForceLogout = useCallback(() => {
    clearStoredAuth();
    setAuth({ accessToken: '', refreshToken: '', user: null });
  }, []);

  useEffect(() => {
    window.addEventListener('campusfix:auth-expired', handleForceLogout);
    return () => window.removeEventListener('campusfix:auth-expired', handleForceLogout);
  }, [handleForceLogout]);

  const login = async (email, password) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });
    const session = {
      accessToken: res.data.access_token,
      refreshToken: res.data.refresh_token,
      user: res.data.user,
    };
    setStoredAuth(session);
    setAuth(session);
    return session.user;
  };

  const register = async (payload) => {
    return apiRequest('/auth/register', {
      method: 'POST',
      body: payload,
      auth: false,
    });
  };

  const logout = async () => {
    const { refreshToken } = getStoredAuth();
    try {
      if (refreshToken) {
        await apiRequest('/auth/logout', {
          method: 'POST',
          body: { refresh_token: refreshToken },
          retry: false,
        });
      }
    } catch {
      // Clear local session regardless of network error
    } finally {
      handleForceLogout();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        accessToken: auth.accessToken,
        isAuthenticated: Boolean(auth.accessToken && auth.user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
