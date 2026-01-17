export type Realtime = {
  emitAuctionBid: (auctionId: string, payload: any) => void;
  emitAuctionUpdate: (auctionId: string, payload: any) => void;
  emitUserNotification: (address: string, payload: any) => void;
};

export const noopRealtime: Realtime = {
  emitAuctionBid: () => {},
  emitAuctionUpdate: () => {},
  emitUserNotification: () => {}
};
