import { Router } from 'express';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { requireAdmin, requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

export function adminRouter({ db }: AppDeps) {
  const router = Router();

  router.get(
    '/dashboard',
    requireAuth,
    requireAdmin,
    asyncHandler(async (_req: AuthedRequest, res) => {
      const metrics = await db.query(
        `
        WITH top_bids AS (
          SELECT DISTINCT ON (auction_id) auction_id, amount_wei
          FROM bids
          ORDER BY auction_id, amount_wei DESC, created_at ASC
        )
        SELECT
          (SELECT COUNT(*)::int FROM users) AS users,
          (SELECT COUNT(*)::int FROM auctions WHERE status = 'active') AS active_auctions,
          (SELECT COUNT(*)::int FROM auctions WHERE end_time < now()) AS ended_auctions,
          (SELECT COUNT(*)::int FROM bids) AS total_bids,
          (SELECT COUNT(*)::int FROM disputes WHERE status = 'open') AS open_disputes,
          COALESCE((SELECT SUM(tb.amount_wei)::text FROM top_bids tb JOIN auctions a ON a.id = tb.auction_id WHERE a.end_time < now() AND a.status <> 'cancelled'), '0') AS total_volume_wei
        `
      );

      res.json({ dashboard: metrics.rows[0] });
    })
  );

  router.get(
    '/disputes',
    requireAuth,
    requireAdmin,
    asyncHandler(async (_req: AuthedRequest, res) => {
      const disputes = await db.query(
        `
        SELECT d.*, a.title AS auction_title
        FROM disputes d
        JOIN auctions a ON a.id = d.auction_id
        ORDER BY d.created_at DESC
        LIMIT 200
        `
      );
      res.json({ disputes: disputes.rows });
    })
  );

  router.post(
    '/disputes/:id/resolve',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthedRequest, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const body = z.object({ resolution: z.string().min(3).max(5000) }).parse(req.body);

      const updated = await db.query(
        "UPDATE disputes SET status = 'resolved', resolution = $2, resolved_at = now() WHERE id = $1 RETURNING *",
        [id, body.resolution]
      );

      await db.query('INSERT INTO admin_logs (action, actor_address, metadata) VALUES ($1,$2,$3)', [
        'resolve_dispute',
        normalizeAddress(req.user!.sub),
        JSON.stringify({ disputeId: id })
      ]);

      res.json({ dispute: updated.rows[0] ?? null });
    })
  );

  router.post(
    '/users/:address/verify',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthedRequest, res) => {
      const address = normalizeAddress(z.string().min(1).parse(req.params.address));

      const updated = await db.query('UPDATE users SET is_verified = TRUE, updated_at = now() WHERE address = $1 RETURNING *', [
        address
      ]);

      await db.query('INSERT INTO admin_logs (action, actor_address, target_address) VALUES ($1,$2,$3)', [
        'verify_seller',
        normalizeAddress(req.user!.sub),
        address
      ]);

      res.json({ user: updated.rows[0] ?? null });
    })
  );

  router.post(
    '/users/:address/ban',
    requireAuth,
    requireAdmin,
    asyncHandler(async (req: AuthedRequest, res) => {
      const address = normalizeAddress(z.string().min(1).parse(req.params.address));

      const updated = await db.query('UPDATE users SET is_banned = TRUE, updated_at = now() WHERE address = $1 RETURNING *', [
        address
      ]);

      await db.query('INSERT INTO admin_logs (action, actor_address, target_address) VALUES ($1,$2,$3)', [
        'ban_user',
        normalizeAddress(req.user!.sub),
        address
      ]);

      res.json({ user: updated.rows[0] ?? null });
    })
  );

  return router;
}
