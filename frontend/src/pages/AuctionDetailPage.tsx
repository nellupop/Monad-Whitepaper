import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Grid,
  ImageList,
  ImageListItem,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { formatDistanceToNowStrict } from 'date-fns';
import { formatEther, parseEther } from 'viem';
import { useSnackbar } from 'notistack';

import { useAuction, usePlaceBid } from '../api/queries';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { api } from '../api/client';
import { resolveBackendUrl } from '../utils/url';

function parseImages(images: any): string[] {
  if (Array.isArray(images)) return images;
  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return [];
    }
  }
  return [];
}

export function AuctionDetailPage() {
  const { id } = useParams();
  const auctionId = id!;
  const { enqueueSnackbar } = useSnackbar();

  const { isAuthed } = useAuth();
  const { joinAuction, leaveAuction } = useSocket();

  const { data, isLoading, error } = useAuction(auctionId);
  const placeBid = usePlaceBid();

  const auction = data?.auction;
  const bids = data?.bids ?? [];

  const images = useMemo(() => parseImages(auction?.images), [auction?.images]);

  const topBidWei = useMemo(() => {
    if (!bids.length) return auction?.start_price_wei ? BigInt(auction.start_price_wei) : 0n;
    return bids.reduce((max: bigint, b: any) => {
      const v = BigInt(b.amount_wei);
      return v > max ? v : max;
    }, 0n);
  }, [bids, auction?.start_price_wei]);

  const [amountArc, setAmountArc] = useState('');

  useEffect(() => {
    joinAuction(auctionId);
    return () => leaveAuction(auctionId);
  }, [auctionId, joinAuction, leaveAuction]);

  const endsIn = useMemo(() => {
    if (!auction?.end_time) return '';
    const end = new Date(auction.end_time);
    if (end.getTime() <= Date.now()) return 'Ended';
    return formatDistanceToNowStrict(end, { addSuffix: true });
  }, [auction?.end_time]);

  const isEnded = auction?.end_time ? new Date(auction.end_time).getTime() <= Date.now() : false;

  const onSettle = async () => {
    if (!isAuthed) {
      enqueueSnackbar('Sign in to settle.', { variant: 'warning' });
      return;
    }
    try {
      await api.post(`/api/auctions/${auctionId}/settle`);
      enqueueSnackbar('Settlement submitted', { variant: 'success' });
    } catch (e: any) {
      enqueueSnackbar(e?.response?.data?.error ?? e.message ?? 'Failed to settle', { variant: 'error' });
    }
  };

  const onBid = async () => {
    if (!isAuthed) {
      enqueueSnackbar('Sign in to bid.', { variant: 'warning' });
      return;
    }

    try {
      const wei = parseEther(amountArc as `${number}`);
      await placeBid.mutateAsync({ auctionId, amountWei: wei.toString() });
      setAmountArc('');
      enqueueSnackbar('Bid placed!', { variant: 'success' });
    } catch (e: any) {
      enqueueSnackbar(e?.response?.data?.error ?? e.message ?? 'Failed to bid', { variant: 'error' });
    }
  };

  const toggleWatchlist = async () => {
    if (!isAuthed) {
      enqueueSnackbar('Sign in to use watchlist.', { variant: 'warning' });
      return;
    }
    try {
      await api.post(`/api/watchlist/${auctionId}`);
      enqueueSnackbar('Added to watchlist', { variant: 'success' });
    } catch {
      await api.delete(`/api/watchlist/${auctionId}`);
      enqueueSnackbar('Removed from watchlist', { variant: 'info' });
    }
  };

  if (isLoading) return <Typography>Loading…</Typography>;
  if (error) return <Typography color="error">Failed to load auction.</Typography>;
  if (!auction) return <Typography>Not found.</Typography>;

  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}>
        <Box>
          <Typography variant="h5" fontWeight={900}>
            {auction.title}
          </Typography>
          <Typography color="text.secondary">
            Seller: {auction.display_name || auction.seller_address}
            {auction.is_verified ? ' • Verified' : ''}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={toggleWatchlist}>
            Watch
          </Button>
          <Button
            variant="outlined"
            onClick={() => {
              void navigator.clipboard.writeText(window.location.href);
              enqueueSnackbar('Link copied', { variant: 'info' });
            }}
          >
            Share
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <Card variant="outlined">
            <CardContent>
              {images.length ? (
                <ImageList cols={2} gap={8} sx={{ mt: 0 }}>
                  {images.map((src) => (
                    <ImageListItem key={src}>
                      <Box
                        component="img"
                        src={resolveBackendUrl(src)}
                        alt="auction"
                        sx={{ width: '100%', height: 240, objectFit: 'cover', borderRadius: 2 }}
                      />
                    </ImageListItem>
                  ))}
                </ImageList>
              ) : (
                <Box sx={{ height: 320, borderRadius: 2, border: 1, borderColor: 'divider' }} />
              )}

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle1" fontWeight={800}>
                Description
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-wrap' }}>{auction.description}</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Stack spacing={2}>
            <Card variant="outlined">
              <CardContent>
                <Stack spacing={1}>
                  <Typography variant="body2" color="text.secondary">
                    Time remaining
                  </Typography>
                  <Typography variant="h6" fontWeight={900}>
                    {endsIn}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Current bid
                  </Typography>
                  <Typography variant="h6" fontWeight={900}>
                    {formatEther(topBidWei)} ARC
                  </Typography>

                  {auction.reserve_price_wei && (
                    <Typography variant="body2" color="text.secondary">
                      Reserve: {formatEther(BigInt(auction.reserve_price_wei))} ARC
                    </Typography>
                  )}

                  <Typography variant="body2" color="text.secondary">
                    Status: {auction.status}
                  </Typography>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mt: 1 }}>
                    <TextField
                      fullWidth
                      label="Bid amount (ARC)"
                      value={amountArc}
                      onChange={(e) => setAmountArc(e.target.value)}
                      placeholder="0.1"
                    />
                    <Button variant="contained" onClick={onBid} disabled={placeBid.isPending || isEnded}>
                      Place bid
                    </Button>
                  </Stack>

                  {isEnded && auction.status !== 'settled' && (
                    <Button variant="outlined" onClick={onSettle}>
                      Settle auction
                    </Button>
                  )}

                  <Typography variant="caption" color="text.secondary">
                    Bids must exceed the current bid + increment.
                  </Typography>
                </Stack>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle1" fontWeight={800}>
                  Bid history
                </Typography>
                <Box sx={{ maxHeight: 360, overflow: 'auto', mt: 1 }}>
                  <Stack spacing={1}>
                    {bids.map((b: any) => (
                      <Box key={b.id} sx={{ p: 1, border: 1, borderColor: 'divider', borderRadius: 2 }}>
                        <Stack direction="row" justifyContent="space-between">
                          <Typography variant="body2" fontWeight={700}>
                            {formatEther(BigInt(b.amount_wei))} ARC
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(b.created_at).toLocaleString()}
                          </Typography>
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {b.bidder_address}
                        </Typography>
                      </Box>
                    ))}
                    {!bids.length && <Typography color="text.secondary">No bids yet.</Typography>}
                  </Stack>
                </Box>
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  );
}
