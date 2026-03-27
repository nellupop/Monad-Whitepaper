import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { env, adminAddressSet } from '../config.js';
import { asyncHandler } from '../utils/http.js';
import { randomNonce } from '../utils/crypto.js';
import { buildSignInMessage, verifyAddressSignature } from '../services/authService.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

export function authRouter({ db }: AppDeps) {
  const router = Router();

  router.get(
    '/nonce',
    asyncHandler(async (req, res) => {
      const address = z.string().min(1).parse(req.query.address);
      const addr = normalizeAddress(address);

      const nonce = randomNonce(16);
      const expiresAt = new Date(Date.now() + 10 * 60_000);

      await db.query(
        `INSERT INTO auth_nonces (address, nonce, expires_at)
         VALUES ($1, $2, $3)
         ON CONFLICT (address) DO UPDATE SET nonce = EXCLUDED.nonce, expires_at = EXCLUDED.expires_at`,
        [addr, nonce, expiresAt.toISOString()]
      );

      const message = buildSignInMessage({ address: addr, nonce, chainId: env.ARC_CHAIN_ID });
      res.json({ address: addr, nonce, message, expiresAt });
    })
  );

  router.post(
    '/verify-signature',
    asyncHandler(async (req, res) => {
      const body = z
        .object({
          address: z.string().min(1),
          signature: z.string().min(1)
        })
        .parse(req.body);

      const addr = normalizeAddress(body.address);
      const nonceRow = await db.query<{ nonce: string; expires_at: string }>(
        'SELECT nonce, expires_at FROM auth_nonces WHERE address = $1',
        [addr]
      );
      if (nonceRow.rowCount === 0) {
        res.status(400).json({ error: 'Missing nonce. Call GET /api/auth/nonce?address=...' });
        return;
      }

      const { nonce, expires_at } = nonceRow.rows[0];
      if (new Date(expires_at).getTime() < Date.now()) {
        res.status(400).json({ error: 'Nonce expired' });
        return;
      }

      const message = buildSignInMessage({ address: addr, nonce, chainId: env.ARC_CHAIN_ID });
      const ok = verifyAddressSignature({ address: addr, message, signature: body.signature });
      if (!ok) {
        res.status(401).json({ error: 'Invalid signature' });
        return;
      }

      const isAdmin = adminAddressSet.has(addr);

      await db.query(
        `INSERT INTO users (address, is_admin)
         VALUES ($1, $2)
         ON CONFLICT (address) DO UPDATE SET is_admin = users.is_admin OR EXCLUDED.is_admin, updated_at = now()`,
        [addr, isAdmin]
      );

      await db.query('DELETE FROM auth_nonces WHERE address = $1', [addr]);

      const token = jwt.sign({ sub: addr, isAdmin }, env.JWT_SECRET, { expiresIn: '7d' });
      res.json({ token });
    })
  );

  router.post('/logout', (_req, res) => res.json({ ok: true }));

  router.get(
    '/user',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const address = req.user!.sub;
      const user = await db.query('SELECT * FROM users WHERE address = $1', [address]);
      res.json({ user: user.rows[0] ?? null });
    })
  );

  return router;
}
