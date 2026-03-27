import { Router } from 'express';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { asyncHandler } from '../utils/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

export function usersRouter({ db }: AppDeps) {
  const router = Router();

  router.get(
    '/:address',
    asyncHandler(async (req, res) => {
      const address = normalizeAddress(z.string().min(1).parse(req.params.address));
      const user = await db.query(
        'SELECT address, display_name, bio, avatar_url, seller_rating, is_verified, created_at FROM users WHERE address = $1',
        [address]
      );
      res.json({ user: user.rows[0] ?? null });
    })
  );

  router.put(
    '/profile',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const body = z
        .object({
          displayName: z.string().min(1).max(64).optional(),
          bio: z.string().max(2000).optional(),
          avatarUrl: z.string().url().optional()
        })
        .parse(req.body);

      const address = normalizeAddress(req.user!.sub);

      const updated = await db.query(
        `
        INSERT INTO users (address, display_name, bio, avatar_url)
        VALUES ($1,$2,$3,$4)
        ON CONFLICT (address)
        DO UPDATE SET display_name = COALESCE(EXCLUDED.display_name, users.display_name),
                      bio = COALESCE(EXCLUDED.bio, users.bio),
                      avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
                      updated_at = now()
        RETURNING *
        `,
        [address, body.displayName ?? null, body.bio ?? null, body.avatarUrl ?? null]
      );

      res.json({ user: updated.rows[0] });
    })
  );

  router.get(
    '/:address/auctions',
    asyncHandler(async (req, res) => {
      const address = normalizeAddress(z.string().min(1).parse(req.params.address));
      const auctions = await db.query(
        'SELECT * FROM auctions WHERE seller_address = $1 ORDER BY created_at DESC LIMIT 200',
        [address]
      );
      res.json({ auctions: auctions.rows });
    })
  );

  router.get(
    '/:address/wins',
    asyncHandler(async (req, res) => {
      const address = normalizeAddress(z.string().min(1).parse(req.params.address));
      const wins = await db.query(
        `
        WITH top_bids AS (
          SELECT DISTINCT ON (auction_id)
            auction_id, bidder_address, amount_wei, transaction_hash, created_at
          FROM bids
          ORDER BY auction_id, amount_wei DESC, created_at ASC
        )
        SELECT a.*, tb.amount_wei AS winning_bid_wei, tb.transaction_hash AS winning_tx_hash
        FROM auctions a
        JOIN top_bids tb ON tb.auction_id = a.id
        WHERE tb.bidder_address = $1
          AND a.end_time < now()
        ORDER BY a.end_time DESC
        LIMIT 200
        `,
        [address]
      );

      res.json({ wins: wins.rows });
    })
  );

  router.get(
    '/me/transactions',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const address = normalizeAddress(req.user!.sub);
      const txs = await db.query(
        'SELECT * FROM transactions WHERE user_address = $1 ORDER BY created_at DESC LIMIT 500',
        [address]
      );
      res.json({ transactions: txs.rows });
    })
  );

  return router;
}
