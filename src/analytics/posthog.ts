/**
 * Lightweight PostHog browser snippet loader.
 * Loads array.js from the configured assets host — no posthog-js npm dependency.
 */

import { isAnalyticsCaptureHost, PRODUCTION_ANALYTICS_HOSTS } from "./hosts.ts";

export { isAnalyticsCaptureHost, PRODUCTION_ANALYTICS_HOSTS };

export const APP_SUPER_PROPERTY = { app: "higher-ceiling" } as const;

export const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

/** Zero-PII product conversion event names (never include form values). */
export const INTEREST_FORM_SUBMITTED = "interest_form_submitted" as const;
export const VOLUNTEER_SIGNUP_SUBMITTED = "volunteer_signup_submitted" as const;
export const PROGRAM_CTA_CLICKED = "program_cta_clicked" as const;
export const DONATION_CTA_CLICKED = "donation_cta_clicked" as const;

/** Guide funnel events on the public launch landing (fixed-value properties only). */
export const GUIDE_CTA_CLICKED = "guide_cta_clicked" as const;
export const GUIDE_FORM_STARTED = "guide_form_started" as const;
export const GUIDE_SIGNUP_SUBMITTED = "guide_signup_submitted" as const;
export const GUIDE_SIGNUP_ERROR = "guide_signup_error" as const;
export const GUIDE_POSTER_DOWNLOADED = "guide_poster_downloaded" as const;
export const GUIDE_SHARE_CLICKED = "guide_share_clicked" as const;
export const GUIDE_MATCH_SUBMITTED = "guide_match_submitted" as const;

export type GuideCtaPlacement = "hero" | "header";
export type GuideFormEntry = "hero" | "header" | "join_link" | "scroll";
export type GuideSignatureKind = "typed" | "drawn";
export type GuideSignupErrorReason = "validation" | "server" | "network";
export type GuideSignupErrorField = "name" | "email" | "work" | "offer" | "form";
export type GuideShareSource = "poster" | "pass_link";

/** Form field keys that must never leave the browser as PostHog event properties. */
export const FORM_FIELD_PROPERTY_KEYS = [
  "first",
  "last",
  "email",
  "phone",
  "year",
  "field",
  "organization",
  "website",
  "company",
  "grade",
  "school",
  "guardianName",
  "guardianContact",
  "curious",
  "referredBy",
  "value",
  "placeholder",
  "$input_value",
] as const;

/**
 * Youth PII keys stripped from `$exception` payloads before they leave the browser.
 * Kept separate from form-field keys so exception scrubbing stays explicit and testable.
 */
export const EXCEPTION_PII_PROPERTY_KEYS = [
  "email",
  "phone",
  "name",
  "dob",
  "address",
  "message",
  "notes",
] as const;

/** Path prefixes whose `$exception` events are dropped (admin + API surfaces). */
export const EXCLUDED_EXCEPTION_PATH_PREFIXES = ["/admin", "/api"] as const;

/** PostHog property keys that commonly carry full URLs (query/hash must be stripped). */
export const EXCEPTION_URL_PROPERTY_KEYS = [
  "$current_url",
  "$referrer",
  "$initial_current_url",
  "$initial_referrer",
  "url",
  "href",
] as const;

export type PostHogEnv = {
  VITE_PUBLIC_POSTHOG_KEY?: string;
  VITE_PUBLIC_POSTHOG_HOST?: string;
};

export type PostHogStub = Array<unknown> & {
  init: (token: string, config?: Record<string, unknown>, name?: string) => void;
  register: (properties: Record<string, unknown>) => void;
  capture: (event: string, properties?: Record<string, unknown>) => void;
  people?: PostHogStub;
  _i?: unknown[];
  __SV?: number;
  [key: string]: unknown;
};

/** Minimal CaptureResult shape passed to PostHog `before_send`. */
export type PostHogCaptureEvent = {
  event: string;
  properties?: Record<string, unknown>;
  [key: string]: unknown;
};

export type PostHogInitConfig = {
  api_host: string;
  autocapture: {
    element_attribute_ignorelist: string[];
  };
  mask_all_text: true;
  mask_all_element_attributes: true;
  capture_pageview: true;
  capture_pageleave: true;
  enable_heatmaps: true;
  capture_exceptions: true;
  session_recording: {
    maskAllInputs: true;
    /** Keep rrweb events uncompressed so `before_send` can scrub page URLs in snapshots. */
    compress_events: false;
  };
  before_send: (event: PostHogCaptureEvent | null) => PostHogCaptureEvent | null;
};

export function resolvePostHogEnv(
  env: PostHogEnv = import.meta.env as PostHogEnv,
  hostname?: string,
): {
  key: string;
  host: string;
  enabled: boolean;
  reason?: "missing-key" | "non-production-host";
} {
  const key = String(env.VITE_PUBLIC_POSTHOG_KEY ?? "").trim();
  const host = String(env.VITE_PUBLIC_POSTHOG_HOST ?? "").trim() || DEFAULT_POSTHOG_HOST;
  if (!key) return { key: "", host, enabled: false, reason: "missing-key" };
  if (hostname !== undefined && !isAnalyticsCaptureHost(hostname)) {
    return { key, host, enabled: false, reason: "non-production-host" };
  }
  return { key, host, enabled: true };
}

export function buildPostHogInitConfig(apiHost: string): PostHogInitConfig {
  return {
    api_host: apiHost,
    autocapture: {
      element_attribute_ignorelist: ["value", "placeholder", "aria-label"],
    },
    mask_all_text: true,
    mask_all_element_attributes: true,
    capture_pageview: true,
    capture_pageleave: true,
    enable_heatmaps: true,
    capture_exceptions: true,
    session_recording: {
      maskAllInputs: true,
      compress_events: false,
    },
    before_send: beforeSend,
  };
}

/** Strip known form-field keys so custom captures never send youth PII. */
export function stripFormProperties(
  properties: Record<string, unknown> | undefined,
  options?: { allowKeys?: readonly string[] },
): Record<string, unknown> | undefined {
  if (!properties) return undefined;
  const allow = new Set(options?.allowKeys ?? []);
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if ((FORM_FIELD_PROPERTY_KEYS as readonly string[]).includes(key) && !allow.has(key)) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

/** Stamp `app: "higher-ceiling"` onto event properties (before_send fallback). */
export function ensureAppProperty(
  properties: Record<string, unknown> | undefined,
): Record<string, unknown> {
  return { ...(properties ?? {}), ...APP_SUPER_PROPERTY };
}

/**
 * Capture a product event with form-field keys stripped.
 * No-op when PostHog was never initialized (missing key / non-production host).
 */
export function captureProductEvent(
  event: string,
  properties?: Record<string, unknown>,
  win: { posthog?: PostHogStub } | undefined =
    typeof window === "undefined" ? undefined : (window as unknown as { posthog?: PostHogStub }),
): void {
  const posthog = win?.posthog;
  if (!posthog || typeof posthog.capture !== "function") return;
  const stripOpts =
    event === GUIDE_SIGNUP_ERROR ? ({ allowKeys: ["field"] } as const) : undefined;
  posthog.capture(event, stripFormProperties(properties, stripOpts));
}

/** Map a join involvement id to the matching zero-PII conversion event. */
export function conversionEventForInvolvement(
  involvement: string,
): typeof INTEREST_FORM_SUBMITTED | typeof VOLUNTEER_SIGNUP_SUBMITTED {
  if (involvement === "mentor" || involvement === "guide" || involvement === "host" || involvement === "school" || involvement === "supporter") {
    return VOLUNTEER_SIGNUP_SUBMITTED;
  }
  return INTEREST_FORM_SUBMITTED;
}

/** Remove query string and hash from a URL or path string. */
export function stripUrlQueryAndHash(value: string): string {
  const hashIndex = value.indexOf("#");
  const queryIndex = value.indexOf("?");
  let end = value.length;
  if (queryIndex >= 0) end = Math.min(end, queryIndex);
  if (hashIndex >= 0) end = Math.min(end, hashIndex);
  return value.slice(0, end);
}

function pathnameFromUrl(url: unknown): string | undefined {
  if (typeof url !== "string" || url.length === 0) return undefined;
  const bare = stripUrlQueryAndHash(url);
  try {
    if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(bare)) {
      return new URL(bare).pathname || "/";
    }
  } catch {
    // Fall through to path-like parsing below.
  }
  if (bare.startsWith("/")) return bare;
  return undefined;
}

/** True for `/admin`, `/admin/*`, `/api`, `/api/*` (and any future excluded prefixes). */
export function isExcludedExceptionPath(pathname: string): boolean {
  const path = stripUrlQueryAndHash(pathname);
  for (const prefix of EXCLUDED_EXCEPTION_PATH_PREFIXES) {
    if (path === prefix || path.startsWith(`${prefix}/`)) return true;
  }
  return false;
}

function isUrlPropertyKey(key: string): boolean {
  if ((EXCEPTION_URL_PROPERTY_KEYS as readonly string[]).includes(key)) return true;
  const lower = key.toLowerCase();
  if (lower === "href") return true;
  return /(?:^|_)url$/i.test(key) || /(?:^|_)referrer$/i.test(key);
}

/** Deep-scrub query/hash from URL-bearing keys (e.g. session replay `$snapshot_data`). */
export function scrubUrlSecretsDeep(value: unknown, parentKey?: string): unknown {
  if (typeof value === "string") {
    if (parentKey && isUrlPropertyKey(parentKey)) return stripUrlQueryAndHash(value);
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => scrubUrlSecretsDeep(item));
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      next[key] = scrubUrlSecretsDeep(child, key);
    }
    return next;
  }
  return value;
}

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
/** US-style phone numbers (e.g. 555-123-4567, (555) 123-4567, 5551234567). */
const PHONE_RE = /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;
const EMBEDDED_HTTP_URL_RE = /https?:\/\/[^\s"'<>]+/gi;

/** Strip query/hash from every http(s) URL embedded in free text. */
export function stripEmbeddedHttpUrlQueryAndHash(text: string): string {
  return text.replace(EMBEDDED_HTTP_URL_RE, (match) => {
    let end = match.length;
    while (end > 0 && /[),.;!?]/.test(match[end - 1]!)) end -= 1;
    return `${stripUrlQueryAndHash(match.slice(0, end))}${match.slice(end)}`;
  });
}

/**
 * Scrub youth PII from exception message text:
 * emails → `[redacted-email]`, phones → `[redacted-phone]`,
 * and query/hash removed from embedded http(s) URLs.
 */
export function scrubExceptionMessageText(text: string): string {
  const withoutUrlSecrets = stripEmbeddedHttpUrlQueryAndHash(text);
  return withoutUrlSecrets.replace(EMAIL_RE, "[redacted-email]").replace(PHONE_RE, "[redacted-phone]");
}

function scrubStackFrame(frame: unknown): unknown {
  if (!frame || typeof frame !== "object" || Array.isArray(frame)) return frame;
  const next: Record<string, unknown> = { ...(frame as Record<string, unknown>) };
  for (const key of ["filename", "abs_path", "url"] as const) {
    const value = next[key];
    if (typeof value === "string") next[key] = stripUrlQueryAndHash(value);
  }
  return next;
}

function scrubStacktrace(stacktrace: unknown): unknown {
  if (!stacktrace || typeof stacktrace !== "object" || Array.isArray(stacktrace)) return stacktrace;
  const next: Record<string, unknown> = { ...(stacktrace as Record<string, unknown>) };
  if (Array.isArray(next.frames)) {
    next.frames = next.frames.map(scrubStackFrame);
  }
  return next;
}

/** Deep-scrub PostHog `$exception_list` entries (message `value` + stack-frame URLs). */
export function scrubExceptionList(list: unknown): unknown {
  if (!Array.isArray(list)) return list;
  return list.map((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return entry;
    const next: Record<string, unknown> = { ...(entry as Record<string, unknown>) };
    if (typeof next.value === "string") next.value = scrubExceptionMessageText(next.value);
    if (typeof next.$exception_message === "string") {
      next.$exception_message = scrubExceptionMessageText(next.$exception_message);
    }
    if ("stacktrace" in next) next.stacktrace = scrubStacktrace(next.stacktrace);
    return next;
  });
}

/** Strip query/hash from URL-like keys on any event payload. */
export function sanitizeUrlProperties(
  properties: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!properties) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (key === "$snapshot_data" || key === "$snapshot" || key === "$snapshot_items") {
      cleaned[key] = scrubUrlSecretsDeep(value);
      continue;
    }
    if (typeof value === "string" && isUrlPropertyKey(key)) {
      cleaned[key] = stripUrlQueryAndHash(value);
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
}

/** Drop youth PII keys and scrub query/hash from URL properties on `$exception` payloads. */
export function sanitizeExceptionProperties(
  properties: Record<string, unknown> | undefined,
): Record<string, unknown> | undefined {
  if (!properties) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if ((EXCEPTION_PII_PROPERTY_KEYS as readonly string[]).includes(key)) continue;
    if (key === "$exception_list") {
      cleaned[key] = scrubExceptionList(value);
      continue;
    }
    if (key === "$exception_message" && typeof value === "string") {
      cleaned[key] = scrubExceptionMessageText(value);
      continue;
    }
    if (typeof value === "string" && isUrlPropertyKey(key)) {
      cleaned[key] = stripUrlQueryAndHash(value);
      continue;
    }
    cleaned[key] = value;
  }
  return cleaned;
}

function exceptionPathname(properties: Record<string, unknown> | undefined): string | undefined {
  if (!properties) return undefined;
  if (typeof properties.$pathname === "string" && properties.$pathname.length > 0) {
    return stripUrlQueryAndHash(properties.$pathname);
  }
  return pathnameFromUrl(properties.$current_url);
}

/**
 * PostHog `before_send` hook:
 * - Every surviving event is stamped with `app: "higher-ceiling"` (register fallback)
 * - `$exception` events on excluded routes (`/admin`, `/api`, …) are dropped
 * - Surviving exceptions have URL query/hash and youth PII keys stripped
 */
export function beforeSend(event: PostHogCaptureEvent | null): PostHogCaptureEvent | null {
  if (!event) return null;

  if (event.event === "$exception") {
    const pathname = exceptionPathname(event.properties);
    if (pathname && isExcludedExceptionPath(pathname)) return null;
    return {
      ...event,
      properties: ensureAppProperty(sanitizeExceptionProperties(event.properties)),
    };
  }

  return {
    ...event,
    properties: ensureAppProperty(sanitizeUrlProperties(event.properties)),
  };
}

export function assetsHostFromApiHost(apiHost: string): string {
  return apiHost.replace(".i.posthog.com", "-assets.i.posthog.com");
}

type SnippetDocument = Pick<Document, "createElement" | "getElementsByTagName">;

type SnippetWindow = {
  posthog?: PostHogStub;
  document: SnippetDocument;
};

function asStub(value: unknown): PostHogStub {
  return value as PostHogStub;
}

/**
 * Install the official PostHog stub + async array.js loader onto `win`.
 * Mirrors PostHog's browser snippet: `posthog` is an array that queues calls.
 */
export function installPostHogSnippet(win: SnippetWindow, apiHost: string): PostHogStub {
  const existing = win.posthog;
  if (existing?.__SV) return existing;

  const stub = asStub((win.posthog = asStub(existing || [])));
  stub._i = stub._i || [];
  stub.__SV = 1;

  stub.init = function init(token, config, name) {
    function makeMethod(target: PostHogStub, method: string) {
      const parts = method.split(".");
      let current: PostHogStub = target;
      let key = method;
      if (parts.length === 2) {
        current = asStub((target[parts[0]] = asStub(target[parts[0]] || [])));
        key = parts[1];
      }
      current[key] = function queued(this: PostHogStub, ...args: unknown[]) {
        current.push([key, ...args]);
      };
    }

    const script = win.document.createElement("script") as HTMLScriptElement;
    script.type = "text/javascript";
    script.crossOrigin = "anonymous";
    script.async = true;
    script.src = `${assetsHostFromApiHost(apiHost)}/static/array.js`;
    const first = win.document.getElementsByTagName("script")[0];
    first?.parentNode?.insertBefore(script, first);

    let instance = stub;
    let instanceName = name;
    if (typeof instanceName !== "undefined") {
      instance = asStub((stub[instanceName] = asStub(stub[instanceName] || [])));
    } else {
      instanceName = "posthog";
    }

    instance.people = asStub(instance.people || []);
    const methods =
      "capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(
        " ",
      );
    for (const method of methods) makeMethod(instance, method);
    stub._i!.push([token, config, instanceName]);
  };

  return stub;
}

type HistoryWindow = SnippetWindow & {
  location: { pathname: string; search: string; hostname?: string };
  history: History;
  addEventListener(type: "popstate", listener: () => void): void;
  removeEventListener(type: "popstate", listener: () => void): void;
};

/** Capture $pageview when the SPA path changes via history API or back/forward. */
export function attachSpaPageviews(win: HistoryWindow, posthog: PostHogStub): () => void {
  let lastPath = `${win.location.pathname}${win.location.search}`;
  const track = () => {
    const next = `${win.location.pathname}${win.location.search}`;
    if (next === lastPath) return;
    lastPath = next;
    posthog.capture("$pageview");
  };

  const originalPush = win.history.pushState.bind(win.history);
  const originalReplace = win.history.replaceState.bind(win.history);
  win.history.pushState = function pushState(...args: Parameters<History["pushState"]>) {
    originalPush(...args);
    track();
  };
  win.history.replaceState = function replaceState(...args: Parameters<History["replaceState"]>) {
    originalReplace(...args);
    track();
  };
  win.addEventListener("popstate", track);

  return () => {
    win.history.pushState = originalPush;
    win.history.replaceState = originalReplace;
    win.removeEventListener("popstate", track);
  };
}

export type InitPostHogResult =
  | { enabled: false; reason: "missing-key" | "non-production-host" | "no-window" }
  | { enabled: true; key: string; host: string; config: PostHogInitConfig };

/**
 * Initialize PostHog when VITE_PUBLIC_POSTHOG_KEY is set on a production host.
 * No-op (no script, no network) when the key is empty/unset or the host is preview/dev.
 * Registers `app: "higher-ceiling"` immediately after init; `before_send` also stamps it
 * so the first `$pageview` / `$opt_in` cannot leave without `app`.
 */
export function initPostHog(
  env: PostHogEnv = import.meta.env as PostHogEnv,
  win: HistoryWindow | undefined = typeof window === "undefined" ? undefined : (window as unknown as HistoryWindow),
): InitPostHogResult {
  if (!win) {
    return { enabled: false, reason: "no-window" };
  }

  const hostname = String(win.location.hostname ?? "");
  const resolved = resolvePostHogEnv(env, hostname);
  if (!resolved.enabled) {
    return { enabled: false, reason: resolved.reason ?? "missing-key" };
  }

  const { key, host } = resolved;
  const config = buildPostHogInitConfig(host);
  const posthog = installPostHogSnippet(win, host);
  posthog.init(key, config);
  // Register before any subsequent captures; before_send is the belt-and-suspenders stamp.
  posthog.register({ ...APP_SUPER_PROPERTY });
  attachSpaPageviews(win, posthog);
  return { enabled: true, key, host, config };
}
