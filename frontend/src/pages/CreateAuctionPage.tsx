import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  Grid,
  Step,
  StepLabel,
  Stepper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { parseEther } from 'viem';
import { useSnackbar } from 'notistack';
import { useNavigate } from 'react-router-dom';

import { api } from '../api/client';
import { resolveBackendUrl } from '../utils/url';

const schema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(10_000),
  category: z.string().min(2).max(64),
  images: z.array(z.string().url()).default([]),
  startPriceArc: z.string().min(1),
  reservePriceArc: z.string().optional(),
  durationHours: z.coerce.number().int().min(1).max(24 * 30),
  extensionsEnabled: z.boolean().default(true)
});

type FormValues = z.infer<typeof schema>;

const steps = ['Item', 'Images', 'Pricing', 'Confirm'];

export function CreateAuctionPage() {
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const [activeStep, setActiveStep] = useState(0);
  const [uploading, setUploading] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      images: [],
      extensionsEnabled: true,
      durationHours: 24
    }
  });

  const values = form.watch();

  const uploadImages = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('images', f));
      const { data } = await api.post('/api/uploads/images?folder=auctions', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const urls = (data.images ?? []).map((i: any) => i.url);
      form.setValue('images', [...(values.images ?? []), ...urls], { shouldDirty: true });
      enqueueSnackbar('Images uploaded', { variant: 'success' });
    } catch (e: any) {
      enqueueSnackbar(e?.response?.data?.error ?? e.message ?? 'Upload failed', { variant: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const next = async () => {
    if (activeStep === 0) {
      const ok = await form.trigger(['title', 'description', 'category']);
      if (!ok) return;
    }
    if (activeStep === 2) {
      const ok = await form.trigger(['startPriceArc', 'reservePriceArc', 'durationHours', 'extensionsEnabled']);
      if (!ok) return;
    }
    setActiveStep((s) => Math.min(steps.length - 1, s + 1));
  };

  const back = () => setActiveStep((s) => Math.max(0, s - 1));

  const submit = form.handleSubmit(async (v) => {
    try {
      const startPriceWei = parseEther(v.startPriceArc as `${number}`).toString();
      const reservePriceWei = v.reservePriceArc ? parseEther(v.reservePriceArc as `${number}`).toString() : undefined;
      const durationSeconds = v.durationHours * 3600;

      const { data } = await api.post('/api/auctions', {
        title: v.title,
        description: v.description,
        category: v.category,
        images: v.images,
        startPriceWei,
        reservePriceWei,
        durationSeconds,
        extensionsEnabled: v.extensionsEnabled
      });

      enqueueSnackbar('Auction created', { variant: 'success' });
      navigate(`/auctions/${data.auction.id}`);
    } catch (e: any) {
      enqueueSnackbar(e?.response?.data?.error ?? e.message ?? 'Failed to create auction', { variant: 'error' });
    }
  });

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h5" fontWeight={900} gutterBottom>
          Create auction
        </Typography>

        <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {activeStep === 0 && (
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField label="Title" fullWidth {...form.register('title')} error={!!form.formState.errors.title} />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Description"
                fullWidth
                multiline
                minRows={4}
                {...form.register('description')}
                error={!!form.formState.errors.description}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField label="Category" fullWidth {...form.register('category')} error={!!form.formState.errors.category} />
            </Grid>
          </Grid>
        )}

        {activeStep === 1 && (
          <Box>
            <Button variant="outlined" component="label" disabled={uploading}>
              Upload images
              <input hidden type="file" accept="image/*" multiple onChange={(e) => void uploadImages(e.target.files)} />
            </Button>

            <Grid container spacing={1} sx={{ mt: 2 }}>
              {(values.images ?? []).map((src) => (
                <Grid key={src} item xs={6} md={3}>
                  <Box
                    component="img"
                    src={resolveBackendUrl(src)}
                    alt="uploaded"
                    sx={{ width: '100%', height: 140, borderRadius: 2, objectFit: 'cover' }}
                  />
                </Grid>
              ))}
            </Grid>

            {!values.images?.length && (
              <Typography sx={{ mt: 2 }} color="text.secondary">
                Add at least one image for best results.
              </Typography>
            )}
          </Box>
        )}

        {activeStep === 2 && (
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                label="Starting price (ARC)"
                fullWidth
                {...form.register('startPriceArc')}
                error={!!form.formState.errors.startPriceArc}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField label="Reserve price (ARC)" fullWidth {...form.register('reservePriceArc')} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                label="Duration (hours)"
                type="number"
                fullWidth
                {...form.register('durationHours', { valueAsNumber: true })}
                error={!!form.formState.errors.durationHours}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControlLabel
                control={<Checkbox checked={values.extensionsEnabled} onChange={(e) => form.setValue('extensionsEnabled', e.target.checked)} />}
                label="Enable bid extensions (last-minute bids extend)"
              />
            </Grid>
          </Grid>
        )}

        {activeStep === 3 && (
          <Stack spacing={1}>
            <Typography fontWeight={800}>Review</Typography>
            <Typography>Title: {values.title}</Typography>
            <Typography>Category: {values.category}</Typography>
            <Typography>Duration: {values.durationHours} hours</Typography>
            <Typography>Starting: {values.startPriceArc} ARC</Typography>
            <Typography>Reserve: {values.reservePriceArc || '-'} ARC</Typography>
            <Typography>Extensions: {values.extensionsEnabled ? 'Enabled' : 'Disabled'}</Typography>
          </Stack>
        )}

        <Box sx={{ display: 'flex', gap: 1, mt: 3 }}>
          <Button onClick={back} disabled={activeStep === 0}>
            Back
          </Button>
          <Box sx={{ flex: 1 }} />
          {activeStep < 3 ? (
            <Button variant="contained" onClick={() => void next()}>
              Next
            </Button>
          ) : (
            <Button variant="contained" onClick={() => void submit()}>
              Submit
            </Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
