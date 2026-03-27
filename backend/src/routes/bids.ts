import { Router } from 'express';
import { z } from 'zod';

import type { AppDeps } from '../app.js';
import { asyncHandler } from '../utils/http.js';
import { requireAuth, type AuthedRequest } from '../middleware/auth.js';
import { createNotification } from '../services/notificationService.js';

function normalizeAddress(address: string) {
  return address.toLowerCase();
}

const placeBidSchema = z.object({
  auctionId: z.string().uuid(),
  amountWei: z.string().regex(/^\d+$/),
  txHash: z.string().optional()
});

export function bidsRouter(deps: AppDeps) {
  const { db, contract, realtime } = deps;
  const router = Router();

  router.post(
    '/',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const body = placeBidSchema.parse(req.body);
      const bidder = normalizeAddress(req.user!.sub);

      await db.query(
        `INSERT INTO users (address) VALUES ($1)
         ON CONFLICT (address) DO UPDATE SET updated_at = now()`,
        [bidder]
      );

      const result = await db.tx(async (tx) => {
        const auctionRes = await tx.query(
          'SELECT * FROM auctions WHERE id = $1 FOR UPDATE',
          [body.auctionId]
        );
        if (auctionRes.rowCount === 0) {
          return { error: { status: 404, message: 'Auction not found' } } as const;
        }

        const auction = auctionRes.rows[0];
        if (auction.status !== 'active') {
          return { error: { status: 400, message: 'Auction is not active' } } as const;
        }

        const now = Date.now();
        const endMs = new Date(auction.end_time).getTime();
        if (endMs <= now) {
          await tx.query("UPDATE auctions SET status = 'ended', updated_at = now() WHERE id = $1", [body.auctionId]);
          return { error: { status: 400, message: 'Auction has ended' } } as const;
        }

        const topBidRes = await tx.query(
          'SELECT * FROM bids WHERE auction_id = $1 ORDER BY amount_wei DESC, created_at ASC LIMIT 1',
          [body.auctionId]
        );

        const currentBidWei = topBidRes.rowCount
          ? BigInt(topBidRes.rows[0].amount_wei)
          : BigInt(auction.start_price_wei);

        const minIncrementWei = BigInt(auction.min_increment_wei ?? '1');
        const nextMin = currentBidWei + minIncrementWei;
        const amountWei = BigInt(body.amountWei);

        if (amountWei < nextMin) {
          return {
            error: {
              status: 400,
              message: `Bid too low. Minimum is ${nextMin.toString()} wei.`
            }
          } as const;
        }

        let txHash = body.txHash;
        if (!txHash && auction.on_chain_auction_id != null) {
          const onChainAuctionId = BigInt(auction.on_chain_auction_id);
          const r = await contract.placeBid({ onChainAuctionId, amountWei });
          txHash = r.txHash;
        }

        const inserted = await tx.query(
          'INSERT INTO bids (auction_id, bidder_address, amount_wei, transaction_hash) VALUES ($1,$2,$3,$4) RETURNING *',
          [body.auctionId, bidder, amountWei.toString(), txHash ?? null]
        );

        if (txHash) {
          await tx.query(
            'INSERT INTO transactions (user_address, action, tx_hash, chain_id, metadata) VALUES ($1,$2,$3,$4,$5)',
            [bidder, 'placeBid', txHash, 5042002, JSON.stringify({ auctionId: body.auctionId, amountWei: amountWei.toString() })]
          );
        }

        const msRemaining = endMs - now;
        if (auction.extensions_enabled && msRemaining <= Number(auction.extension_window_seconds) * 1000) {
          const newEnd = new Date(endMs + Number(auction.extension_duration_seconds) * 1000);
          await tx.query(
            'UPDATE auctions SET end_time = $2, extended_count = extended_count + 1, updated_at = now() WHERE id = $1',
            [body.auctionId, newEnd.toISOString()]
          );
          return { bid: inserted.rows[0], auctionExtendedTo: newEnd.toISOString(), prevTopBid: topBidRes.rows[0] ?? null };
        }

        return { bid: inserted.rows[0], prevTopBid: topBidRes.rows[0] ?? null };
      });

      if ('error' in result) {
        res.status(result.error.status).json({ error: result.error.message });
        return;
      }

      realtime.emitAuctionBid(body.auctionId, result.bid);
      if (result.auctionExtendedTo) {
        realtime.emitAuctionUpdate(body.auctionId, { type: 'extended', endTime: result.auctionExtendedTo });
      }

      if (result.prevTopBid?.bidder_address && normalizeAddress(result.prevTopBid.bidder_address) !== bidder) {
        await createNotification(db, realtime, {
          userAddress: result.prevTopBid.bidder_address,
          type: 'outbid',
          message: `You were outbid on auction ${body.auctionId}.`,
          data: { auctionId: body.auctionId }
        });
      }

      res.status(201).json({ bid: result.bid, auctionExtendedTo: result.auctionExtendedTo ?? null });
    })
  );

  router.get(
    '/my-bids',
    requireAuth,
    asyncHandler(async (req: AuthedRequest, res) => {
      const bidder = normalizeAddress(req.user!.sub);
      const bids = await db.query(
        `
        SELECT b.*, a.title, a.status, a.end_time
        FROM bids b
        JOIN auctions a ON a.id = b.auction_id
        WHERE b.bidder_address = $1
        ORDER BY b.created_at DESC
        LIMIT 500
        `,
        [bidder]
      );

      res.json({ bids: bids.rows });
    })
  );

  return router;
}
