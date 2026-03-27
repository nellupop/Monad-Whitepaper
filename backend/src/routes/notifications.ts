import { Router } from 'express';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

export function notificationsRouter({ db }: AppDeps) {
  const router = Router();

  router.get(
    '/',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const userAddress = normalizeAddress(req.user!.sub);
      const notifications = await db.query(
        'SELECT * FROM notifications WHERE user_address = $1 ORDER BY created_at DESC LIMIT 200',
        [userAddress]
      );
      res.json({ notifications: notifications.rows });
    })
  );

  router.put(
    '/:id/read',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const userAddress = normalizeAddress(req.user!.sub);
      const updated = await db.query(
        'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_address = $2 RETURNING *',
        [id, userAddress]
      );
      res.json({ notification: updated.rows[0] ?? null });
    })
  );

  router.delete(
    '/:id',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const userAddress = normalizeAddress(req.user!.sub);
      await db.query('DELETE FROM notifications WHERE id = $1 AND user_address = $2', [id, userAddress]);
      res.json({ ok: true });
    })
  );

  return router;
}
