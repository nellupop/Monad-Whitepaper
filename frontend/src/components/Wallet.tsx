import { Button, Menu, MenuItem, Stack, Typography } from '@mui/material';
import React, { useMemo, useState } from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';

import { useAuth } from '../contexts/AuthContext';

function shortAddr(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function ConnectWalletButton() {
  const { connectors, connectAsync, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { address, isConnected } = useAccount();
  const { isAuthed, signIn } = useAuth();

  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  const available = useMemo(() => connectors.filter((c) => c.type !== 'mock'), [connectors]);

  if (!isConnected) {
    return (
      <>
        <Button variant="contained" onClick={(e) => setAnchorEl(e.currentTarget)} disabled={isPending}>
          Connect
        </Button>
        <Menu anchorEl={anchorEl} open={open} onClose={() => setAnchorEl(null)}>
          {available.map((c) => (
            <MenuItem
              key={c.uid}
              onClick={async () => {
                setAnchorEl(null);
                await connectAsync({ connector: c });
              }}
            >
              {c.name}
            </MenuItem>
          ))}
          {!available.length && <MenuItem disabled>No connectors configured</MenuItem>}
        </Menu>
      </>
    );
  }

  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
        {address ? shortAddr(address) : ''}
      </Typography>
      {isAuthed ? (
        <Button variant="outlined" onClick={() => disconnect()}>
          Disconnect
        </Button>
      ) : (
        <Button variant="contained" onClick={() => void signIn()}>
          Sign in
        </Button>
      )}
    </Stack>
  );
}
