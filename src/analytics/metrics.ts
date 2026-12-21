/**
 * Lightweight PostHog Metrics (OTLP/JSON) emitter.
 * Native fetch only — no OpenTelemetry SDK, no new dependencies.
 * Fail-open: missing key, network errors, and timeouts never throw to callers.
 *
 * Intentionally DOM-free so Cloudflare Pages Functions can import it safely.
 * Browser page-load emission is gated on production hosts via `isAnalyticsCaptureHost`.
 */

import { isAnalyticsCaptureHost } from "./hosts.ts";

export const METRICS_APP = "higher-ceiling" as const;
export const METRICS_SERVICE_NAME = "higher-ceiling" as const;
export const DEFAULT_METRICS_HOST = "https://us.i.posthog.com";
export const METRICS_TIMEOUT_MS = 1000;
export const PAGE_LOAD_METRIC = "app.web.page_load_ms" as const;
export const API_REQUESTS_METRIC = "app.api.requests" as const;
export const API_DURATION_METRIC = "app.api.duration_ms" as const;

/** Path prefixes excluded from client page-load metrics (admin/portal/auth/youth-form). */
export const EXCLUDED_METRICS_PATH_PREFIXES = [
  "/admin",
  "/portal",
  "/auth",
  "/login",
  "/signin",
  "/signup",
  "/join",
] as const;

/** Explicit histogram bounds (ms) for latency-style metrics. */
export const LATENCY_MS_BOUNDS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000] as const;

export type StatusClass = "2xx" | "4xx" | "5xx" | "other";

export type MetricsEnv = {
  VITE_PUBLIC_POSTHOG_KEY?: string;
  VITE_PUBLIC_POSTHOG_HOST?: string;
};

export type OtlpAttribute = {
  key: string;
  value: { stringValue: string };
};

export type OtlpMetric =
  | {
      name: string;
      unit: string;
      sum: {
        aggregationTemporality: 1;
        isMonotonic: true;
        dataPoints: Array<{
          timeUnixNano: string;
          asInt: string;
          attributes: OtlpAttribute[];
        }>;
      };
    }
  | {
      name: string;
      unit: string;
      histogram: {
        aggregationTemporality: 1;
        dataPoints: Array<{
          timeUnixNano: string;
          count: string;
          sum: number;
          min: number;
          max: number;
          bucketCounts: string[];
          explicitBounds: number[];
          attributes: OtlpAttribute[];
        }>;
      };
    };

export type OtlpExportPayload = {
  resourceMetrics: Array<{
    resource: { attributes: OtlpAttribute[] };
    scopeMetrics: Array<{
      scope: { name: string };
      metrics: OtlpMetric[];
    }>;
  }>;
};

export type EmitMetricsOptions = {
  env?: MetricsEnv;
  fetchFn?: typeof fetch;
  /** Browser calls should pass true; Workers omit/false (keepalive is browser-oriented). */
  keepalive?: boolean;
  timeoutMs?: number;
  nowNs?: () => string;
};

function attr(key: string, stringValue: string): OtlpAttribute {
  return { key, value: { stringValue } };
}

/** Resolve the same public PostHog key/host used by product analytics. */
export function resolveMetricsEnv(env: MetricsEnv = {}): {
  key: string;
  host: string;
  enabled: boolean;
} {
  const key = String(env.VITE_PUBLIC_POSTHOG_KEY ?? "").trim();
  const host = String(env.VITE_PUBLIC_POSTHOG_HOST ?? "").trim() || DEFAULT_METRICS_HOST;
  return { key, host, enabled: key.length > 0 };
}

/** Remove query string and hash from a URL or path string. */
export function stripMetricsPathQueryAndHash(value: string): string {
  const hashIndex = value.indexOf("#");
  const queryIndex = value.indexOf("?");
  let end = value.length;
  if (queryIndex >= 0) end = Math.min(end, queryIndex);
  if (hashIndex >= 0) end = Math.min(end, hashIndex);
  return value.slice(0, end);
}

export function metricsEndpoint(host: string = DEFAULT_METRICS_HOST): string {
  return `${String(host || DEFAULT_METRICS_HOST).replace(/\/$/, "")}/i/v1/metrics`;
}

export function nowUnixNano(date: Date = new Date()): string {
  return `${BigInt(date.getTime()) * 1_000_000n}`;
}

/** Map an HTTP status to a low-cardinality class for metric attributes. */
export function statusClassFromCode(status: number): StatusClass {
  if (status >= 200 && status < 300) return "2xx";
  if (status >= 400 && status < 500) return "4xx";
  if (status >= 500 && status < 600) return "5xx";
  return "other";
}

/**
 * Strip query/hash, drop a trailing slash (except `/`), and reject private/youth-form routes.
 * Returns null when the path must not be recorded.
 */
export function sanitizeMetricsPathname(path: string): string | null {
  let pathname = stripMetricsPathQueryAndHash(path).trim();
  if (!pathname.startsWith("/")) {
    try {
      pathname = new URL(pathname).pathname || "/";
    } catch {
      return null;
    }
  }
  if (pathname.length > 1 && pathname.endsWith("/")) {
    pathname = pathname.slice(0, -1);
  }
  if (isExcludedMetricsPath(pathname)) return null;
  return pathname;
}

export function isExcludedMetricsPath(pathname: string): boolean {
  const path = stripMetricsPathQueryAndHash(pathname);
  const normalized = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  for (const prefix of EXCLUDED_METRICS_PATH_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) return true;
  }
  return false;
}

export function bucketCountsForValue(value: number, bounds: readonly number[] = LATENCY_MS_BOUNDS): string[] {
  const counts = Array.from({ length: bounds.length + 1 }, () => 0);
  let placed = false;
  for (let i = 0; i < bounds.length; i += 1) {
    if (value <= bounds[i]!) {
      counts[i] = 1;
      placed = true;
      break;
    }
  }
  if (!placed) counts[bounds.length] = 1;
  return counts.map(String);
}

export function buildResourceAttributes(): OtlpAttribute[] {
  return [attr("service.name", METRICS_SERVICE_NAME), attr("app", METRICS_APP)];
}

export function buildCounterMetric(
  name: string,
  attributes: Record<string, string>,
  timeUnixNano: string,
  value = 1,
): OtlpMetric {
  return {
    name,
    unit: "1",
    sum: {
      aggregationTemporality: 1,
      isMonotonic: true,
      dataPoints: [
        {
          timeUnixNano,
          asInt: String(value),
          attributes: Object.entries(attributes).map(([key, stringValue]) => attr(key, stringValue)),
        },
      ],
    },
  };
}

export function buildHistogramMetric(
  name: string,
  valueMs: number,
  attributes: Record<string, string>,
  timeUnixNano: string,
): OtlpMetric {
  const safe = Number.isFinite(valueMs) && valueMs >= 0 ? valueMs : 0;
  return {
    name,
    unit: "ms",
    histogram: {
      aggregationTemporality: 1,
      dataPoints: [
        {
          timeUnixNano,
          count: "1",
          sum: safe,
          min: safe,
          max: safe,
          bucketCounts: bucketCountsForValue(safe),
          explicitBounds: [...LATENCY_MS_BOUNDS],
          attributes: Object.entries(attributes).map(([key, stringValue]) => attr(key, stringValue)),
        },
      ],
    },
  };
}

export function buildOtlpPayload(metrics: OtlpMetric[]): OtlpExportPayload {
  return {
    resourceMetrics: [
      {
        resource: { attributes: buildResourceAttributes() },
        scopeMetrics: [
          {
            scope: { name: "higher-ceiling-metrics" },
            metrics,
          },
        ],
      },
    ],
  };
}

/**
 * POST OTLP/JSON metrics to PostHog. No-op when the project key is unset.
 * Never throws — fetch failures and timeouts resolve false.
 */
export async function emitOtlpMetrics(
  metrics: OtlpMetric[],
  options: EmitMetricsOptions = {},
): Promise<boolean> {
  if (metrics.length === 0) return false;

  const { key, host, enabled } = resolveMetricsEnv(options.env);
  if (!enabled) return false;

  const fetchFn = options.fetchFn ?? globalThis.fetch;
  if (typeof fetchFn !== "function") return false;

  const timeoutMs = Math.min(options.timeoutMs ?? METRICS_TIMEOUT_MS, METRICS_TIMEOUT_MS);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // keepalive is browser-oriented; Workers RequestInit typings omit it, so cast for shared code.
    const init: RequestInit & { keepalive?: boolean } = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(buildOtlpPayload(metrics)),
      signal: controller.signal,
    };
    if (options.keepalive) init.keepalive = true;

    await fetchFn(metricsEndpoint(host), init);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export type PageLoadMetricSource = {
  performance?: {
    getEntriesByType?(type: string): Array<{ duration?: number }>;
  };
  location?: { pathname?: string; hostname?: string };
};

export type PageLoadWindow = {
  document: { readyState: string };
  performance?: {
    getEntriesByType?(type: string): Array<{ duration?: number }>;
  };
  location?: { pathname?: string; hostname?: string };
  addEventListener(type: "load", listener: () => void): void;
  removeEventListener(type: "load", listener: () => void): void;
  setTimeout(handler: () => void, timeout?: number): number;
  clearTimeout(id: number): void;
};

/**
 * Emit `app.web.page_load_ms` for a public pathname when navigation timing is available.
 * Skips non-production hosts, excluded routes, and missing/zero durations. Browser calls use keepalive.
 */
export async function emitPageLoadMetric(
  source: PageLoadMetricSource = typeof globalThis !== "undefined"
    ? (globalThis as unknown as PageLoadMetricSource)
    : {},
  options: EmitMetricsOptions = {},
): Promise<boolean> {
  const hostname = source.location?.hostname;
  if (hostname !== undefined && !isAnalyticsCaptureHost(hostname)) return false;

  const rawPath = source.location?.pathname ?? "/";
  const pathname = sanitizeMetricsPathname(rawPath);
  if (!pathname) return false;

  const nav = source.performance?.getEntriesByType?.("navigation")?.[0];
  const duration = nav?.duration;
  // duration is 0 until loadEventEnd is set — treat non-positive as unavailable.
  if (typeof duration !== "number" || !Number.isFinite(duration) || duration <= 0) return false;

  const timeUnixNano = (options.nowNs ?? nowUnixNano)();
  return emitOtlpMetrics(
    [
      buildHistogramMetric(
        PAGE_LOAD_METRIC,
        duration,
        { app: METRICS_APP, pathname },
        timeUnixNano,
      ),
    ],
    { keepalive: true, ...options },
  );
}

/**
 * Schedule `app.web.page_load_ms` after the window `load` event, deferring the
 * `PerformanceNavigationTiming.duration` read with `setTimeout(..., 0)` so
 * `loadEventEnd` is populated. Returns a cleanup that clears the timer and
 * removes the load listener (safe to call on React unmount).
 */
function browserPageLoadWindow(): PageLoadWindow | undefined {
  if (typeof globalThis === "undefined") return undefined;
  if (!("document" in globalThis) || !("addEventListener" in globalThis)) return undefined;
  return globalThis as unknown as PageLoadWindow;
}

export function schedulePageLoadMetric(
  options: EmitMetricsOptions = {},
  win: PageLoadWindow | undefined = browserPageLoadWindow(),
): () => void {
  if (!win) return () => {};

  let timer: number | undefined;
  let finished = false;

  const run = () => {
    if (finished) return;
    finished = true;
    timer = win.setTimeout(() => {
      timer = undefined;
      void emitPageLoadMetric(
        {
          performance: win.performance,
          location: {
            pathname: win.location?.pathname,
            hostname: win.location?.hostname,
          },
        },
        options,
      );
    }, 0);
  };

  const onLoad = () => {
    win.removeEventListener("load", onLoad);
    run();
  };

  if (win.document.readyState === "complete") {
    run();
  } else {
    win.addEventListener("load", onLoad);
  }

  return () => {
    win.removeEventListener("load", onLoad);
    if (timer !== undefined) {
      win.clearTimeout(timer);
      timer = undefined;
    }
    finished = true;
  };
}

export type ApiMetricsOptions = EmitMetricsOptions & {
  route: string;
  /** Optional start time in ms (defaults to Date.now()). */
  startedAtMs?: number;
};

/**
 * Time an API handler and emit `app.api.requests` + `app.api.duration_ms`.
 * Fail-open: metric emission never alters the response or throws.
 */
export async function withApiMetrics(
  options: ApiMetricsOptions,
  handler: () => Promise<Response> | Response,
): Promise<Response> {
  const startedAtMs = options.startedAtMs ?? Date.now();
  let response: Response;
  try {
    response = await handler();
  } catch (error) {
    const duration = Math.max(0, Date.now() - startedAtMs);
    const timeUnixNano = (options.nowNs ?? nowUnixNano)();
    void emitOtlpMetrics(
      [
        buildCounterMetric(
          API_REQUESTS_METRIC,
          { app: METRICS_APP, route: options.route, status_class: "5xx" },
          timeUnixNano,
        ),
        buildHistogramMetric(
          API_DURATION_METRIC,
          duration,
          { app: METRICS_APP, route: options.route, status_class: "5xx" },
          timeUnixNano,
        ),
      ],
      { keepalive: false, ...options },
    );
    throw error;
  }

  const duration = Math.max(0, Date.now() - startedAtMs);
  const statusClass = statusClassFromCode(response.status);
  const timeUnixNano = (options.nowNs ?? nowUnixNano)();
  void emitOtlpMetrics(
    [
      buildCounterMetric(
        API_REQUESTS_METRIC,
        { app: METRICS_APP, route: options.route, status_class: statusClass },
        timeUnixNano,
      ),
      buildHistogramMetric(
        API_DURATION_METRIC,
        duration,
        { app: METRICS_APP, route: options.route, status_class: statusClass },
        timeUnixNano,
      ),
    ],
    { keepalive: false, ...options },
  );
  return response;
}
