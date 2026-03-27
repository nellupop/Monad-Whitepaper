import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';

export function useAuctions(params: Record<string, any>) {
  return useQuery({
    queryKey: ['auctions', params],
    queryFn: async () => {
      const { data } = await api.get('/api/auctions', { params });
      return data;
    }
  });
}

export function useAuction(id: string) {
  return useQuery({
    queryKey: ['auction', id],
    queryFn: async () => {
      const { data } = await api.get(`/api/auctions/${id}`);
      return data;
    }
  });
}

export function usePlaceBid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { auctionId: string; amountWei: string }) => {
      const { data } = await api.post('/api/bids', payload);
      return data;
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ['auction', variables.auctionId] });
      void qc.invalidateQueries({ queryKey: ['auctions'] });
    }
  });
}
