import {
  Box,
  Card,
  CardContent,
  Divider,
  Tab,
  Tabs,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatEther } from 'viem';

import { useAuth } from '../contexts/AuthContext';
import { api } from '../api/client';
import { env } from '../env';

function Section({ title, items }: { title: string; items: any[] }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="subtitle1" fontWeight={900}>
          {title}
        </Typography>
        <Divider sx={{ my: 1 }} />
        {!items.length && <Typography color="text.secondary">No items.</Typography>}
        {items.map((it) => (
          <Box key={it.id ?? it.tx_hash ?? `${it.auction_id}-${it.created_at}`} sx={{ py: 1 }}>
            <Typography fontWeight={700}>{it.title ?? it.action ?? it.auction_id}</Typography>
            {it.amount_wei && (
              <Typography variant="body2" color="text.secondary">
                {formatEther(BigInt(it.amount_wei))} ARC
              </Typography>
            )}
            {it.tx_hash && (
              <Typography variant="body2" color="text.secondary">
                Tx:{' '}
                <a href={`${env.explorerBaseUrl}/tx/${it.tx_hash}`} target="_blank" rel="noreferrer">
                  {it.tx_hash}
                </a>
              </Typography>
            )}
          </Box>
        ))}
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState(0);

  const myBids = useQuery({
    queryKey: ['myBids'],
    queryFn: async () => (await api.get('/api/bids/my-bids')).data,
    enabled: Boolean(user)
  });

  const myAuctions = useQuery({
    queryKey: ['myAuctions', user?.address],
    queryFn: async () => (await api.get(`/api/users/${user!.address}/auctions`)).data,
    enabled: Boolean(user)
  });

  const wins = useQuery({
    queryKey: ['wins', user?.address],
    queryFn: async () => (await api.get(`/api/users/${user!.address}/wins`)).data,
    enabled: Boolean(user)
  });

  const watchlist = useQuery({
    queryKey: ['watchlist'],
    queryFn: async () => (await api.get('/api/watchlist')).data,
    enabled: Boolean(user)
  });

  const transactions = useQuery({
    queryKey: ['transactions'],
    queryFn: async () => (await api.get('/api/users/me/transactions')).data,
    enabled: Boolean(user)
  });

  return (
    <Box>
      <Typography variant="h5" fontWeight={900} gutterBottom>
        Dashboard
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="My bids" />
        <Tab label="My auctions" />
        <Tab label="Won" />
        <Tab label="Watchlist" />
        <Tab label="Transactions" />
      </Tabs>

      {tab === 0 && <Section title="My active bids" items={myBids.data?.bids ?? []} />}
      {tab === 1 && <Section title="My auctions" items={myAuctions.data?.auctions ?? []} />}
      {tab === 2 && <Section title="Won auctions" items={wins.data?.wins ?? []} />}
      {tab === 3 && <Section title="Watchlist" items={watchlist.data?.watchlist ?? []} />}
      {tab === 4 && <Section title="Transaction history" items={transactions.data?.transactions ?? []} />}
    </Box>
  );
}
