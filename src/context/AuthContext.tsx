import React, { createContext, useContext, useState } from 'react';
import { type User, CURRENT_USER } from '../api/mockData';
import { api } from '../api/client';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password?: string) => Promise<boolean>;
  signup: (name: string, email: string, password?: string) => Promise<boolean>;
  logout: () => void;
  demoLogin: () => void;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const token = localStorage.getItem('evenly_token');
    if (token) {
      return api.getCurrentUser();
    }
    // Auto-start Splitwise workspace demo session unless user explicitly logged out
    if (localStorage.getItem('evenly_logged_out') !== '1') {
      localStorage.setItem('evenly_token', 'mock_jwt_demo_token');
      return api.getCurrentUser();
    }
    return null;
  });

  const isAuthenticated = !!user;

  const login = async (email: string): Promise<boolean> => {
    // In mock mode, find user or use current user
    const found = api.getAllUsers().find((u) => u.email.toLowerCase() === email.toLowerCase()) || CURRENT_USER;
    localStorage.removeItem('evenly_logged_out');
    localStorage.setItem('evenly_token', 'mock_jwt_token_' + Date.now());
    localStorage.setItem('evenly_user', JSON.stringify(found));
    setUser(found);
    return true;
  };

  const signup = async (name: string, email: string): Promise<boolean> => {
    const newUser: User = {
      id: `u_${Date.now()}`,
      name,
      email,
      avatarColor: 'bg-indigo-600',
      upiId: `${email.split('@')[0]}@okaxis`,
    };
    localStorage.removeItem('evenly_logged_out');
    localStorage.setItem('evenly_token', 'mock_jwt_token_' + Date.now());
    localStorage.setItem('evenly_user', JSON.stringify(newUser));
    setUser(newUser);
    return true;
  };

  const demoLogin = () => {
    api.resetDemoData();
    localStorage.removeItem('evenly_logged_out');
    localStorage.setItem('evenly_token', 'mock_jwt_demo_token');
    localStorage.setItem('evenly_user', JSON.stringify(CURRENT_USER));
    setUser(CURRENT_USER);
  };

  const logout = () => {
    localStorage.setItem('evenly_logged_out', '1');
    localStorage.removeItem('evenly_token');
    setUser(null);
  };

  const updateUser = (updates: Partial<User>) => {
    if (!user) return;
    const updated = api.updateCurrentUser(updates);
    setUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        login,
        signup,
        logout,
        demoLogin,
        updateUser,
      }}
    >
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
