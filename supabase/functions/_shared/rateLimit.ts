// deno-lint-ignore-file no-explicit-any
import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { jsonResponse } from './cors.ts';

export type RateLimitConfig = { max: number; windowSeconds: number };

// Per-endpoint limits, tuned to keep a real user inside the free Groq/Anthropic
// quotas while staying generous enough for normal usage.
export const RATE_LIMITS: Record<string, RateLimitConfig> = {
  'ai-chat': { max: 40, windowSeconds: 60 * 60 },
  'generate-meal-plan': { max: 6, windowSeconds: 60 * 60 },
  'parse-food-log': { max: 60, windowSeconds: 60 * 60 },
  'swap-meal': { max: 25, windowSeconds: 60 * 60 },
  'start-session': { max: 20, windowSeconds: 60 * 60 },
};

/**
 * Enforces the per-user rate limit for an endpoint. Returns a ready-to-send 429
 * Response when the user is over the limit, or null when the call is allowed
 * (and has been recorded). Fails open: if the usage check itself errors, the
 * request is allowed through so a transient DB issue never blocks the product.
 */
export async function enforceRateLimit(
  svc: SupabaseClient,
  userId: string,
  endpoint: keyof typeof RATE_LIMITS | string,
): Promise<Response | null> {
  const cfg = RATE_LIMITS[endpoint] ?? { max: 30, windowSeconds: 60 * 60 };
  try {
    const { data, error } = await svc.rpc('check_and_record_usage', {
      p_user_id: userId,
      p_endpoint: endpoint,
      p_max: cfg.max,
      p_window_seconds: cfg.windowSeconds,
    });
    if (error) {
      console.warn('[rateLimit] check failed, allowing through:', error.message);
      return null;
    }
    if (data === false) {
      return jsonResponse(
        {
          error:
            'You are doing that too often. Please wait a few minutes and try again.',
          code: 'rate_limited',
        },
        429,
      );
    }
    return null;
  } catch (e) {
    console.warn(
      '[rateLimit] unexpected error, allowing through:',
      e instanceof Error ? e.message : String(e),
    );
    return null;
  }
}
