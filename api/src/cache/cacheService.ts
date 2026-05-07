import NodeCache from 'node-cache';

const ttlSeconds = parseInt(process.env.CACHE_TTL_SECONDS ?? '3600', 10);

const cache = new NodeCache({ stdTTL: ttlSeconds });

export function get<T>(key: string): T | undefined {
  return cache.get<T>(key);
}

export function set<T>(key: string, value: T): void {
  cache.set(key, value);
}

export function del(key: string): void {
  cache.del(key);
}

export function indicadoresCacheKey(codigoIbge: string): string {
  return `indicadores:${codigoIbge}`;
}

export default cache;
