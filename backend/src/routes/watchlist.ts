import { Router } from 'express';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

export function watchlistRouter({ db }: AppDeps) {
  const router = Router();

  router.post(
    '/:auctionId',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const auctionId = z.string().uuid().parse(req.params.auctionId);
      const userAddress = normalizeAddress(req.user!.sub);

      await db.query(
        `INSERT INTO watchlist (user_address, auction_id)
         VALUES ($1, $2)
         ON CONFLICT (user_address, auction_id) DO NOTHING`,
        [userAddress, auctionId]
      );

      res.status(201).json({ ok: true });
    })
  );

  router.delete(
    '/:auctionId',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const auctionId = z.string().uuid().parse(req.params.auctionId);
      const userAddress = normalizeAddress(req.user!.sub);

      await db.query('DELETE FROM watchlist WHERE user_address = $1 AND auction_id = $2', [userAddress, auctionId]);
      res.json({ ok: true });
    })
  );

  router.get(
    '/',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const userAddress = normalizeAddress(req.user!.sub);

      const items = await db.query(
        `
        SELECT a.*
        FROM watchlist w
        JOIN auctions a ON a.id = w.auction_id
        WHERE w.user_address = $1
        ORDER BY w.created_at DESC
        LIMIT 200
        `,
        [userAddress]
      );

      res.json({ watchlist: items.rows });
    })
  );

  return router;
}
