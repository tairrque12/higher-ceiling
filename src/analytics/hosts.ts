/** Production hosts that may capture analytics/metrics when the public key is set. */
export const PRODUCTION_ANALYTICS_HOSTS = [
  "higherceiling.org",
  "www.higherceiling.org",
  "higher-ceiling.pages.dev",
] as const;

/**
 * True only for production site hosts. Preview/dev hosts (localhost, 127.0.0.1,
 * *.vercel.app, and `<hash>.higher-ceiling.pages.dev`) always return false.
 */
export function isAnalyticsCaptureHost(hostname: string): boolean {
  const host = String(hostname ?? "")
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");
  if (!host) return false;
  if (host === "localhost" || host === "127.0.0.1") return false;
  if (host.endsWith(".vercel.app")) return false;
  if (host.endsWith(".higher-ceiling.pages.dev") && host !== "higher-ceiling.pages.dev") {
    return false;
  }
  return (PRODUCTION_ANALYTICS_HOSTS as readonly string[]).includes(host);
}
