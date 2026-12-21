import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  APP_SUPER_PROPERTY,
  DEFAULT_POSTHOG_HOST,
  FORM_FIELD_PROPERTY_KEYS,
  assetsHostFromApiHost,
  attachSpaPageviews,
  buildPostHogInitConfig,
  initPostHog,
  installPostHogSnippet,
  resolvePostHogEnv,
  stripFormProperties,
  type PostHogStub,
} from "./posthog.ts";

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
  it("configures youth PII masking, heatmaps, pageview/pageleave, and autocapture ignorelists", () => {
    const config = buildPostHogInitConfig("https://us.i.posthog.com");
    assert.equal(config.api_host, "https://us.i.posthog.com");
    assert.equal(config.capture_pageview, true);
    assert.equal(config.capture_pageleave, true);
    assert.equal(config.enable_heatmaps, true);
    assert.equal(config.mask_all_text, true);
    assert.equal(config.mask_all_element_attributes, true);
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

    const queuedRegister = stub.find(
      (entry) => Array.isArray(entry) && entry[0] === "register",
    ) as unknown[] | undefined;
    assert.ok(queuedRegister, "register was queued on the stub");
    assert.deepEqual(queuedRegister[1], { app: "higher-ceiling" });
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
