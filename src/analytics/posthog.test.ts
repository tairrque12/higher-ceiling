import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  APP_SUPER_PROPERTY,
  DEFAULT_POSTHOG_HOST,
  DONATION_CTA_CLICKED,
  EXCEPTION_PII_PROPERTY_KEYS,
  FORM_FIELD_PROPERTY_KEYS,
  GUIDE_CTA_CLICKED,
  GUIDE_FORM_STARTED,
  GUIDE_MATCH_SUBMITTED,
  GUIDE_POSTER_DOWNLOADED,
  GUIDE_SHARE_CLICKED,
  GUIDE_SIGNUP_ERROR,
  GUIDE_SIGNUP_SUBMITTED,
  INTEREST_FORM_SUBMITTED,
  PROGRAM_CTA_CLICKED,
  VOLUNTEER_SIGNUP_SUBMITTED,
  assetsHostFromApiHost,
  attachSpaPageviews,
  beforeSend,
  buildPostHogInitConfig,
  captureProductEvent,
  conversionEventForInvolvement,
  ensureAppProperty,
  initPostHog,
  installPostHogSnippet,
  isAnalyticsCaptureHost,
  isExcludedExceptionPath,
  resolvePostHogEnv,
  sanitizeExceptionProperties,
  sanitizeUrlProperties,
  scrubUrlSecretsDeep,
  scrubExceptionList,
  scrubExceptionMessageText,
  stripFormProperties,
  stripUrlQueryAndHash,
  type PostHogStub,
} from "./posthog.ts";

// Rule 34: do not edit package.json — load metrics tests via the existing check entry.
import "./metrics.test.ts";

const root = path.resolve(import.meta.dirname, "../..");
const PROD_HOST = "higherceiling.org";

function mockWindow(hostname = PROD_HOST) {
  const scripts: Array<{ src: string; async: boolean; type: string; crossOrigin: string }> = [];
  const listeners = new Map<string, Set<() => void>>();
  const historyState = { path: "/", search: "", hostname };
  const doc = {
    createElement(tag: string) {
      assert.equal(tag, "script");
      return {
        type: "",
        crossOrigin: "",
        async: false,
        src: "",
      };
    },
    getElementsByTagName(tag: string) {
      assert.equal(tag, "script");
      return [
        {
          parentNode: {
            insertBefore(node: unknown) {
              scripts.push(node as (typeof scripts)[number]);
            },
          },
        },
      ];
    },
  };
  const history = {
    pushState(_data: unknown, _title: string, url?: string | URL | null) {
      if (typeof url === "string") {
        const [pathname, search = ""] = url.split("?");
        historyState.path = pathname;
        historyState.search = search ? `?${search}` : "";
      }
    },
    replaceState(_data: unknown, _title: string, url?: string | URL | null) {
      if (typeof url === "string") {
        const [pathname, search = ""] = url.split("?");
        historyState.path = pathname;
        historyState.search = search ? `?${search}` : "";
      }
    },
  };
  const win = {
    posthog: undefined as PostHogStub | undefined,
    document: doc,
    location: {
      get pathname() {
        return historyState.path;
      },
      get search() {
        return historyState.search;
      },
      get hostname() {
        return historyState.hostname;
      },
    },
    history,
    addEventListener(type: string, fn: () => void) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: () => void) {
      listeners.get(type)?.delete(fn);
    },
  };
  return { win, scripts, historyState };
}

describe("isAnalyticsCaptureHost", () => {
  it("allows production hosts and skips preview/dev hosts", () => {
    assert.equal(isAnalyticsCaptureHost("higherceiling.org"), true);
    assert.equal(isAnalyticsCaptureHost("www.higherceiling.org"), true);
    assert.equal(isAnalyticsCaptureHost("higher-ceiling.pages.dev"), true);

    assert.equal(isAnalyticsCaptureHost("localhost"), false);
    assert.equal(isAnalyticsCaptureHost("127.0.0.1"), false);
    assert.equal(isAnalyticsCaptureHost("higher-ceiling.vercel.app"), false);
    assert.equal(isAnalyticsCaptureHost("preview.vercel.app"), false);
    assert.equal(isAnalyticsCaptureHost("abc123.higher-ceiling.pages.dev"), false);
    assert.equal(isAnalyticsCaptureHost("5c27a325.higher-ceiling.pages.dev"), false);
  });
});

describe("resolvePostHogEnv", () => {
  it("disables analytics when the public key is unset or blank", () => {
    assert.deepEqual(resolvePostHogEnv({}), {
      key: "",
      host: DEFAULT_POSTHOG_HOST,
      enabled: false,
      reason: "missing-key",
    });
    assert.equal(resolvePostHogEnv({ VITE_PUBLIC_POSTHOG_KEY: "   " }).enabled, false);
  });

  it("reads the stub key and host, defaulting the US cloud host", () => {
    const resolved = resolvePostHogEnv({
      VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key",
      VITE_PUBLIC_POSTHOG_HOST: "",
    });
    assert.equal(resolved.enabled, true);
    assert.equal(resolved.key, "phc_test_unit_key");
    assert.equal(resolved.host, DEFAULT_POSTHOG_HOST);
  });

  it("disables capture on non-production hosts even when the key is set", () => {
    const resolved = resolvePostHogEnv(
      { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
      "localhost",
    );
    assert.equal(resolved.enabled, false);
    assert.equal(resolved.reason, "non-production-host");
  });
});

describe("buildPostHogInitConfig", () => {
  it("configures youth PII masking, heatmaps, pageview/pageleave, exception capture, and autocapture ignorelists", () => {
    const config = buildPostHogInitConfig("https://us.i.posthog.com");
    assert.equal(config.api_host, "https://us.i.posthog.com");
    assert.equal(config.capture_pageview, true);
    assert.equal(config.capture_pageleave, true);
    assert.equal(config.enable_heatmaps, true);
    assert.equal(config.capture_exceptions, true);
    assert.equal(config.mask_all_text, true);
    assert.equal(config.mask_all_element_attributes, true);
    assert.equal(config.before_send, beforeSend);
    assert.deepEqual(config.autocapture.element_attribute_ignorelist, [
      "value",
      "placeholder",
      "aria-label",
    ]);
    assert.deepEqual(config.session_recording, { maskAllInputs: true, compress_events: false });
    assert.equal("maskAllText" in config.session_recording, false);
    assert.equal("maskTextSelector" in config.session_recording, false);
  });
});

describe("initPostHog", () => {
  it("is a clean no-op with zero scripts when the key is unset", () => {
    const { win, scripts } = mockWindow();
    const result = initPostHog({}, win as never);
    assert.deepEqual(result, { enabled: false, reason: "missing-key" });
    assert.equal(scripts.length, 0);
    assert.equal(win.posthog, undefined);
  });

  it("is a clean no-op on preview/dev hosts even when the key is set", () => {
    for (const hostname of ["localhost", "127.0.0.1", "foo.vercel.app", "abc.higher-ceiling.pages.dev"]) {
      const { win, scripts } = mockWindow(hostname);
      const result = initPostHog({ VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" }, win as never);
      assert.deepEqual(result, { enabled: false, reason: "non-production-host" });
      assert.equal(scripts.length, 0);
      assert.equal(win.posthog, undefined);
    }
  });

  it("passes capture_exceptions: true when the env key is configured, and stays a clean no-op when unset", () => {
    const unset = mockWindow();
    const unsetResult = initPostHog({ VITE_PUBLIC_POSTHOG_KEY: "" }, unset.win as never);
    assert.deepEqual(unsetResult, { enabled: false, reason: "missing-key" });
    assert.equal(unset.scripts.length, 0);

    const set = mockWindow();
    const result = initPostHog(
      {
        VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key",
        VITE_PUBLIC_POSTHOG_HOST: "https://us.i.posthog.com",
      },
      set.win as never,
    );
    assert.equal(result.enabled, true);
    if (!result.enabled) return;
    assert.equal(result.config.capture_exceptions, true);
    assert.equal(result.config.before_send, beforeSend);
  });

  it("loads the snippet, inits with privacy options, and registers app: higher-ceiling", () => {
    const { win, scripts } = mockWindow();
    const result = initPostHog(
      {
        VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key",
        VITE_PUBLIC_POSTHOG_HOST: "https://us.i.posthog.com",
      },
      win as never,
    );

    assert.equal(result.enabled, true);
    if (!result.enabled) return;

    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].src, "https://us-assets.i.posthog.com/static/array.js");
    assert.equal(scripts[0].async, true);

    const stub = win.posthog!;
    assert.ok(Array.isArray(stub._i));
    assert.deepEqual(stub._i![0], ["phc_test_unit_key", result.config, "posthog"]);
    assert.deepEqual(result.config, buildPostHogInitConfig("https://us.i.posthog.com"));
    assert.equal(result.config.session_recording.maskAllInputs, true);
    assert.equal("maskTextSelector" in result.config.session_recording, false);
    assert.equal(result.config.capture_pageview, true);
    assert.equal(result.config.capture_pageleave, true);
    assert.equal(result.config.enable_heatmaps, true);
    assert.equal(result.config.capture_exceptions, true);
    assert.equal(result.config.mask_all_text, true);
    assert.equal(result.config.mask_all_element_attributes, true);

    const queuedRegister = stub.find(
      (entry) => Array.isArray(entry) && entry[0] === "register",
    ) as unknown[] | undefined;
    assert.ok(queuedRegister, "register was queued on the stub");
    assert.deepEqual(queuedRegister[1], { app: "higher-ceiling" });
    assert.deepEqual(APP_SUPER_PROPERTY, { app: "higher-ceiling" });
  });

  it("keeps posthog.register({ app: \"higher-ceiling\" }) intact on init", () => {
    const { win } = mockWindow();
    initPostHog(
      {
        VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key",
        VITE_PUBLIC_POSTHOG_HOST: "https://us.i.posthog.com",
      },
      win as never,
    );
    const queuedRegister = win.posthog!.find(
      (entry) => Array.isArray(entry) && entry[0] === "register",
    ) as unknown[] | undefined;
    assert.deepEqual(queuedRegister, ["register", { app: "higher-ceiling" }]);
    assert.deepEqual(APP_SUPER_PROPERTY, { app: "higher-ceiling" });
  });

  it("queues init with the privacy config on first call", () => {
    const { win } = mockWindow();
    const posthog = installPostHogSnippet(win as never, "https://us.i.posthog.com");
    const config = buildPostHogInitConfig("https://us.i.posthog.com");
    posthog.init("phc_test_unit_key", config);
    posthog.register({ ...APP_SUPER_PROPERTY });
    assert.deepEqual(posthog._i![0], ["phc_test_unit_key", config, "posthog"]);
    assert.deepEqual(
      posthog.find((entry) => Array.isArray(entry) && entry[0] === "register"),
      ["register", { app: "higher-ceiling" }],
    );
  });

  it("captures on production hosts when the key is set", () => {
    for (const hostname of ["higherceiling.org", "www.higherceiling.org", "higher-ceiling.pages.dev"]) {
      const { win, scripts } = mockWindow(hostname);
      const result = initPostHog({ VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" }, win as never);
      assert.equal(result.enabled, true);
      assert.equal(scripts.length, 1);
    }
  });
});

describe("beforeSend youth PII protection for $exception", () => {
  it("classifies /admin, /admin/*, and /api/* as excluded exception routes", () => {
    assert.equal(isExcludedExceptionPath("/admin"), true);
    assert.equal(isExcludedExceptionPath("/admin/users"), true);
    assert.equal(isExcludedExceptionPath("/admin/users/1"), true);
    assert.equal(isExcludedExceptionPath("/api"), true);
    assert.equal(isExcludedExceptionPath("/api/interest"), true);
    assert.equal(isExcludedExceptionPath("/"), false);
    assert.equal(isExcludedExceptionPath("/join"), false);
    assert.equal(isExcludedExceptionPath("/privacy"), false);
  });

  it("strips URL query strings and hashes", () => {
    assert.equal(
      stripUrlQueryAndHash("https://higherceiling.org/join?email=youth@example.com#section"),
      "https://higherceiling.org/join",
    );
    assert.equal(stripUrlQueryAndHash("/join?phone=555#top"), "/join");
  });

  it("strips youth PII keys and URL query/hash from exception properties", () => {
    const cleaned = sanitizeExceptionProperties({
      $pathname: "/join",
      $current_url: "https://higherceiling.org/join?email=youth@example.com#form",
      $referrer: "https://example.com/ref?token=abc#x",
      email: "youth@example.com",
      phone: "555-0100",
      name: "Ada",
      dob: "2008-01-01",
      address: "1 Main St",
      message: "help me apply",
      notes: "mentor asked",
      safe: "keep-me",
    });
    assert.deepEqual(cleaned, {
      $pathname: "/join",
      $current_url: "https://higherceiling.org/join",
      $referrer: "https://example.com/ref",
      safe: "keep-me",
    });
    for (const key of EXCEPTION_PII_PROPERTY_KEYS) {
      assert.equal((cleaned as Record<string, unknown> | undefined)?.[key], undefined);
    }
  });

  it("drops $exception events on excluded routes via before_send", () => {
    assert.equal(
      beforeSend({
        event: "$exception",
        properties: { $pathname: "/admin" },
      }),
      null,
    );
    assert.equal(
      beforeSend({
        event: "$exception",
        properties: { $pathname: "/admin/settings" },
      }),
      null,
    );
    assert.equal(
      beforeSend({
        event: "$exception",
        properties: {
          $current_url: "https://higherceiling.org/api/interest?email=youth@example.com",
        },
      }),
      null,
    );
  });

  it("lets $exception events through before_send with PII and URL query/hash scrubbed and app stamped", () => {
    const result = beforeSend({
      event: "$exception",
      properties: {
        $pathname: "/join",
        $current_url: "https://higherceiling.org/join?email=youth@example.com#form",
        email: "youth@example.com",
        phone: "555",
        name: "Ada",
        safe: true,
      },
    });
    assert.ok(result);
    assert.equal(result.event, "$exception");
    assert.deepEqual(result.properties, {
      $pathname: "/join",
      $current_url: "https://higherceiling.org/join",
      safe: true,
      app: "higher-ceiling",
    });
  });

  it("deep-scrubs $exception_list value, $exception_message, and stack-frame URLs", () => {
    const dirtyValue =
      "Request failed for youth@example.com (555-123-4567) at https://higherceiling.org/join?email=youth@example.com#step1";
    const scrubbedValue =
      "Request failed for [redacted-email] ([redacted-phone]) at https://higherceiling.org/join";

    assert.equal(scrubExceptionMessageText(dirtyValue), scrubbedValue);

    const scrubbedList = scrubExceptionList([
      {
        type: "Error",
        value: dirtyValue,
        stacktrace: {
          frames: [
            {
              filename: "https://higherceiling.org/app.js?token=abc#1",
              abs_path: "https://higherceiling.org/join?dob=2012-01-01",
              url: "https://higherceiling.org/bundle.js?v=9#L10",
              function: "submitJoin",
            },
          ],
        },
      },
    ]);
    assert.deepEqual(scrubbedList, [
      {
        type: "Error",
        value: scrubbedValue,
        stacktrace: {
          frames: [
            {
              filename: "https://higherceiling.org/app.js",
              abs_path: "https://higherceiling.org/join",
              url: "https://higherceiling.org/bundle.js",
              function: "submitJoin",
            },
          ],
        },
      },
    ]);

    const result = beforeSend({
      event: "$exception",
      properties: {
        $pathname: "/join",
        $exception_message: dirtyValue,
        $exception_list: [
          {
            type: "Error",
            value: dirtyValue,
            stacktrace: {
              frames: [
                {
                  filename: "https://higherceiling.org/app.js?token=abc#1",
                  abs_path: "https://higherceiling.org/join?dob=2012-01-01",
                },
              ],
            },
          },
        ],
      },
    });
    assert.ok(result);
    assert.equal(result.properties?.$exception_message, scrubbedValue);
    assert.deepEqual(result.properties?.$exception_list, [
      {
        type: "Error",
        value: scrubbedValue,
        stacktrace: {
          frames: [
            {
              filename: "https://higherceiling.org/app.js",
              abs_path: "https://higherceiling.org/join",
            },
          ],
        },
      },
    ]);
    const serialized = JSON.stringify(result.properties);
    assert.doesNotMatch(serialized, /youth@example\.com/);
    assert.doesNotMatch(serialized, /555-123-4567/);
    assert.doesNotMatch(serialized, /\?email=/);
    assert.doesNotMatch(serialized, /\?token=/);
    assert.doesNotMatch(serialized, /\?dob=/);
    assert.doesNotMatch(serialized, /#step1/);
    assert.doesNotMatch(serialized, /#1/);
  });

  it("stamps app on every non-exception event via before_send (register fallback)", () => {
    const pageview = beforeSend({
      event: "$pageview",
      properties: {
        $pathname: "/",
        $current_url: "https://higherceiling.org/join?role=mentor#sign",
        $referrer: "https://example.com/?fbclid=abc#frag",
      },
    });
    assert.deepEqual(pageview?.properties, {
      $pathname: "/",
      $current_url: "https://higherceiling.org/join",
      $referrer: "https://example.com/",
      app: "higher-ceiling",
    });

    const optIn = beforeSend({ event: "$opt_in" });
    assert.deepEqual(optIn?.properties, { app: "higher-ceiling" });

    assert.equal(beforeSend(null), null);
    assert.deepEqual(ensureAppProperty(undefined), { app: "higher-ceiling" });
    assert.deepEqual(ensureAppProperty({ app: "wrong" }), { app: "higher-ceiling" });
  });

  it("ensures zero events leave before_send without app: higher-ceiling", () => {
    for (const event of ["$pageview", "$pageleave", "$opt_in", "interest_form_submitted", "$exception"]) {
      const result = beforeSend({
        event,
        properties: event === "$exception" ? { $pathname: "/privacy" } : {},
      });
      assert.ok(result);
      assert.equal(result.properties?.app, "higher-ceiling");
    }
  });

  it("wires before_send into the init config used when the env key is set", () => {
    const { win } = mockWindow();
    const result = initPostHog(
      { VITE_PUBLIC_POSTHOG_KEY: "phc_test_unit_key" },
      win as never,
    );
    assert.equal(result.enabled, true);
    if (!result.enabled) return;
    assert.equal(result.config.before_send, beforeSend);
    assert.equal(
      result.config.before_send({
        event: "$exception",
        properties: { $pathname: "/api/interest" },
      }),
      null,
    );
  });
});

describe("stripFormProperties", () => {
  it("removes every known form field key so custom events never send form values", () => {
    const props: Record<string, unknown> = {
      path: "/join",
      email: "youth@example.com",
      first: "Ada",
      phone: "555",
      $input_value: "secret",
      value: "typed",
    };
    assert.deepEqual(stripFormProperties(props), { path: "/join" });
    for (const key of FORM_FIELD_PROPERTY_KEYS) {
      assert.equal(stripFormProperties({ [key]: "x", ok: 1 })?.ok, 1);
      assert.equal(stripFormProperties({ [key]: "x", ok: 1 })?.[key], undefined);
    }
  });
});

describe("attachSpaPageviews", () => {
  it("captures pageviews on history changes without repeating the same path", () => {
    const { win, historyState } = mockWindow();
    const captures: string[] = [];
    const posthog = Object.assign([], {
      capture(event: string) {
        captures.push(event);
      },
    }) as unknown as PostHogStub;
    const detach = attachSpaPageviews(win as never, posthog);
    win.history.pushState({}, "", "/join");
    assert.deepEqual(captures, ["$pageview"]);
    historyState.path = "/join";
    win.history.pushState({}, "", "/join");
    assert.equal(captures.length, 1);
    win.history.pushState({}, "", "/privacy");
    assert.deepEqual(captures, ["$pageview", "$pageview"]);
    detach();
  });
});

describe("assetsHostFromApiHost", () => {
  it("maps the US ingestion host to us-assets", () => {
    assert.equal(assetsHostFromApiHost("https://us.i.posthog.com"), "https://us-assets.i.posthog.com");
  });
});

describe("join form PostHog protections", () => {
  it("marks the /join form with ph-no-capture so form values never leave via autocapture", () => {
    const source = fs.readFileSync(path.join(root, "src/join/JoinPage.tsx"), "utf8");
    assert.match(source, /<form[^>]*className="[^"]*ph-no-capture[^"]*"/);
    assert.doesNotMatch(source, /data-ph-capture-value/);
  });

  it("marks the confirmation block with ph-no-capture so submitted emails never enter Session Replay", () => {
    const source = fs.readFileSync(path.join(root, "src/join/Confirmation.tsx"), "utf8");
    assert.match(source, /className="[^"]*ph-no-capture[^"]*"/);
    assert.match(source, /className="cf-addr"/);
    assert.match(source, /\{email\}/);
  });

  it("masks form inputs in Session Replay without blanket text masking (no maskAllText)", () => {
    const config = buildPostHogInitConfig("https://us.i.posthog.com");
    assert.equal(config.session_recording.maskAllInputs, true);
    assert.equal(config.session_recording.compress_events, false);
    assert.equal("maskTextSelector" in config.session_recording, false);
    assert.equal(
      "maskAllText" in config.session_recording,
      false,
      "maskAllText is Flutter/mobile-only and must not be set on web",
    );
  });
});

describe("sanitizeUrlProperties", () => {
  it("strips query and hash from URL-like keys on ordinary events", () => {
    assert.deepEqual(
      sanitizeUrlProperties({
        $current_url: "https://higherceiling.org/?role=guide#sign",
        $session_entry_referrer: "https://social.example/l?fbclid=abc#frag",
        custom_page_url: "https://example.com/x?y=1",
        safe: 1,
      }),
      {
        $current_url: "https://higherceiling.org/",
        $session_entry_referrer: "https://social.example/l",
        custom_page_url: "https://example.com/x",
        safe: 1,
      },
    );
  });

  it("strips query and hash from href inside session replay snapshot payloads", () => {
    const snapshot = {
      data: {
        href: "https://higherceiling.org/join?role=mentor#sign",
        nested: { href: "https://higherceiling.org/privacy/?q=1#top" },
      },
    };
    const cleaned = sanitizeUrlProperties({ $snapshot_data: [snapshot] });
    assert.deepEqual(cleaned?.$snapshot_data, [
      {
        data: {
          href: "https://higherceiling.org/join",
          nested: { href: "https://higherceiling.org/privacy/" },
        },
      },
    ]);
    assert.deepEqual(
      beforeSend({
        event: "$snapshot",
        properties: { $snapshot_data: [snapshot] },
      })?.properties?.$snapshot_data,
      cleaned?.$snapshot_data,
    );
  });
});

describe("scrubUrlSecretsDeep", () => {
  it("only rewrites values under URL-like keys", () => {
    assert.equal(
      scrubUrlSecretsDeep("https://x.com/?a=1", "href"),
      "https://x.com/",
    );
    assert.equal(scrubUrlSecretsDeep("https://x.com/?a=1"), "https://x.com/?a=1");
  });
});

describe("guide funnel events (zero PII)", () => {
  it("uses fixed guide_* event names with allowed property keys only", () => {
    assert.equal(GUIDE_CTA_CLICKED, "guide_cta_clicked");
    assert.equal(GUIDE_FORM_STARTED, "guide_form_started");
    assert.equal(GUIDE_SIGNUP_SUBMITTED, "guide_signup_submitted");
    assert.equal(GUIDE_SIGNUP_ERROR, "guide_signup_error");
    assert.equal(GUIDE_POSTER_DOWNLOADED, "guide_poster_downloaded");
    assert.equal(GUIDE_SHARE_CLICKED, "guide_share_clicked");
    assert.equal(GUIDE_MATCH_SUBMITTED, "guide_match_submitted");

    const captures: Array<{ event: string; properties?: Record<string, unknown> }> = [];
    const win = {
      posthog: {
        capture(event: string, properties?: Record<string, unknown>) {
          captures.push({ event, properties });
        },
      } as unknown as PostHogStub,
    };

    captureProductEvent(GUIDE_CTA_CLICKED, { placement: "hero" }, win);
    captureProductEvent(GUIDE_FORM_STARTED, { entry: "join_link" }, win);
    captureProductEvent(GUIDE_SIGNUP_SUBMITTED, { entry: "scroll", signature: "typed" }, win);
    captureProductEvent(GUIDE_SIGNUP_ERROR, { reason: "validation", field: "email" }, win);
    captureProductEvent(GUIDE_POSTER_DOWNLOADED, undefined, win);
    captureProductEvent(GUIDE_SHARE_CLICKED, { source: "poster" }, win);
    captureProductEvent(GUIDE_MATCH_SUBMITTED, undefined, win);
    captureProductEvent(GUIDE_CTA_CLICKED, { placement: "hero", email: "secret@x.com" }, win);

    assert.deepEqual(captures, [
      { event: "guide_cta_clicked", properties: { placement: "hero" } },
      { event: "guide_form_started", properties: { entry: "join_link" } },
      { event: "guide_signup_submitted", properties: { entry: "scroll", signature: "typed" } },
      { event: "guide_signup_error", properties: { reason: "validation", field: "email" } },
      { event: "guide_poster_downloaded", properties: undefined },
      { event: "guide_share_clicked", properties: { source: "poster" } },
      { event: "guide_match_submitted", properties: undefined },
      { event: "guide_cta_clicked", properties: { placement: "hero" } },
    ]);
  });
});

describe("core conversion events (zero PII)", () => {
  it("maps involvement roles to interest vs volunteer conversion events", () => {
    assert.equal(conversionEventForInvolvement("student"), INTEREST_FORM_SUBMITTED);
    assert.equal(conversionEventForInvolvement("family"), INTEREST_FORM_SUBMITTED);
    assert.equal(conversionEventForInvolvement("mentor"), VOLUNTEER_SIGNUP_SUBMITTED);
    assert.equal(conversionEventForInvolvement("host"), VOLUNTEER_SIGNUP_SUBMITTED);
    assert.equal(conversionEventForInvolvement("supporter"), VOLUNTEER_SIGNUP_SUBMITTED);
  });

  it("captureProductEvent strips form-field keys and never sends youth PII", () => {
    const captures: Array<{ event: string; properties?: Record<string, unknown> }> = [];
    const win = {
      posthog: {
        capture(event: string, properties?: Record<string, unknown>) {
          captures.push({ event, properties });
        },
      } as unknown as PostHogStub,
    };

    captureProductEvent(
      INTEREST_FORM_SUBMITTED,
      {
        involvement: "student",
        email: "youth@example.com",
        first: "Ada",
        phone: "555-0100",
        value: "typed",
      },
      win,
    );
    captureProductEvent(PROGRAM_CTA_CLICKED, { cta: "hero_invitation", email: "x@y.com" }, win);
    captureProductEvent(DONATION_CTA_CLICKED, { cta: "support_fellowship" }, win);
    captureProductEvent(VOLUNTEER_SIGNUP_SUBMITTED, { involvement: "mentor", last: "Baker" }, win);

    assert.deepEqual(captures, [
      { event: INTEREST_FORM_SUBMITTED, properties: { involvement: "student" } },
      { event: PROGRAM_CTA_CLICKED, properties: { cta: "hero_invitation" } },
      { event: DONATION_CTA_CLICKED, properties: { cta: "support_fellowship" } },
      { event: VOLUNTEER_SIGNUP_SUBMITTED, properties: { involvement: "mentor" } },
    ]);
    for (const entry of captures) {
      const serialized = JSON.stringify(entry);
      assert.doesNotMatch(serialized, /youth@example|Ada|555|Baker|x@y\.com/);
      assert.doesNotMatch(serialized, /501\(c\)\(3\)|tax-deductible/i);
    }
  });

  it("wires conversion captures into the live join form and CTA surfaces without PII", () => {
    const join = fs.readFileSync(path.join(root, "src/join/JoinPage.tsx"), "utf8");
    assert.match(join, /captureProductEvent\(conversionEventForInvolvement\(role\)/);
    assert.match(join, /involvement: role/);
    assert.doesNotMatch(join, /captureProductEvent\([^)]*email/);
    assert.doesNotMatch(join, /captureProductEvent\([^)]*details/);

    const launchLanding = fs.readFileSync(path.join(root, "src/launch/LandingPage.tsx"), "utf8");
    assert.match(launchLanding, /GUIDE_CTA_CLICKED/);
    assert.match(launchLanding, /GUIDE_SIGNUP_SUBMITTED/);
    assert.match(launchLanding, /GUIDE_FORM_STARTED/);
    assert.match(launchLanding, /GUIDE_SIGNUP_ERROR/);
    assert.match(launchLanding, /GUIDE_SHARE_CLICKED/);
    assert.doesNotMatch(launchLanding, /PROGRAM_CTA_CLICKED/);
    assert.doesNotMatch(launchLanding, /VOLUNTEER_SIGNUP_SUBMITTED/);
    assert.doesNotMatch(launchLanding, /conversionEventForInvolvement/);

    const landing = fs.readFileSync(path.join(root, "src/components/LandingPage.tsx"), "utf8");
    assert.match(landing, /PROGRAM_CTA_CLICKED/);
    assert.match(landing, /captureProductEvent\(PROGRAM_CTA_CLICKED, \{ cta \}/);
    assert.match(landing, /trackProgramCta\("hero_invitation"\)/);
    assert.match(landing, /trackProgramCta\(id === "header-join" \? "header_join" : "nav_join"\)/);
    assert.match(landing, /trackProgramCta\("fellowship_invitation"\)/);

    const journey = fs.readFileSync(path.join(root, "src/components/FellowshipJourney.tsx"), "utf8");
    assert.match(journey, /DONATION_CTA_CLICKED/);
    assert.match(journey, /cta: "support_fellowship"/);

    const app = fs.readFileSync(path.join(root, "src/App.tsx"), "utf8");
    assert.match(app, /schedulePageLoadMetric/);
    assert.match(app, /useEffect\(\(\) => schedulePageLoadMetric/);
  });
});
