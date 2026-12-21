import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  API_DURATION_METRIC,
  API_REQUESTS_METRIC,
  DEFAULT_METRICS_HOST,
  EXCLUDED_METRICS_PATH_PREFIXES,
  LATENCY_MS_BOUNDS,
  METRICS_APP,
  METRICS_SERVICE_NAME,
  METRICS_TIMEOUT_MS,
  PAGE_LOAD_METRIC,
  bucketCountsForValue,
  buildCounterMetric,
  buildHistogramMetric,
  buildOtlpPayload,
  emitOtlpMetrics,
  emitPageLoadMetric,
  isExcludedMetricsPath,
  metricsEndpoint,
  sanitizeMetricsPathname,
  schedulePageLoadMetric,
  statusClassFromCode,
  withApiMetrics,
} from "./metrics.ts";
import { APP_SUPER_PROPERTY, DEFAULT_POSTHOG_HOST, isAnalyticsCaptureHost } from "./posthog.ts";

const PROD_HOST = "higherceiling.org";

const FIXED_NS = "1700000000000000000";

type FetchCall = {
  url: string;
  init: RequestInit;
};

function recordingFetch(calls: FetchCall[], behavior: "ok" | "reject" | "hang" = "ok"): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, init: init ?? {} });
    if (behavior === "reject") throw new Error("network down");
    if (behavior === "hang") {
      return await new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) return;
        if (signal.aborted) {
          reject(new DOMException("Aborted", "AbortError"));
          return;
        }
        signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), {
          once: true,
        });
      });
    }
    return new Response(null, { status: 200 });
  }) as typeof fetch;
}

describe("metricsEndpoint", () => {
  it("targets /i/v1/metrics and strips a trailing slash from the host", () => {
    assert.equal(metricsEndpoint("https://us.i.posthog.com"), "https://us.i.posthog.com/i/v1/metrics");
    assert.equal(metricsEndpoint("https://us.i.posthog.com/"), "https://us.i.posthog.com/i/v1/metrics");
    assert.equal(metricsEndpoint(""), `${DEFAULT_METRICS_HOST}/i/v1/metrics`);
    assert.equal(DEFAULT_METRICS_HOST, DEFAULT_POSTHOG_HOST);
  });
});

describe("sanitizeMetricsPathname + exclusions", () => {
  it("strips query strings and hashes from pathnames", () => {
    assert.equal(sanitizeMetricsPathname("/privacy?role=student#top"), "/privacy");
    assert.equal(sanitizeMetricsPathname("/?utm=1"), "/");
  });

  it("normalizes a trailing slash except for root", () => {
    assert.equal(sanitizeMetricsPathname("/privacy/"), "/privacy");
    assert.equal(sanitizeMetricsPathname("/"), "/");
  });

  it("excludes admin, portal, auth, and youth-form (/join) routes", () => {
    for (const prefix of EXCLUDED_METRICS_PATH_PREFIXES) {
      assert.equal(isExcludedMetricsPath(prefix), true);
      assert.equal(isExcludedMetricsPath(`${prefix}/nested`), true);
      assert.equal(sanitizeMetricsPathname(`${prefix}?x=1`), null);
    }
    assert.equal(sanitizeMetricsPathname("/join?role=student"), null);
    assert.equal(sanitizeMetricsPathname("/admin/users"), null);
    assert.equal(sanitizeMetricsPathname("/portal"), null);
    assert.equal(sanitizeMetricsPathname("/"), "/");
    assert.equal(sanitizeMetricsPathname("/privacy"), "/privacy");
  });
});

describe("statusClassFromCode", () => {
  it("maps statuses into 2xx/4xx/5xx buckets", () => {
    assert.equal(statusClassFromCode(200), "2xx");
    assert.equal(statusClassFromCode(201), "2xx");
    assert.equal(statusClassFromCode(400), "4xx");
    assert.equal(statusClassFromCode(404), "4xx");
    assert.equal(statusClassFromCode(500), "5xx");
    assert.equal(statusClassFromCode(503), "5xx");
    assert.equal(statusClassFromCode(100), "other");
  });
});

describe("OTLP payload shape", () => {
  it("includes service.name and app: higher-ceiling on the resource", () => {
    const payload = buildOtlpPayload([
      buildCounterMetric(API_REQUESTS_METRIC, { app: "higher-ceiling", route: "/api/interest", status_class: "2xx" }, FIXED_NS),
    ]);
    const resourceAttrs = payload.resourceMetrics[0]!.resource.attributes;
    assert.deepEqual(
      resourceAttrs.find((a) => a.key === "service.name"),
      { key: "service.name", value: { stringValue: METRICS_SERVICE_NAME } },
    );
    assert.deepEqual(
      resourceAttrs.find((a) => a.key === "app"),
      { key: "app", value: { stringValue: APP_SUPER_PROPERTY.app } },
    );
    assert.equal(METRICS_APP, "higher-ceiling");
    assert.equal(APP_SUPER_PROPERTY.app, METRICS_APP);
  });

  it("builds histogram points with ms unit, count 1, and latency buckets", () => {
    const metric = buildHistogramMetric(
      PAGE_LOAD_METRIC,
      42,
      { app: "higher-ceiling", pathname: "/" },
      FIXED_NS,
    );
    assert.equal(metric.name, PAGE_LOAD_METRIC);
    assert.equal(metric.unit, "ms");
    assert.ok("histogram" in metric);
    const point = metric.histogram.dataPoints[0]!;
    assert.equal(point.count, "1");
    assert.equal(point.sum, 42);
    assert.equal(point.min, 42);
    assert.equal(point.max, 42);
    assert.deepEqual(point.explicitBounds, [...LATENCY_MS_BOUNDS]);
    assert.deepEqual(point.bucketCounts, bucketCountsForValue(42));
    assert.deepEqual(point.attributes, [
      { key: "app", value: { stringValue: "higher-ceiling" } },
      { key: "pathname", value: { stringValue: "/" } },
    ]);
  });
});

describe("emitOtlpMetrics", () => {
  it("is a clean no-op with zero network calls when the PostHog key is unset", async () => {
    const calls: FetchCall[] = [];
    const sent = await emitOtlpMetrics(
      [buildCounterMetric(API_REQUESTS_METRIC, { app: "higher-ceiling", route: "/api/interest", status_class: "2xx" }, FIXED_NS)],
      { env: {}, fetchFn: recordingFetch(calls), nowNs: () => FIXED_NS },
    );
    assert.equal(sent, false);
    assert.equal(calls.length, 0);
  });

  it("is a clean no-op when the key is only whitespace", async () => {
    const calls: FetchCall[] = [];
    const sent = await emitOtlpMetrics(
      [buildCounterMetric(API_REQUESTS_METRIC, { app: "higher-ceiling", route: "/api/interest", status_class: "2xx" }, FIXED_NS)],
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "   " },
        fetchFn: recordingFetch(calls),
      },
    );
    assert.equal(sent, false);
    assert.equal(calls.length, 0);
  });

  it("POSTs OTLP/JSON to /i/v1/metrics with Bearer auth and app attribute", async () => {
    const calls: FetchCall[] = [];
    const sent = await emitOtlpMetrics(
      [
        buildHistogramMetric(
          PAGE_LOAD_METRIC,
          120,
          { app: "higher-ceiling", pathname: "/privacy" },
          FIXED_NS,
        ),
      ],
      {
        env: {
          VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key",
          VITE_PUBLIC_POSTHOG_HOST: "https://us.i.posthog.com",
        },
        fetchFn: recordingFetch(calls),
        keepalive: true,
        nowNs: () => FIXED_NS,
      },
    );

    assert.equal(sent, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]!.url, "https://us.i.posthog.com/i/v1/metrics");
    assert.equal(calls[0]!.init.method, "POST");
    assert.equal(calls[0]!.init.keepalive, true);

    const headers = calls[0]!.init.headers as Record<string, string>;
    assert.equal(headers["Content-Type"], "application/json");
    assert.equal(headers.Authorization, "Bearer phc_test_unit_key");

    const body = JSON.parse(String(calls[0]!.init.body)) as ReturnType<typeof buildOtlpPayload>;
    assert.equal(body.resourceMetrics[0]!.resource.attributes.find((a) => a.key === "app")?.value.stringValue, "higher-ceiling");
    assert.equal(body.resourceMetrics[0]!.scopeMetrics[0]!.metrics[0]!.name, PAGE_LOAD_METRIC);
  });

  it("fail-opens on fetch rejection without throwing", async () => {
    const calls: FetchCall[] = [];
    const sent = await emitOtlpMetrics(
      [buildCounterMetric(API_REQUESTS_METRIC, { app: "higher-ceiling", route: "/api/interest", status_class: "5xx" }, FIXED_NS)],
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls, "reject"),
      },
    );
    assert.equal(sent, false);
    assert.equal(calls.length, 1);
  });

  it("fail-opens on abort/timeout without throwing", async () => {
    const calls: FetchCall[] = [];
    const sent = await emitOtlpMetrics(
      [buildCounterMetric(API_REQUESTS_METRIC, { app: "higher-ceiling", route: "/api/interest", status_class: "2xx" }, FIXED_NS)],
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls, "hang"),
        timeoutMs: 20,
      },
    );
    assert.equal(sent, false);
    assert.equal(calls.length, 1);
    assert.ok(calls[0]!.init.signal);
    assert.ok(METRICS_TIMEOUT_MS <= 1000);
  });
});

describe("emitPageLoadMetric", () => {
  it("emits app.web.page_load_ms with a sanitized public pathname", async () => {
    const calls: FetchCall[] = [];
    const sent = await emitPageLoadMetric(
      {
        location: { pathname: "/privacy?role=x#h", hostname: PROD_HOST },
        performance: {
          getEntriesByType() {
            return [{ duration: 88 }];
          },
        },
      },
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls),
        nowNs: () => FIXED_NS,
      },
    );
    assert.equal(sent, true);
    const body = JSON.parse(String(calls[0]!.init.body)) as ReturnType<typeof buildOtlpPayload>;
    const metric = body.resourceMetrics[0]!.scopeMetrics[0]!.metrics[0]!;
    assert.equal(metric.name, PAGE_LOAD_METRIC);
    assert.ok("histogram" in metric);
    assert.deepEqual(metric.histogram.dataPoints[0]!.attributes, [
      { key: "app", value: { stringValue: "higher-ceiling" } },
      { key: "pathname", value: { stringValue: "/privacy" } },
    ]);
  });

  it("skips youth-form /join and does not call fetch", async () => {
    const calls: FetchCall[] = [];
    const sent = await emitPageLoadMetric(
      {
        location: { pathname: "/join", hostname: PROD_HOST },
        performance: {
          getEntriesByType() {
            return [{ duration: 50 }];
          },
        },
      },
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls),
      },
    );
    assert.equal(sent, false);
    assert.equal(calls.length, 0);
  });

  it("skips when navigation timing duration is unavailable or zero", async () => {
    const calls: FetchCall[] = [];
    const missing = await emitPageLoadMetric(
      {
        location: { pathname: "/", hostname: PROD_HOST },
        performance: {
          getEntriesByType() {
            return [{}];
          },
        },
      },
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls),
      },
    );
    assert.equal(missing, false);

    const zero = await emitPageLoadMetric(
      {
        location: { pathname: "/", hostname: PROD_HOST },
        performance: {
          getEntriesByType() {
            return [{ duration: 0 }];
          },
        },
      },
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls),
      },
    );
    assert.equal(zero, false);
    assert.equal(calls.length, 0);
  });

  it("skips preview/dev hosts even when the key is set", async () => {
    const calls: FetchCall[] = [];
    for (const hostname of ["localhost", "127.0.0.1", "x.vercel.app", "abc.higher-ceiling.pages.dev"]) {
      assert.equal(isAnalyticsCaptureHost(hostname), false);
      const sent = await emitPageLoadMetric(
        {
          location: { pathname: "/", hostname },
          performance: {
            getEntriesByType() {
              return [{ duration: 42 }];
            },
          },
        },
        {
          env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
          fetchFn: recordingFetch(calls),
        },
      );
      assert.equal(sent, false);
    }
    assert.equal(calls.length, 0);
  });
});

describe("schedulePageLoadMetric", () => {
  it("defers reading PerformanceNavigationTiming.duration with setTimeout(0) inside the load handler", async () => {
    const calls: FetchCall[] = [];
    const loadListeners = new Set<() => void>();
    let readyState = "loading";
    let duration = 0;
    const timers = new Map<number, () => void>();
    let nextTimer = 1;

    const win = {
      document: {
        get readyState() {
          return readyState;
        },
      },
      performance: {
        getEntriesByType() {
          return [{ duration }];
        },
      },
      location: { pathname: "/", hostname: PROD_HOST },
      addEventListener(eventType: "load", listener: () => void) {
        assert.equal(eventType, "load");
        loadListeners.add(listener);
      },
      removeEventListener(_eventType: "load", listener: () => void) {
        loadListeners.delete(listener);
      },
      setTimeout(handler: () => void, timeout?: number) {
        assert.equal(timeout, 0);
        const id = nextTimer++;
        timers.set(id, handler);
        return id;
      },
      clearTimeout(id: number) {
        timers.delete(id);
      },
    };

    const cleanup = schedulePageLoadMetric(
      {
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls),
        nowNs: () => FIXED_NS,
      },
      win as never,
    );

    assert.equal(loadListeners.size, 1);
    assert.equal(timers.size, 0);
    assert.equal(calls.length, 0);

    // loadEventEnd is populated only after the load handler runs.
    duration = 125;
    for (const listener of [...loadListeners]) listener();
    assert.equal(loadListeners.size, 0);
    assert.equal(timers.size, 1);
    assert.equal(calls.length, 0);

    for (const handler of [...timers.values()]) handler();
    timers.clear();
    await Promise.resolve();
    assert.equal(calls.length, 1);

    cleanup();
  });

  it("clears the deferred timer on cleanup (unmount)", () => {
    const timers = new Map<number, () => void>();
    let nextTimer = 1;
    const win = {
      document: { readyState: "complete" },
      performance: {
        getEntriesByType() {
          return [{ duration: 50 }];
        },
      },
      location: { pathname: "/", hostname: PROD_HOST },
      addEventListener() {},
      removeEventListener() {},
      setTimeout(handler: () => void, timeout?: number) {
        assert.equal(timeout, 0);
        const id = nextTimer++;
        timers.set(id, handler);
        return id;
      },
      clearTimeout(id: number) {
        timers.delete(id);
      },
    };

    const cleanup = schedulePageLoadMetric(
      { env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" } },
      win as never,
    );
    assert.equal(timers.size, 1);
    cleanup();
    assert.equal(timers.size, 0);
  });
});

describe("withApiMetrics", () => {
  it("emits request counter + duration histogram with route and status_class", async () => {
    const calls: FetchCall[] = [];
    const response = await withApiMetrics(
      {
        route: "/api/interest",
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch(calls),
        nowNs: () => FIXED_NS,
        startedAtMs: Date.now() - 15,
      },
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );

    assert.equal(response.status, 200);
    // Fire-and-forget; allow the microtask to flush.
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(calls.length, 1);
    const body = JSON.parse(String(calls[0]!.init.body)) as ReturnType<typeof buildOtlpPayload>;
    const metrics = body.resourceMetrics[0]!.scopeMetrics[0]!.metrics;
    assert.equal(metrics[0]!.name, API_REQUESTS_METRIC);
    assert.equal(metrics[1]!.name, API_DURATION_METRIC);
    assert.ok("sum" in metrics[0]!);
    assert.ok("histogram" in metrics[1]!);
    assert.deepEqual(metrics[0]!.sum.dataPoints[0]!.attributes, [
      { key: "app", value: { stringValue: "higher-ceiling" } },
      { key: "route", value: { stringValue: "/api/interest" } },
      { key: "status_class", value: { stringValue: "2xx" } },
    ]);
  });

  it("still returns the handler response when metrics fetch fails", async () => {
    const response = await withApiMetrics(
      {
        route: "/api/interest",
        env: { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
        fetchFn: recordingFetch([], "reject"),
        nowNs: () => FIXED_NS,
      },
      async () => new Response("nope", { status: 400 }),
    );
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(response.status, 400);
    assert.equal(await response.text(), "nope");
  });

  it("is a no-op for metrics when the key is unset but still returns the response", async () => {
    const calls: FetchCall[] = [];
    const response = await withApiMetrics(
      {
        route: "/api/interest",
        env: {},
        fetchFn: recordingFetch(calls),
      },
      async () => new Response(null, { status: 204 }),
    );
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(response.status, 204);
    assert.equal(calls.length, 0);
  });
});
