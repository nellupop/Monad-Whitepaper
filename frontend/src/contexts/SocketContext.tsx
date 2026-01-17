import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useSnackbar } from 'notistack';
import { useQueryClient } from '@tanstack/react-query';

import { env } from '../env';
import { useAuth } from './AuthContext';

type SocketCtxValue = {
  socket: Socket;
  joinAuction: (auctionId: string) => void;
  leaveAuction: (auctionId: string) => void;
};

const Ctx = createContext<SocketCtxValue | null>(null);

const socket = io(env.socketUrl, {
  autoConnect: true,
  transports: ['websocket', 'polling']
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { enqueueSnackbar } = useSnackbar();
  const { user } = useAuth();
  const qc = useQueryClient();

  useEffect(() => {
    socket.on('notification', (n: any) => {
      enqueueSnackbar(n?.message ?? 'Notification', { variant: 'info' });
      void qc.invalidateQueries({ queryKey: ['notifications'] });
    });

    socket.on('bid:new', (bid: any) => {
      if (bid?.auction_id) void qc.invalidateQueries({ queryKey: ['auction', bid.auction_id] });
      void qc.invalidateQueries({ queryKey: ['auctions'] });
    });

    socket.on('auction:update', (update: any) => {
      if (update?.auctionId) void qc.invalidateQueries({ queryKey: ['auction', update.auctionId] });
      void qc.invalidateQueries({ queryKey: ['auctions'] });
    });

    return () => {
      socket.off('notification');
      socket.off('bid:new');
      socket.off('auction:update');
    };
  }, [enqueueSnackbar, qc]);

  useEffect(() => {
    if (user?.address) socket.emit('identify', user.address);
  }, [user?.address]);

  const value = useMemo<SocketCtxValue>(
    () => ({
      socket,
      joinAuction: (auctionId) => socket.emit('joinAuction', auctionId),
      leaveAuction: (auctionId) => socket.emit('leaveAuction', auctionId)
    }),
    []
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSocket() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
}
