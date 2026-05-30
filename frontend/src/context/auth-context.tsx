'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

interface User {
  id: string;
  name: string;
  email?: string;
  username?: string;
}

interface AuthState {
  user: User | null;
  accountType: 'ADMIN' | 'MENTOR' | 'GROUP' | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  mustChangePassword: boolean;
}

interface AuthContextType extends AuthState {
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({
    user: null,
    accountType: null,
    isAuthenticated: false,
    isLoading: true,
    mustChangePassword: false,
  });

  const refreshUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setState((s) => ({ ...s, isLoading: false }));
        return;
      }

      const { data } = await api.get('/auth/me');
      if (data.success) {
        const userData = data.data;
        setState({
          user: {
            id: userData.id,
            name: userData.name || userData.groupCode,
            email: userData.email,
            username: userData.username,
          },
          accountType: userData.accountType,
          isAuthenticated: true,
          isLoading: false,
          mustChangePassword: userData.mustChangePassword || false,
        });
      }
    } catch {
      localStorage.removeItem('accessToken');
      setState({
        user: null,
        accountType: null,
        isAuthenticated: false,
        isLoading: false,
        mustChangePassword: false,
      });
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (identifier: string, password: string) => {
    const { data } = await api.post('/auth/login', { identifier, password });

    if (data.success) {
      localStorage.setItem('accessToken', data.data.accessToken);
      setState({
        user: data.data.user,
        accountType: data.data.accountType,
        isAuthenticated: true,
        isLoading: false,
        mustChangePassword: data.data.mustChangePassword,
      });

      if (data.data.mustChangePassword) {
        router.push('/change-password');
      } else {
        // Route to appropriate dashboard
        const dashboardMap: Record<string, string> = {
          ADMIN: '/admin',
          MENTOR: '/mentor',
          GROUP: '/group',
        };
        router.push(dashboardMap[data.data.accountType] || '/');
      }
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors
    }
    localStorage.removeItem('accessToken');
    setState({
      user: null,
      accountType: null,
      isAuthenticated: false,
      isLoading: false,
      mustChangePassword: false,
    });
    router.push('/login');
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
