import { avecRedis, redis } from './client.js';

const PRESENCE_TTL_SECONDS = 90;
const clePresence = (compteId: number) => `presence:compte:${compteId}`;

export async function actualiserPresence(compteId: number, jti: string): Promise<void> {
  const now = Date.now();
  await avecRedis(() => redis
    .multi()
    .zremrangebyscore(clePresence(compteId), '-inf', now)
    .zadd(clePresence(compteId), now + PRESENCE_TTL_SECONDS * 1000, jti)
    .expire(clePresence(compteId), PRESENCE_TTL_SECONDS)
    .exec());
}

export async function terminerPresence(compteId: number, jti: string): Promise<void> {
  await avecRedis(() => redis
    .multi()
    .zrem(clePresence(compteId), jti)
    .zremrangebyscore(clePresence(compteId), '-inf', Date.now())
    .exec());
}

export async function etatsPresence(compteIds: number[]): Promise<Map<number, boolean>> {
  if (compteIds.length === 0) return new Map();
  const now = Date.now();
  return avecRedis(async () => {
    const pipeline = redis.pipeline();
    for (const compteId of compteIds) {
      pipeline.zremrangebyscore(clePresence(compteId), '-inf', now);
      pipeline.zcount(clePresence(compteId), now + 1, '+inf');
    }
    const results = await pipeline.exec();
    const states = new Map<number, boolean>();
    compteIds.forEach((compteId, index) => {
      states.set(compteId, Number(results?.[index * 2 + 1]?.[1] ?? 0) > 0);
    });
    return states;
  });
}