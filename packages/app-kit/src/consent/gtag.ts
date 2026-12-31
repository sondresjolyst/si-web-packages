// The Google Analytics calls, as plain functions with no "use client", so code outside React can track
// an event. Nothing here loads Google's script unless GoogleAnalytics asks for it after consent.
import { DEFAULT_CONSENT_MAX_AGE_DAYS, getConsent, subscribeConsent, type ConsentOptions } from "./consentStore";

/** The script Google's tag snippet loads. */
export const GOOGLE_ANALYTICS_SCRIPT_SRC = "https://www.googletagmanager.com/gtag/js";

type Gtag = (...args: unknown[]) => void;

type GoogleAnalyticsWindow = Window & { dataLayer?: unknown; gtag?: unknown } & Record<string, unknown>;

/** What this page's Google Analytics is doing. It hangs off the dataLayer it uses, so every mount shares it. */
interface GoogleAnalyticsState {
  /** The ID Google Analytics was configured with. The page keeps it until it reloads. */
  measurementId: string;
  /** The rules of the first start. Every event checks the choice against them again. */
  options: ConsentOptions;
  /** Pushes a command onto the dataLayer, as Google's snippet does. */
  gtag: Gtag;
  /** How many GoogleAnalytics mounts run it now. Events are sent only while one does. */
  holders: number;
  /** Counts the stops, so a release from before a stop does not let go of a later start. */
  generation: number;
  /** Whether the disable flag is off now, so the tag sends. A release or a stop turns it on. */
  enabled: boolean;
  /** Whether analytics_storage is denied now, so a repeated stop does not deny again. */
  stopped: boolean;
  /**
   * The page's URL when the last release turned the tag off, or undefined after a stop or while it
   * runs. A start on the same URL sends no page view, since that page was already counted.
   */
  releasedHref?: string | undefined;
}

const states = new WeakMap<unknown[], GoogleAnalyticsState>();

/** Checks that a measurement ID is G- and 4 to 20 capital letters and digits, as Google's are. */
export function isValidGoogleAnalyticsId(id: unknown): id is string {
  return typeof id === "string" && /^G-[A-Z0-9]{4,20}$/.test(id);
}

/** Gives the page's dataLayer. Only an array counts, as Google's snippet makes one. */
function pageLayer(): unknown[] | undefined {
  const layer = (window as unknown as GoogleAnalyticsWindow).dataLayer;
  return Array.isArray(layer) ? layer : undefined;
}

function pageState(): GoogleAnalyticsState | undefined {
  const layer = pageLayer();
  return layer ? states.get(layer) : undefined;
}

/** The rules of the page's first start, which decide consent for every mount, or undefined before it. */
export function googleAnalyticsPageRules(): ConsentOptions | undefined {
  return pageState()?.options;
}

const sameRules = (a: ConsentOptions, b: ConsentOptions) =>
  a.noticeVersion === b.noticeVersion && (a.maxAgeDays ?? DEFAULT_CONSENT_MAX_AGE_DAYS) === (b.maxAgeDays ?? DEFAULT_CONSENT_MAX_AGE_DAYS);

/**
 * Checks whether Google Analytics already runs with another ID or other rules. The first start decides
 * both for the rest of the page, and a mount that disagrees is ignored with a warning in development.
 */
function conflictsWithPage(measurementId: string, options: ConsentOptions): boolean {
  const state = pageState();
  if (!state || (state.measurementId === measurementId && sameRules(state.options, options))) return false;
  if (process.env.NODE_ENV !== "production") {
    console.warn(
      `GoogleAnalytics: it already runs with ${state.measurementId} and its first noticeVersion and maxAgeDays, ` +
        `so ${measurementId} with these rules is ignored until the page reloads.`,
    );
  }
  return true;
}

/** Google's opt-out flag for one measurement ID. While it is true, the tag sets no cookie and sends nothing. */
function setDisabled(measurementId: string, disabled: boolean): void {
  (window as unknown as GoogleAnalyticsWindow)[`ga-disable-${measurementId}`] = disabled;
}

/** Checks whether a dataLayer entry is a gtag command that sends data, a `config` or an `event`. */
function sendsData(entry: unknown): boolean {
  const isCommand = Array.isArray(entry) || Object.prototype.toString.call(entry) === "[object Arguments]";
  if (!isCommand) return false;
  const first = (entry as ArrayLike<unknown>)[0];
  return first === "config" || first === "event";
}

/**
 * Sets up the dataLayer and gtag as Google's snippet does. A dataLayer already on the page, such as
 * from Tag Manager, is kept, and so is a gtag already there. Returns undefined when
 * `window.dataLayer` is something other than an array, since the snippet would not work on it either.
 * It also returns undefined when a dataLayer this module did not start already holds a `config` or an
 * `event`. That command would run before the consent defaults, and Google says they then do not work.
 */
function installLayer(w: GoogleAnalyticsWindow): unknown[] | undefined {
  if (w.dataLayer !== undefined && !pageLayer()) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("GoogleAnalytics: window.dataLayer is not an array, so Google Analytics does not start.");
    }
    return undefined;
  }
  const existing = pageLayer();
  if (existing && !states.has(existing) && existing.some(sendsData)) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "GoogleAnalytics: window.dataLayer already holds a config or event command, which would run before " +
          "the consent defaults, so Google Analytics does not start.",
      );
    }
    return undefined;
  }
  let layer = existing;
  if (!layer) {
    layer = [];
    w.dataLayer = layer;
  }
  return layer;
}

/** A gtag for `layer`. gtag.js reads only an arguments object from the dataLayer, as the snippet pushes. */
function makeGtag(layer: unknown[]): Gtag {
  return function gtag() {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  };
}

/** Adds the script before the page's first script, as Google's consent guide does, or to the head. */
function loadScript(measurementId: string): void {
  const src = `${GOOGLE_ANALYTICS_SCRIPT_SRC}?id=${measurementId}`;
  for (const script of document.getElementsByTagName("script")) if (script.src === src) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  const first = document.getElementsByTagName("script")[0];
  if (first?.parentNode) first.parentNode.insertBefore(script, first);
  else document.head.appendChild(script);
}

/**
 * Stops Google Analytics when the choice no longer counts under the page's rules, also with no
 * GoogleAnalytics mounted. A withdrawal, or a choice that expires and is rechecked, stops it here.
 */
function onConsentChange(): void {
  const state = pageState();
  if (state && !state.stopped && !getConsent(state.options).marketing) stopGoogleAnalytics();
}

/**
 * Loads Google Analytics and starts it for `measurementId`. Call it only once the visitor has
 * consented. The consent defaults deny everything before any command that sends data, and only
 * analytics_storage is granted. The ad signals stay denied, since this only measures. The first
 * start sends a page view for the page it happens on. So does the first start after a stop, and the
 * first after the last release when the URL has changed since. Returns a function that lets go of
 * this start, such as when the mount goes away, or undefined when it already runs with another ID or
 * other rules, or cannot start on the page's dataLayer. Once every start is let go, no event is sent.
 */
export function startGoogleAnalytics(measurementId: string, options: ConsentOptions = {}): (() => void) | undefined {
  if (conflictsWithPage(measurementId, options)) return undefined;
  const w = window as unknown as GoogleAnalyticsWindow;
  const layer = installLayer(w);
  if (!layer) return undefined;
  // The store keeps its listeners in a set, so this adds the listener once for the page. Each start
  // adds it again, so it comes back if the store's listeners were cleared.
  subscribeConsent(onConsentChange);
  let state = states.get(layer);
  if (!state) {
    const { noticeVersion, maxAgeDays } = options;
    const gtag = makeGtag(layer);
    w.gtag ??= gtag;
    state = { measurementId, options: { noticeVersion, maxAgeDays }, gtag, holders: 0, generation: 0, enabled: true, stopped: false };
    states.set(layer, state);
    setDisabled(measurementId, false);
    // Google asks for the consent defaults before any command that sends data, or they do not work.
    gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
    gtag("js", new Date());
    gtag("consent", "update", { analytics_storage: "granted" });
    // config sends the page view of this page. Enhanced measurement counts later client navigations
    // from browser history events, so no page view is sent here on navigation.
    gtag("config", measurementId);
    loadScript(measurementId);
  } else if (!state.enabled) {
    setDisabled(measurementId, false);
    state.gtag("consent", "update", { analytics_storage: "granted" });
    // The tag sent nothing while it was off, so the page where it resumes is counted here. A release
    // left the tag on until then, so the page it released on was counted already, unless the URL has
    // changed since. config runs once per page, so it is not run again.
    if (state.releasedHref !== window.location.href) state.gtag("event", "page_view");
  }
  state.releasedHref = undefined;
  state.enabled = true;
  state.stopped = false;
  state.holders++;
  const held = state;
  const generation = held.generation;
  let released = false;
  return () => {
    if (released || held.generation !== generation) return;
    released = true;
    held.holders--;
    // With no GoogleAnalytics left, the disable flag stops the tag, so its own history tracking stops
    // too. Consent still holds, so the cookies stay, and the next start resumes. A microtask lets a
    // StrictMode or same-commit remount start again first.
    queueMicrotask(() => {
      if (held.holders > 0 || !held.enabled) return;
      held.enabled = false;
      held.releasedHref = window.location.href;
      setDisabled(held.measurementId, true);
    });
  };
}

/** Removes the `_ga` cookie and each `_ga_` cookie on this site, on the host and each parent domain. */
export function clearGoogleAnalyticsCookies(hostname?: string): void {
  if (typeof window === "undefined") return;
  const labels = (hostname ?? window.location.hostname).split(".");
  const domains = [""];
  for (let i = 0; i < labels.length - 1; i++) domains.push(`; domain=.${labels.slice(i).join(".")}`);
  const names = new Set(["_ga"]);
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0]!.trim();
    if (name.startsWith("_ga_")) names.add(name);
  }
  for (const name of names) {
    for (const domain of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
  }
}

/**
 * Removes the Google Analytics cookies, even those left from an earlier visit, and stops a loaded tag.
 * It turns on Google's disable flag, so the tag sends nothing more, and denies analytics_storage.
 * Nothing more is sent until `startGoogleAnalytics`.
 */
export function stopGoogleAnalytics(): void {
  clearGoogleAnalyticsCookies();
  const layer = pageLayer();
  const state = layer ? states.get(layer) : undefined;
  if (!state) return;
  setDisabled(state.measurementId, true);
  if (!state.stopped) state.gtag("consent", "update", { analytics_storage: "denied" });
  state.stopped = true;
  state.enabled = false;
  state.releasedHref = undefined;
  state.holders = 0;
  state.generation++;
}

/**
 * Sends an event to Google Analytics. It does nothing on the server, before Google Analytics has
 * started, with no GoogleAnalytics mounted, and without marketing consent, so it is safe to call
 * anywhere. Returns true only when the event was handed to gtag.
 */
export function trackGoogleAnalytics(event: string, params?: Record<string, unknown>): boolean {
  if (typeof window === "undefined") return false;
  const state = pageState();
  // It sends only while a GoogleAnalytics runs it, and checks the choice under its own notice version
  // and age, now, so an event stops the moment the choice expires.
  if (!state || state.holders === 0 || !getConsent(state.options).marketing) return false;
  if (params) state.gtag("event", event, params);
  else state.gtag("event", event);
  return true;
}
