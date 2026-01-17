import { Router } from 'express';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { asyncHandler } from '../utils/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { createNotification } from '../services/notificationService.js';

const createAuctionSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(10_000),
  category: z.string().min(2).max(64),
  images: z.array(z.string().url()).default([]),
  startPriceWei: z.string().regex(/^\d+$/),
  reservePriceWei: z.string().regex(/^\d+$/).optional(),
  durationSeconds: z.number().int().min(60).max(60 * 60 * 24 * 30),
  minIncrementWei: z.string().regex(/^\d+$/).optional(),
  extensionsEnabled: z.boolean().optional().default(true)
});

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

export function auctionsRouter(deps: AppDeps) {
  const { db, contract, realtime } = deps;
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const querySchema = z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(24),
        search: z.string().optional(),
        category: z.string().optional(),
        status: z.string().optional(),
        minPriceWei: z.string().regex(/^\d+$/).optional(),
        maxPriceWei: z.string().regex(/^\d+$/).optional(),
        minTimeRemainingSeconds: z.coerce.number().int().optional(),
        maxTimeRemainingSeconds: z.coerce.number().int().optional(),
        sort: z.enum(['endingSoon', 'newest', 'mostBids']).optional().default('endingSoon')
      });

      const q = querySchema.parse(req.query);

      await db.query("UPDATE auctions SET status = 'ended', updated_at = now() WHERE status = 'active' AND end_time < now()");

      const offset = (q.page - 1) * q.limit;

      const where: string[] = [];
      const params: any[] = [];

      if (q.search) {
        params.push(`%${q.search}%`);
        where.push(`(a.title ILIKE $${params.length} OR a.description ILIKE $${params.length})`);
      }
      if (q.category) {
        params.push(q.category);
        where.push(`a.category = $${params.length}`);
      }
      if (q.status) {
        params.push(q.status);
        where.push(`a.status = $${params.length}`);
      }
      if (q.minTimeRemainingSeconds != null) {
        params.push(q.minTimeRemainingSeconds);
        where.push(`EXTRACT(EPOCH FROM (a.end_time - now())) >= $${params.length}`);
      }
      if (q.maxTimeRemainingSeconds != null) {
        params.push(q.maxTimeRemainingSeconds);
        where.push(`EXTRACT(EPOCH FROM (a.end_time - now())) <= $${params.length}`);
      }

      const priceExpr = `COALESCE(b.max_amount, a.start_price_wei)`;
      if (q.minPriceWei) {
        params.push(q.minPriceWei);
        where.push(`${priceExpr} >= $${params.length}::numeric`);
      }
      if (q.maxPriceWei) {
        params.push(q.maxPriceWei);
        where.push(`${priceExpr} <= $${params.length}::numeric`);
      }

      const orderBy =
        q.sort === 'newest'
          ? 'a.created_at DESC'
          : q.sort === 'mostBids'
            ? 'COALESCE(b.bid_count, 0) DESC, a.end_time ASC'
            : 'a.end_time ASC';

      params.push(q.limit);
      params.push(offset);

      const sql = `
        SELECT
          a.*, 
          u.display_name,
          u.seller_rating,
          u.is_verified,
          COALESCE(b.max_amount, a.start_price_wei) AS current_price_wei,
          COALESCE(b.bid_count, 0) AS bid_count,
          GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (a.end_time - now()))))::int AS time_remaining_seconds
        FROM auctions a
        JOIN users u ON u.address = a.seller_address
        LEFT JOIN (
          SELECT auction_id, MAX(amount_wei) AS max_amount, COUNT(*)::int AS bid_count
          FROM bids
          GROUP BY auction_id
        ) b ON b.auction_id = a.id
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY ${orderBy}
        LIMIT $${params.length - 1} OFFSET $${params.length}
      `;

      const result = await db.query(sql, params);
      res.json({ auctions: result.rows, page: q.page, limit: q.limit });
    })
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const id = z.string().uuid().parse(req.params.id);

      await db.query("UPDATE auctions SET status = 'ended', updated_at = now() WHERE status = 'active' AND end_time < now()");

      const auction = await db.query(
        `
        SELECT a.*, u.display_name, u.seller_rating, u.is_verified
        FROM auctions a
        JOIN users u ON u.address = a.seller_address
        WHERE a.id = $1
        `,
        [id]
      );

      if (auction.rowCount === 0) {
        res.status(404).json({ error: 'Auction not found' });
        return;
      }

      const bids = await db.query(
        'SELECT * FROM bids WHERE auction_id = $1 ORDER BY created_at DESC LIMIT 200',
        [id]
      );

      res.json({ auction: auction.rows[0], bids: bids.rows });
    })
  );

  router.get(
    '/:id/bids',
    asyncHandler(async (req, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const bids = await db.query('SELECT * FROM bids WHERE auction_id = $1 ORDER BY created_at DESC', [id]);
      res.json({ bids: bids.rows });
    })
  );

  router.post(
    '/',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const body = createAuctionSchema.parse(req.body);
      const sellerAddress = normalizeAddress(req.user!.sub);

      await db.query(
        `INSERT INTO users (address) VALUES ($1)
         ON CONFLICT (address) DO UPDATE SET updated_at = now()`,
        [sellerAddress]
      );

      const endTime = new Date(Date.now() + body.durationSeconds * 1000);

      const inserted = await db.query(
        `
        INSERT INTO auctions (
          title, description, category, images, seller_address, start_price_wei, reserve_price_wei, min_increment_wei,
          end_time, extensions_enabled
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        RETURNING *
        `,
        [
          body.title,
          body.description,
          body.category,
          JSON.stringify(body.images),
          sellerAddress,
          body.startPriceWei,
          body.reservePriceWei ?? null,
          body.minIncrementWei ?? '1',
          endTime.toISOString(),
          body.extensionsEnabled
        ]
      );

      const auction = inserted.rows[0];

      const contractResult = await contract.createAuction({
        title: body.title,
        description: body.description,
        category: body.category,
        startPriceWei: BigInt(body.startPriceWei),
        reservePriceWei: BigInt(body.reservePriceWei ?? body.startPriceWei),
        endTimeUnix: BigInt(Math.floor(endTime.getTime() / 1000)),
        extensionsEnabled: body.extensionsEnabled
      });

      if (contractResult.onChainAuctionId != null || contractResult.txHash) {
        await db.query(
          'UPDATE auctions SET on_chain_auction_id = COALESCE($2, on_chain_auction_id), updated_at = now() WHERE id = $1',
          [auction.id, contractResult.onChainAuctionId != null ? contractResult.onChainAuctionId.toString() : null]
        );
      }

      if (contractResult.txHash) {
        await db.query(
          'INSERT INTO transactions (user_address, action, tx_hash, chain_id, metadata) VALUES ($1,$2,$3,$4,$5)',
          [sellerAddress, 'createAuction', contractResult.txHash, 5042002, JSON.stringify({ auctionId: auction.id })]
        );
      }

      await createNotification(db, realtime, {
        userAddress: sellerAddress,
        type: 'auction_created',
        message: `Auction created: ${body.title}`,
        data: { auctionId: auction.id }
      });

      res.status(201).json({ auction: { ...auction, on_chain_auction_id: contractResult.onChainAuctionId?.toString() } });
    })
  );

  router.put(
    '/:id',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const body = z
        .object({
          title: z.string().min(3).max(120).optional(),
          description: z.string().min(10).max(10_000).optional(),
          category: z.string().min(2).max(64).optional(),
          images: z.array(z.string().url()).optional(),
          extensionsEnabled: z.boolean().optional()
        })
        .parse(req.body);

      const address = normalizeAddress(req.user!.sub);
      const auction = await db.query('SELECT * FROM auctions WHERE id = $1', [id]);
      if (auction.rowCount === 0) {
        res.status(404).json({ error: 'Auction not found' });
        return;
      }
      if (normalizeAddress(auction.rows[0].seller_address) !== address) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const fields: string[] = [];
      const params: any[] = [];
      let i = 1;
      for (const [k, v] of Object.entries(body)) {
        if (v == null) continue;
        const col = k === 'extensionsEnabled' ? 'extensions_enabled' : k;
        params.push(k === 'images' ? JSON.stringify(v) : v);
        fields.push(`${col} = $${i++}`);
      }
      params.push(id);

      if (!fields.length) {
        res.json({ auction: auction.rows[0] });
        return;
      }

      const updated = await db.query(
        `UPDATE auctions SET ${fields.join(', ')}, updated_at = now() WHERE id = $${i} RETURNING *`,
        params
      );
      res.json({ auction: updated.rows[0] });
    })
  );

  router.delete(
    '/:id',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const address = normalizeAddress(req.user!.sub);

      const auction = await db.query('SELECT * FROM auctions WHERE id = $1', [id]);
      if (auction.rowCount === 0) {
        res.status(404).json({ error: 'Auction not found' });
        return;
      }
      if (normalizeAddress(auction.rows[0].seller_address) !== address) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }

      const updated = await db.query(
        "UPDATE auctions SET status = 'cancelled', updated_at = now() WHERE id = $1 RETURNING *",
        [id]
      );

      realtime.emitAuctionUpdate(id, { type: 'cancelled', auctionId: id });
      res.json({ auction: updated.rows[0] });
    })
  );

  router.post(
    '/:id/settle',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const auctionRes = await db.query('SELECT * FROM auctions WHERE id = $1', [id]);
      if (auctionRes.rowCount === 0) {
        res.status(404).json({ error: 'Auction not found' });
        return;
      }
      const auction = auctionRes.rows[0];
      if (auction.status === 'settled') {
        res.json({ ok: true, auction });
        return;
      }
      if (new Date(auction.end_time).getTime() > Date.now()) {
        res.status(400).json({ error: 'Auction has not ended yet' });
        return;
      }

      if (auction.on_chain_auction_id != null) {
        const tx = await contract.settleAuction(BigInt(auction.on_chain_auction_id));
        if (tx.txHash) {
          await db.query(
            'INSERT INTO transactions (user_address, action, tx_hash, chain_id, metadata) VALUES ($1,$2,$3,$4,$5)',
            [req.user!.sub, 'settleAuction', tx.txHash, 5042002, JSON.stringify({ auctionId: id })]
          );
        }
      }

      const updated = await db.query(
        "UPDATE auctions SET status = 'settled', updated_at = now() WHERE id = $1 RETURNING *",
        [id]
      );

      realtime.emitAuctionUpdate(id, { type: 'settled', auctionId: id });
      res.json({ auction: updated.rows[0] });
    })
  );

  router.post(
    '/:id/disputes',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const body = z.object({ description: z.string().min(10).max(5000) }).parse(req.body);
      const reporter = normalizeAddress(req.user!.sub);

      await db.query(
        `INSERT INTO users (address) VALUES ($1)
         ON CONFLICT (address) DO UPDATE SET updated_at = now()`,
        [reporter]
      );

      const created = await db.query(
        'INSERT INTO disputes (auction_id, reporter_address, description) VALUES ($1,$2,$3) RETURNING *',
        [id, reporter, body.description]
      );

      await createNotification(db, realtime, {
        userAddress: reporter,
        type: 'dispute_submitted',
        message: 'Your dispute has been submitted.',
        data: { disputeId: created.rows[0].id, auctionId: id }
      });

      res.status(201).json({ dispute: created.rows[0] });
    })
  );

  return router;
}
