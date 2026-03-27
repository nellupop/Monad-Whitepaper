import crypto from 'crypto';

export function randomNonce(bytes = 16) {
  return crypto.randomBytes(bytes).toString('hex');
}
