import type { Db } from '../db/types.js';
import type { Realtime } from './realtime.js';

export async function createNotification(
  db: Db,
  realtime: Realtime,
  params: { userAddress: string; type: string; message: string; data?: any }
) {
  const { userAddress, type, message, data } = params;
  const result = await db.query(
    'INSERT INTO notifications (user_address, type, message, data) VALUES ($1,$2,$3,$4) RETURNING *',
    [userAddress.toLowerCase(), type, message, data ? JSON.stringify(data) : null]
  );

  const notification = result.rows[0];
  realtime.emitUserNotification(userAddress, notification);
  return notification;
}
