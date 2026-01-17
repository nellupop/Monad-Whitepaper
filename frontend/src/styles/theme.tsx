import React, { createContext, useContext, useMemo, useState } from 'react';
import { CssBaseline, ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material';

type ThemeModeContext = {
  mode: 'light' | 'dark';
  toggle: () => void;
};

const Ctx = createContext<ThemeModeContext | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('themeMode');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode
        },
        shape: { borderRadius: 12 }
      }),
    [mode]
  );

  const value = useMemo(
    () => ({
      mode,
      toggle: () => {
        setMode((m) => {
          const next = m === 'dark' ? 'light' : 'dark';
          localStorage.setItem('themeMode', next);
          return next;
        });
      }
    }),
    [mode]
  );

  return (
    <Ctx.Provider value={value}>
      <MuiThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </Ctx.Provider>
  );
}

export function useThemeMode() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useThemeMode must be used within ThemeProvider');
  return ctx;
}
