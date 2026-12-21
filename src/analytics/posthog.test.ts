import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  APP_SUPER_PROPERTY,
  DEFAULT_POSTHOG_HOST,
  EXCEPTION_PII_PROPERTY_KEYS,
  FORM_FIELD_PROPERTY_KEYS,
  assetsHostFromApiHost,
  attachSpaPageviews,
  beforeSend,
  buildPostHogInitConfig,
  initPostHog,
  installPostHogSnippet,
  isExcludedExceptionPath,
  resolvePostHogEnv,
  sanitizeExceptionProperties,
  scrubExceptionList,
  scrubExceptionMessageText,
  stripFormProperties,
  stripUrlQueryAndHash,
  type PostHogStub,
} from "./posthog.ts";

// Rule 34: do not edit package.json — load metrics tests via the existing check entry.
import "./metrics.test.ts";

const root = path.resolve(import.meta.dirname, "../..");

function mockWindow() {
  const scripts: Array<{ src: string; async: boolean; type: string; crossOrigin: string }> = [];
  const listeners = new Map<string, Set<() => void>>();
  const historyState = { path: "/", search: "" };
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

describe("resolvePostHogEnv", () => {
  it("disables analytics when the public key is unset or blank", () => {
    assert.deepEqual(resolvePostHogEnv({}), {
      key: "",
      host: DEFAULT_POSTHOG_HOST,
      enabled: false,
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
    assert.deepEqual(config.session_recording, {
      maskAllInputs: true,
      maskTextSelector: "*",
    });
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
    assert.equal(result.config.session_recording.maskTextSelector, "*");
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

  it("lets $exception events through before_send with PII and URL query/hash scrubbed", () => {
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

  it("passes non-exception events through before_send unchanged", () => {
    const pageview = {
      event: "$pageview",
      properties: { $pathname: "/admin", email: "keep-for-non-exception-test" },
    };
    assert.equal(beforeSend(pageview), pageview);
    assert.equal(beforeSend(null), null);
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
});
