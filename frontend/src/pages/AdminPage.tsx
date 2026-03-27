import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  Typography
} from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '../api/client';

export function AdminPage() {
  const qc = useQueryClient();

  const dashboard = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: async () => (await api.get('/api/admin/dashboard')).data
  });

  const disputes = useQuery({
    queryKey: ['adminDisputes'],
    queryFn: async () => (await api.get('/api/admin/disputes')).data
  });

  const resolve = async (id: string) => {
    const resolution = window.prompt('Resolution');
    if (!resolution) return;
    await api.post(`/api/admin/disputes/${id}/resolve`, { resolution });
    await qc.invalidateQueries({ queryKey: ['adminDisputes'] });
  };

  return (
    <Stack spacing={2}>
      <Typography variant="h5" fontWeight={900}>
        Admin
      </Typography>

      <Card variant="outlined">
        <CardContent>
          <Typography fontWeight={900}>Analytics</Typography>
          <Divider sx={{ my: 1 }} />
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{JSON.stringify(dashboard.data?.dashboard ?? {}, null, 2)}</pre>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent>
          <Typography fontWeight={900}>Disputes</Typography>
          <Divider sx={{ my: 1 }} />
          <Stack spacing={1}>
            {(disputes.data?.disputes ?? []).map((d: any) => (
              <Box key={d.id} sx={{ p: 1, border: 1, borderColor: 'divider', borderRadius: 2 }}>
                <Typography fontWeight={800}>{d.auction_title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {d.description}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Status: {d.status}
                </Typography>
                <Box sx={{ mt: 1 }}>
                  {d.status === 'open' && (
                    <Button size="small" variant="outlined" onClick={() => void resolve(d.id)}>
                      Resolve
                    </Button>
                  )}
                </Box>
              </Box>
            ))}
            {!disputes.data?.disputes?.length && <Typography color="text.secondary">No disputes.</Typography>}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
