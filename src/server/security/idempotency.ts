import { createHash } from 'node:crypto';
import { redis } from '@devvit/web/server';

const LOCK_DURATION_MS = 10 * 60 * 1000;

type OperationClaim =
  | { ok: true; requestKey: string; operationKey: string }
  | { ok: false; reason: 'requestId' | 'operation' };

const hash = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

export const claimOperation = async (
  requestId: string,
  operation: string
): Promise<OperationClaim> => {
  const requestKey = `external:idempotency:request:${requestId}`;
  const operationKey = `external:idempotency:operation:${hash(operation)}`;
  const expiration = new Date(Date.now() + LOCK_DURATION_MS);

  const requestResult = await redis.set(requestKey, 'processing', {
    nx: true,
    expiration,
  });
  if (requestResult !== 'OK') {
    return { ok: false, reason: 'requestId' };
  }

  const operationResult = await redis.set(operationKey, requestId, {
    nx: true,
    expiration,
  });
  if (operationResult !== 'OK') {
    await redis.del(requestKey);
    return { ok: false, reason: 'operation' };
  }

  return { ok: true, requestKey, operationKey };
};

export const completeOperation = async (
  claim: Extract<OperationClaim, { ok: true }>,
  resultId: string
): Promise<void> => {
  await Promise.all([
    redis.set(claim.requestKey, `completed:${resultId}`),
    redis.set(claim.operationKey, `completed:${resultId}`),
  ]);
};

export const releaseOperation = async (
  claim: Extract<OperationClaim, { ok: true }>
): Promise<void> => {
  await redis.del(claim.requestKey, claim.operationKey);
};
