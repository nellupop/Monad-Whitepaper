import { Card, CardActionArea, CardContent, CardMedia, Chip, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { formatEther } from 'viem';

import { resolveBackendUrl } from '../utils/url';

function pickImage(images: any): string | undefined {
  if (Array.isArray(images) && images.length) return images[0];
  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images);
      if (Array.isArray(parsed) && parsed.length) return parsed[0];
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function AuctionCard({ auction }: { auction: any }) {
  const img = pickImage(auction.images);
  const priceWei = auction.current_price_wei ?? auction.start_price_wei;
  const timeRemaining = auction.time_remaining_seconds ?? 0;

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardActionArea component={RouterLink} to={`/auctions/${auction.id}`} sx={{ height: '100%' }}>
        {img && (
          <CardMedia component="img" height="180" image={resolveBackendUrl(img)} alt={auction.title} />
        )}
        <CardContent>
          <Stack spacing={1}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
              <Typography variant="subtitle1" fontWeight={800} noWrap>
                {auction.title}
              </Typography>
              <Chip size="small" label={auction.category} />
            </Stack>

            <Typography variant="body2" color="text.secondary" noWrap>
              Seller: {auction.display_name || auction.seller_address?.slice(0, 10) + '…'}
              {auction.is_verified ? ' • Verified' : ''}
            </Typography>

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2">
                Current: <b>{formatEther(BigInt(priceWei))} ARC</b>
              </Typography>
              <Typography variant="body2" color={timeRemaining < 300 ? 'error.main' : 'text.secondary'}>
                {timeRemaining <= 0 ? 'Ended' : `${Math.floor(timeRemaining / 60)}m`}
              </Typography>
            </Stack>

            <Typography variant="caption" color="text.secondary">
              {auction.bid_count ?? 0} bids
            </Typography>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
