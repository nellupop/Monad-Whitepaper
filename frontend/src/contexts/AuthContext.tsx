import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAccount, useSignMessage } from 'wagmi';
import { api, setAuthToken } from '../api/client';
import { env } from '../env';

export type User = {
  address: string;
  display_name?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  seller_rating?: string | number;
  is_verified?: boolean;
  is_admin?: boolean;
};

type AuthContextValue = {
  token: string | null;
  user: User | null;
  isAuthed: boolean;
  signIn: () => Promise<void>;
  signOut: () => void;
  refreshUser: () => Promise<void>;
};

const AuthCtx = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('authToken'));
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    setAuthToken(token);
    if (token) localStorage.setItem('authToken', token);
    else localStorage.removeItem('authToken');
  }, [token]);

  const refreshUser = async () => {
    if (!token) {
      setUser(null);
      return;
    }
    const { data } = await api.get('/api/auth/user');
    setUser(data.user);
  };

  useEffect(() => {
    if (token) void refreshUser();
  }, [token]);

  useEffect(() => {
    if (!isConnected) {
      setToken(null);
      setUser(null);
      return;
    }

    if (user?.address && address && user.address.toLowerCase() !== address.toLowerCase()) {
      setToken(null);
      setUser(null);
    }
  }, [isConnected, address, user?.address]);

  const signIn = async () => {
    if (!address) throw new Error('Connect wallet first');

    const nonceRes = await api.get('/api/auth/nonce', { params: { address } });
    const { message } = nonceRes.data as { message: string };

    const signature = await signMessageAsync({ message });

    const verifyRes = await api.post('/api/auth/verify-signature', {
      address,
      signature,
      chainId: env.chainId
    });

    setToken(verifyRes.data.token);
    await refreshUser();
  };

  const signOut = () => {
    setToken(null);
    setUser(null);
    void api.post('/api/auth/logout').catch(() => {});
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      isAuthed: Boolean(token && user),
      signIn,
      signOut,
      refreshUser
    }),
    [token, user]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
