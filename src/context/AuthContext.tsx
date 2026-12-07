import React, { createContext, useContext, useState } from 'react';
import { type User } from '../api/mockData';
import { api } from '../api/client';
import { revokeGoogleSessionHint, signInWithGoogleAccount } from '../lib/googleAuth';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (name: string, email: string, password: string) => Promise<boolean>;
  loginWithGoogle: (overrideClientId?: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function readInitialSessionUser(): User | null {
  try {
    const token = localStorage.getItem('evenly_token');
    // Purge any stale demo session token so real user auth is enforced
    if (!token || token === 'mock_jwt_demo_token') {
      localStorage.removeItem('evenly_token');
      localStorage.removeItem('evenly_logged_out');
      const storedUser = localStorage.getItem('evenly_user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser) as User;
        if (parsed?.id === 'u1' && parsed?.email === 'rahul@example.com') {
          localStorage.removeItem('evenly_user');
        }
      }
      return null;
    }

    const current = api.getCurrentUser();
    if (!current || current.id === 'guest' || !current.email) {
      return null;
    }
    return current;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(readInitialSessionUser);

  const isAuthenticated = !!user;

  const login = async (email: string, password: string): Promise<boolean> => {
    const authenticated = await api.authenticateEmailAccount(email, password);
    localStorage.setItem('evenly_token', `evenly_email_${Date.now()}`);
    setUser(authenticated);
    return true;
  };

  const signup = async (name: string, email: string, password: string): Promise<boolean> => {
    const created = await api.registerEmailAccount(name, email, password);
    localStorage.setItem('evenly_token', `evenly_email_${Date.now()}`);
    setUser(created);
    return true;
  };

  const loginWithGoogle = async (overrideClientId?: string): Promise<boolean> => {
    const profile = await signInWithGoogleAccount(overrideClientId);
    const googleUser = api.upsertGoogleAccount(profile);
    localStorage.setItem('evenly_token', `evenly_google_${profile.sub}_${Date.now()}`);
    setUser(googleUser);
    return true;
  };

  const logout = () => {
    localStorage.removeItem('evenly_token');
    api.clearSession();
    revokeGoogleSessionHint();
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
        loginWithGoogle,
        logout,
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
