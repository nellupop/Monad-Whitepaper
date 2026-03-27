import { Box, Grid, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useMemo, useState } from 'react';

import { useAuctions } from '../api/queries';
import { AuctionCard } from '../components/AuctionCard';

export function HomePage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [sort, setSort] = useState<'endingSoon' | 'newest' | 'mostBids'>('endingSoon');

  const params = useMemo(
    () => ({
      search: search || undefined,
      status,
      sort,
      page: 1,
      limit: 24
    }),
    [search, status, sort]
  );

  const { data, isLoading, error } = useAuctions(params);

  return (
    <Stack spacing={2}>
      <Typography variant="h5" fontWeight={900}>
        Browse auctions
      </Typography>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <TextField
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search auctions"
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            )
          }}
        />
        <TextField select label="Status" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="ended">Ended</MenuItem>
          <MenuItem value="settled">Settled</MenuItem>
          <MenuItem value="cancelled">Cancelled</MenuItem>
        </TextField>
        <TextField select label="Sort" value={sort} onChange={(e) => setSort(e.target.value as any)} sx={{ minWidth: 180 }}>
          <MenuItem value="endingSoon">Ending soon</MenuItem>
          <MenuItem value="newest">Newest</MenuItem>
          <MenuItem value="mostBids">Most bids</MenuItem>
        </TextField>
      </Stack>

      {error && (
        <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 2 }}>
          <Typography color="error">Failed to load auctions.</Typography>
        </Box>
      )}

      <Grid container spacing={2}>
        {(isLoading ? Array.from({ length: 8 }).map((_, i) => ({ id: `s-${i}` })) : data?.auctions ?? []).map(
          (auction: any) => (
            <Grid key={auction.id} item xs={12} sm={6} md={4}>
              {auction.title ? (
                <AuctionCard auction={auction} />
              ) : (
                <Box sx={{ height: 280, border: 1, borderColor: 'divider', borderRadius: 2 }} />
              )}
            </Grid>
          )
        )}
      </Grid>
    </Stack>
  );
}
