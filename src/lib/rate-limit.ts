import type { NextRequest } from "next/server";

const MAX_KEYS = 5000;
const hits = new Map<string, { count: number; resetAt: number }>();

/**
 * Conta tentativas por chave dentro de uma janela de tempo.
 * A contagem fica na memória da instância: freia força bruta simples, mas não é um limite global.
 */
export function isRateLimited(key: string, limit: number, windowMs: number, now = Date.now()) {
  if (hits.size > MAX_KEYS) {
    for (const [k, hit] of hits) if (hit.resetAt <= now) hits.delete(k);
  }
  const hit = hits.get(key);
  if (!hit || hit.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  hit.count += 1;
  return hit.count > limit;
}

export function clientIp(req: NextRequest) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
