import type { Server } from 'socket.io';
import type { Realtime } from './realtime.js';

export function setupSocket(io: Server): Realtime {
  io.on('connection', (socket) => {
    socket.on('joinAuction', (auctionId: string) => {
      if (typeof auctionId !== 'string') return;
      socket.join(`auction:${auctionId}`);
    });

    socket.on('leaveAuction', (auctionId: string) => {
      if (typeof auctionId !== 'string') return;
      socket.leave(`auction:${auctionId}`);
    });

    socket.on('identify', (address: string) => {
      if (typeof address !== 'string') return;
      socket.join(`user:${address.toLowerCase()}`);
    });
  });

  return {
    emitAuctionBid: (auctionId, payload) => io.to(`auction:${auctionId}`).emit('bid:new', payload),
    emitAuctionUpdate: (auctionId, payload) => io.to(`auction:${auctionId}`).emit('auction:update', payload),
    emitUserNotification: (address, payload) => io.to(`user:${address.toLowerCase()}`).emit('notification', payload)
  };
}
