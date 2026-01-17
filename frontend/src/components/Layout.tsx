import React from 'react';
import { AppBar, Box, Button, IconButton, Toolbar, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';

import { useThemeMode } from '../styles/theme';
import { ConnectWalletButton } from './Wallet';
import { useAuth } from '../contexts/AuthContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { mode, toggle } = useThemeMode();
  const { isAuthed, user, signOut } = useAuth();

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar sx={{ gap: 2 }}>
          <Typography
            component={RouterLink}
            to="/"
            variant="h6"
            sx={{ textDecoration: 'none', color: 'inherit', fontWeight: 800 }}
          >
            Arc Auctions
          </Typography>

          <Box sx={{ flex: 1 }} />

          {isAuthed && (
            <>
              <Button component={RouterLink} to="/create" color="inherit">
                Create
              </Button>
              <Button component={RouterLink} to="/dashboard" color="inherit">
                Dashboard
              </Button>
              {user?.is_admin && (
                <Button component={RouterLink} to="/admin" color="inherit">
                  Admin
                </Button>
              )}
              <Button onClick={signOut} color="inherit">
                Sign out
              </Button>
            </>
          )}

          <IconButton onClick={toggle} color="inherit" aria-label="Toggle dark mode">
            {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>

          <ConnectWalletButton />
        </Toolbar>
      </AppBar>

      {children}
    </Box>
  );
}
