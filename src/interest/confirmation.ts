import type { Interest } from "./schema.ts";

export type InterestRecord = Interest & { at: string };

/**
 * Hook for the confirmation email, called once after a signup is stored.
 * Deliberately a no-op for now: sending (Cloudflare Email Sending from
 * info@higherceiling.org, plus SPF/DKIM) is a separate, approved story.
 * Keep the signature stable so adding it needs no change to the endpoint.
 */
export async function sendConfirmation(_env: unknown, _record: InterestRecord): Promise<void> {
  return;
}
