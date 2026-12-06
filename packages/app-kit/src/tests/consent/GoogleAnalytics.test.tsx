import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ConsentBanner,
  ConsentSettingsLink,
  GOOGLE_ANALYTICS_SCRIPT_SRC,
  GoogleAnalytics,
  isValidGoogleAnalyticsId,
  setConsent,
  trackGoogleAnalytics,
} from "../../consent";
import { CONSENT_STORAGE_KEY, getConsent } from "../../consent";
import { resetConsentStore } from "../../consent/consentStore";
import { clearGoogleAnalyticsCookies, startGoogleAnalytics, stopGoogleAnalytics } from "../../consent/gtag";
import { navigation } from "../../testing";

vi.mock("next/navigation", async () => (await import("../../testing")).nextNavigationMock());

const CID = "6f1c1f9e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const RECENT = new Date().toISOString();
const ID = "G-ABC123DEF4";
const OTHER_ID = "G-ZYX987WVU6";
type GaWindow = Window & { dataLayer?: unknown; gtag?: unknown } & Record<string, unknown>;
const gaWindow = () => window as unknown as GaWindow;
const scripts = () => document.querySelectorAll(`script[src^="${GOOGLE_ANALYTICS_SCRIPT_SRC}"]`);
const layer = () => gaWindow().dataLayer as IArguments[] | undefined;
const calls = (): unknown[][] => [...(layer() ?? [])].map(entry => Array.from(entry));
const configs = () => calls().filter(c => c[0] === "config");
const events = () => calls().filter(c => c[0] === "event");
const pageViews = () => events().filter(c => c[1] === "page_view");
const consentCalls = () => calls().filter(c => c[0] === "consent").map(c => [c[1], (c[2] as { analytics_storage?: string }).analytics_storage]);
const disabled = (id = ID) => gaWindow()[`ga-disable-${id}`];
const COOKIES = ["_ga", "_ga_ABC123DEF4", "_gax", "own"];
const GA_COOKIES = /(^|; )_ga(_ABC123DEF4)?=/;

/** An arguments object, as Google's gtag pushes onto the dataLayer. */
const argumentsOf = function () {
  // eslint-disable-next-line prefer-rest-params
  return arguments;
} as (...args: unknown[]) => IArguments;

const DEFAULTS = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" };

function App({ measurementId = ID, noticeVersion, maxAgeDays }: { measurementId?: string | null | undefined; noticeVersion?: string; maxAgeDays?: number }) {
  return (
    <>
      <GoogleAnalytics measurementId={measurementId} noticeVersion={noticeVersion} maxAgeDays={maxAgeDays} />
      <ConsentBanner enabled cookiesHref="/cookies" noticeVersion={noticeVersion} maxAgeDays={maxAgeDays} />
      <ConsentSettingsLink />
    </>
  );
}

function setGaCookies() {
  document.cookie = "_ga=GA1.1.123.456; path=/";
  document.cookie = "_ga_ABC123DEF4=GS2.1.s1; path=/";
  document.cookie = "_gax=1; path=/";
  document.cookie = "own=1; path=/";
}

beforeEach(() => {
  window.localStorage.clear();
  resetConsentStore();
  const w = gaWindow();
  delete w.dataLayer;
  delete w.gtag;
  for (const key of Object.keys(w)) if (key.startsWith("ga-disable-")) delete w[key];
  for (const script of document.querySelectorAll("script")) script.remove();
  navigation.pathname = "/";
  window.history.replaceState(null, "", "/");
  for (const name of COOKIES) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("GoogleAnalytics", () => {
  it("loads nothing from Google before consent", () => {
    render(<App />);
    expect(scripts()).toHaveLength(0);
    expect(layer()).toBeUndefined();
    expect(gaWindow().gtag).toBeUndefined();
  });

  it("loads nothing after a rejection", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(scripts()).toHaveLength(0);
    expect(layer()).toBeUndefined();
  });

  it("denies by default before any other command, then grants analytics only, configures, and loads after accept", async () => {
    let atLoad: unknown[][] | undefined;
    const createElement = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string, options?: ElementCreationOptions) => {
      if (tag === "script") atLoad ??= calls();
      return createElement(tag, options);
    });
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));

    const expected = [
      ["consent", "default", DEFAULTS],
      ["js", expect.any(Date)],
      ["consent", "update", { analytics_storage: "granted" }],
      ["config", ID],
    ];
    expect(atLoad).toEqual(expected);
    expect(calls()).toEqual(expected);
    expect(scripts()).toHaveLength(1);
    const script = scripts()[0] as HTMLScriptElement;
    expect(script.async).toBe(true);
    expect(script.src).toBe(`https://www.googletagmanager.com/gtag/js?id=${ID}`);
    expect(disabled()).toBe(false);
    expect(typeof gaWindow().gtag).toBe("function");
  });

  it("pushes arguments objects, as Google's snippet does, since gtag.js ignores arrays", () => {
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    for (const entry of layer()!) expect(Object.prototype.toString.call(entry)).toBe("[object Arguments]");
    (gaWindow().gtag as (...a: unknown[]) => void)("event", "x");
    expect(Object.prototype.toString.call(layer()!.at(-1))).toBe("[object Arguments]");
  });

  it("adds the script before the page's first script", () => {
    const first = document.createElement("script");
    document.body.appendChild(first);
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    expect(scripts()[0]!.nextSibling).toBe(first);
  });

  it("starts at once for a visitor who accepted before, with one load and one config under StrictMode", () => {
    setConsent({ marketing: true });
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    expect(scripts()).toHaveLength(1);
    expect(configs()).toHaveLength(1);
    expect(calls().filter(c => c[1] === "default")).toHaveLength(1);
  });

  it("sends no page view of its own on a client navigation", () => {
    setConsent({ marketing: true });
    const { rerender } = render(<App />);
    navigation.pathname = "/products";
    rerender(<App />);
    navigation.pathname = "/checkout";
    rerender(<App />);
    expect(configs()).toHaveLength(1);
    expect(events()).toHaveLength(0);
    expect(scripts()).toHaveLength(1);
  });

  it("sets the disable flag on withdrawal, denies analytics, clears the cookies, and sends nothing more", async () => {
    setConsent({ marketing: true });
    const { rerender } = render(<App />);
    setGaCookies();

    await userEvent.click(screen.getByRole("button", { name: "Cookie settings" }));
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(disabled()).toBe(true);
    expect(calls().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
    expect(document.cookie).not.toMatch(GA_COOKIES);
    expect(document.cookie).toContain("_gax=1");
    expect(document.cookie).toContain("own=1");

    const before = calls().length;
    expect(trackGoogleAnalytics("purchase", { value: 1, currency: "NOK" })).toBe(false);
    navigation.pathname = "/after";
    rerender(<App />);
    expect(calls()).toHaveLength(before);
  });

  it("removes the cookies on the host and each parent domain, _ga_ ones included", () => {
    document.cookie = "_ga_ABC123DEF4=1; path=/";
    document.cookie = "_gax=1; path=/";
    const writes: string[] = [];
    vi.spyOn(Document.prototype, "cookie", "set").mockImplementation(value => {
      writes.push(value);
    });
    clearGoogleAnalyticsCookies("www.example.co.uk");
    const expired = "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    expect(writes).toEqual(
      ["_ga", "_ga_ABC123DEF4"].flatMap(name => [
        `${name}${expired}`,
        `${name}${expired}; domain=.www.example.co.uk`,
        `${name}${expired}; domain=.example.co.uk`,
        `${name}${expired}; domain=.co.uk`,
      ]),
    );
  });

  it("removes old Google Analytics cookies without consent, even when it never loaded", () => {
    setGaCookies();
    setConsent({ marketing: false });
    render(<GoogleAnalytics measurementId={ID} />);
    expect(document.cookie).not.toMatch(GA_COOKIES);
    expect(document.cookie).toContain("own=1");
    expect(layer()).toBeUndefined();
    expect(scripts()).toHaveLength(0);
  });

  it("resumes on a new accept with one page view, without a second script or config", () => {
    setConsent({ marketing: true });
    render(<App />);
    act(() => setConsent({ marketing: false }));
    expect(disabled()).toBe(true);
    expect(pageViews()).toHaveLength(0);
    act(() => setConsent({ marketing: true }));

    expect(calls().slice(-2)).toEqual([
      ["consent", "update", { analytics_storage: "granted" }],
      ["event", "page_view"],
    ]);
    expect(pageViews()).toHaveLength(1);

    expect(disabled()).toBe(false);
    expect(scripts()).toHaveLength(1);
    expect(configs()).toHaveLength(1);
    expect(consentCalls()).toEqual([
      ["default", "denied"],
      ["update", "granted"],
      ["update", "denied"],
      ["update", "granted"],
    ]);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
  });

  it("denies once, however often a withdrawn page rechecks", () => {
    setConsent({ marketing: true });
    render(<App />);
    act(() => setConsent({ marketing: false }));
    act(() => window.dispatchEvent(new Event("focus")));
    act(() => window.dispatchEvent(new Event("focus")));
    expect(consentCalls()).toEqual([
      ["default", "denied"],
      ["update", "granted"],
      ["update", "denied"],
    ]);
  });

  it("stops when another tab chooses under another notice version", async () => {
    render(<App noticeVersion="n1" />);
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(trackGoogleAnalytics("sign_up")).toBe(true);

    window.localStorage.setItem(
      CONSENT_STORAGE_KEY,
      JSON.stringify({ consentId: CID, marketing: true, version: 1, decidedAt: RECENT, noticeVersion: "n2" }),
    );
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_STORAGE_KEY })));
    expect(disabled()).toBe(true);
    expect(calls().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
    expect(trackGoogleAnalytics("sign_up")).toBe(false);
  });

  it("counts StrictMode's double effects as one mount", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(
      <StrictMode>
        <GoogleAnalytics measurementId={ID} />
      </StrictMode>,
    );
    await act(async () => {});
    expect(disabled()).toBe(false);
    expect(configs()).toHaveLength(1);
    expect(pageViews()).toHaveLength(0);
    expect(consentCalls()).toEqual([
      ["default", "denied"],
      ["update", "granted"],
    ]);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
    unmount();
    expect(trackGoogleAnalytics("sign_up")).toBe(false);
  });

  it("sets the disable flag and keeps the cookies once the last GoogleAnalytics goes away, and resumes on a later mount on the same URL with no page view", async () => {
    setConsent({ marketing: true });
    document.cookie = "_ga=GA1.1.123.456; path=/";
    const { unmount } = render(<GoogleAnalytics measurementId={ID} />);
    unmount();
    await act(async () => {});
    expect(disabled()).toBe(true);
    expect(document.cookie).toContain("_ga=GA1.1.123.456");
    expect(consentCalls()).toEqual([
      ["default", "denied"],
      ["update", "granted"],
    ]);
    expect(trackGoogleAnalytics("sign_up")).toBe(false);

    expect(pageViews()).toHaveLength(0);

    render(<GoogleAnalytics measurementId={ID} />);
    expect(disabled()).toBe(false);
    expect(calls().at(-1)).toEqual(["consent", "update", { analytics_storage: "granted" }]);
    expect(pageViews()).toHaveLength(0);
    expect(configs()).toHaveLength(1);
    expect(scripts()).toHaveLength(1);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
  });

  it("sends one page view for a later mount when the URL changed while it was released", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(<GoogleAnalytics measurementId={ID} />);
    unmount();
    await act(async () => {});
    expect(disabled()).toBe(true);
    window.history.pushState(null, "", "/products?x=1");

    render(<GoogleAnalytics measurementId={ID} />);
    expect(calls().slice(-2)).toEqual([
      ["consent", "update", { analytics_storage: "granted" }],
      ["event", "page_view"],
    ]);
    expect(pageViews()).toHaveLength(1);
  });

  it("sends one page view for a start after a stop on the same URL", () => {
    setConsent({ marketing: true });
    const release = startGoogleAnalytics(ID)!;
    stopGoogleAnalytics();
    release();
    const href = window.location.href;
    startGoogleAnalytics(ID);
    expect(window.location.href).toBe(href);
    expect(calls().slice(-2)).toEqual([
      ["consent", "update", { analytics_storage: "granted" }],
      ["event", "page_view"],
    ]);
    expect(pageViews()).toHaveLength(1);
  });

  it("sends one page view after a release and then a stop, on the same URL", async () => {
    setConsent({ marketing: true });
    const release = startGoogleAnalytics(ID)!;
    release();
    await act(async () => {});
    stopGoogleAnalytics();
    startGoogleAnalytics(ID);
    expect(pageViews()).toHaveLength(1);
  });

  it("sends no second page view for a remount in the same task, and keeps the flag off", async () => {
    setConsent({ marketing: true });
    const first = render(<GoogleAnalytics measurementId={ID} />);
    first.unmount();
    render(<GoogleAnalytics measurementId={ID} />);
    await act(async () => {});
    expect(disabled()).toBe(false);
    expect(pageViews()).toHaveLength(0);
    expect(configs()).toHaveLength(1);
    expect(consentCalls()).toEqual([
      ["default", "denied"],
      ["update", "granted"],
    ]);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
  });

  it("sends no page view for a second mount while the first still runs it", () => {
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    render(<GoogleAnalytics measurementId={ID} />);
    expect(pageViews()).toHaveLength(0);
    expect(configs()).toHaveLength(1);
  });

  it("stops on a withdrawal with nothing mounted, and resumes only on a new start", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(<GoogleAnalytics measurementId={ID} />);
    unmount();
    await act(async () => {});
    setGaCookies();

    act(() => setConsent({ marketing: false }));
    expect(calls().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
    expect(disabled()).toBe(true);
    expect(document.cookie).not.toMatch(GA_COOKIES);
    expect(document.cookie).toContain("own=1");

    act(() => setConsent({ marketing: true }));
    expect(disabled()).toBe(true);
    expect(calls().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);

    expect(pageViews()).toHaveLength(0);

    render(<GoogleAnalytics measurementId={ID} />);
    expect(disabled()).toBe(false);
    expect(calls().slice(-2)).toEqual([
      ["consent", "update", { analytics_storage: "granted" }],
      ["event", "page_view"],
    ]);
    expect(pageViews()).toHaveLength(1);
  });

  it("stops when the choice expires with nothing mounted and is rechecked", async () => {
    const start = new Date("2026-10-24T12:00:00Z");
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    try {
      setConsent({ marketing: true });
      const { unmount } = render(<GoogleAnalytics measurementId={ID} maxAgeDays={1} />);
      unmount();
      await act(async () => {});
      document.cookie = "_ga=GA1.1.123.456; path=/";

      vi.setSystemTime(new Date(start.getTime() + 2 * 24 * 60 * 60 * 1000));
      act(() => window.dispatchEvent(new Event("focus")));
      expect(calls().at(-1)).toEqual(["consent", "update", { analytics_storage: "denied" }]);
      expect(disabled()).toBe(true);
      expect(document.cookie).not.toContain("_ga=");
    } finally {
      vi.useRealTimers();
    }
  });

  it("tracks nothing the moment a mounted choice expires, before any recheck", () => {
    const start = new Date("2026-10-24T12:00:00Z");
    vi.useFakeTimers({ now: start, toFake: ["Date"] });
    try {
      setConsent({ marketing: true });
      render(<GoogleAnalytics measurementId={ID} maxAgeDays={1} />);
      expect(trackGoogleAnalytics("sign_up")).toBe(true);
      vi.setSystemTime(new Date(start.getTime() + 2 * 24 * 60 * 60 * 1000));
      const before = calls().length;
      expect(trackGoogleAnalytics("sign_up")).toBe(false);
      expect(calls()).toHaveLength(before);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops on a withdrawal after the last GoogleAnalytics has gone away", async () => {
    setConsent({ marketing: true });
    const { unmount } = render(<App />);
    unmount();
    await act(async () => {});
    act(() => setConsent({ marketing: false }));
    render(<App />);
    expect(consentCalls()).toEqual([
      ["default", "denied"],
      ["update", "granted"],
      ["update", "denied"],
    ]);
    expect(disabled()).toBe(true);
  });

  it("does not let a release from before a stop let go of a later start", async () => {
    setConsent({ marketing: true });
    const old = startGoogleAnalytics(ID)!;
    stopGoogleAnalytics();
    startGoogleAnalytics(ID);
    old();
    await act(async () => {});
    expect(disabled()).toBe(false);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
  });

  it("does not deny twice after a stop", async () => {
    setConsent({ marketing: true });
    const release = startGoogleAnalytics(ID)!;
    stopGoogleAnalytics();
    release();
    stopGoogleAnalytics();
    await act(async () => {});
    expect(consentCalls()).toEqual([
      ["default", "denied"],
      ["update", "granted"],
      ["update", "denied"],
    ]);
    expect(disabled()).toBe(true);
  });

  it("sends nothing after stopGoogleAnalytics while consent still holds", () => {
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    act(() => stopGoogleAnalytics());
    expect(disabled()).toBe(true);
    expect(trackGoogleAnalytics("sign_up")).toBe(false);
    expect(getConsent().marketing).toBe(true);
  });

  it("keeps the first measurement ID for the page and warns about another in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setConsent({ marketing: true });
    const { rerender } = render(<GoogleAnalytics measurementId={ID} />);
    rerender(<GoogleAnalytics measurementId={OTHER_ID} />);

    expect(scripts()).toHaveLength(1);
    expect(configs()).toEqual([["config", ID]]);
    expect(disabled(OTHER_ID)).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain(OTHER_ID);
  });

  it("refuses a direct start with other rules, and warns nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    setConsent({ marketing: true });
    expect(startGoogleAnalytics(ID)).toBeTypeOf("function");
    expect(startGoogleAnalytics(ID, { maxAgeDays: 30 })).toBeUndefined();
    expect(startGoogleAnalytics(ID, { maxAgeDays: 365 })).toBeTypeOf("function");
    expect(warn).not.toHaveBeenCalled();
  });

  it("starts when another tab records consent", () => {
    render(<App />);
    expect(scripts()).toHaveLength(0);
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ consentId: CID, marketing: true, version: 1, decidedAt: RECENT }));
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: CONSENT_STORAGE_KEY })));
    expect(scripts()).toHaveLength(1);
    expect(configs()).toHaveLength(1);
  });

  it("keeps a consenting visitor's cookies while the page hydrates", async () => {
    setConsent({ marketing: true });
    document.cookie = "_ga=GA1.1.123.456; path=/";
    const container = document.createElement("div");
    container.innerHTML = renderToString(<GoogleAnalytics measurementId={ID} />);
    document.body.appendChild(container);
    await act(async () => {
      hydrateRoot(container, <GoogleAnalytics measurementId={ID} />);
    });
    expect(document.cookie).toContain("_ga=GA1.1.123.456");
    expect(scripts()).toHaveLength(1);
    container.remove();
  });

  it.each([["G-abc123"], ["UA-12345-1"], ["G-ABC"], [`G-${"A".repeat(21)}`], [" G-ABC123DEF4"], ["GT-ABC123"], [""], [null], [undefined]])(
    "renders nothing for the measurement ID %j",
    id => {
      setConsent({ marketing: true });
      const { container } = render(<GoogleAnalytics measurementId={id} />);
      expect(container).toBeEmptyDOMElement();
      expect(scripts()).toHaveLength(0);
      expect(layer()).toBeUndefined();
    },
  );

  it("renders nothing on the server", () => {
    expect(renderToString(<GoogleAnalytics measurementId={ID} />)).toBe("");
  });
});

describe("an existing window.dataLayer", () => {
  it("keeps an array dataLayer and the gtag already there, and adds its commands after the page's own", () => {
    const existing: unknown[] = [{ event: "gtm.js" }];
    const gtag = vi.fn();
    gaWindow().dataLayer = existing;
    gaWindow().gtag = gtag;
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);

    expect(gaWindow().dataLayer).toBe(existing);
    expect(gaWindow().gtag).toBe(gtag);
    expect(existing[0]).toEqual({ event: "gtm.js" });
    expect(existing.slice(1).map(e => Array.from(e as IArguments))).toEqual([
      ["consent", "default", DEFAULTS],
      ["js", expect.any(Date)],
      ["consent", "update", { analytics_storage: "granted" }],
      ["config", ID],
    ]);
    expect(gtag).not.toHaveBeenCalled();
    expect(scripts()).toHaveLength(1);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
    expect(Array.from(existing.at(-1) as IArguments)).toEqual(["event", "sign_up"]);
  });

  it.each([
    ["a config array", ["config", "G-OTHER1234"]],
    ["an event array", ["event", "page_view"]],
    ["a config arguments object", argumentsOf("config", "G-OTHER1234")],
    ["an event arguments object", argumentsOf("event", "purchase", { value: 1 })],
  ])("does not start, with a warning in development, on a dataLayer that already holds %s", (_, entry) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const existing: unknown[] = [{ event: "gtm.js" }, entry];
    gaWindow().dataLayer = existing;
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("config or event");
    expect(existing).toHaveLength(2);
    expect(scripts()).toHaveLength(0);
    expect(disabled()).toBeUndefined();
    expect(gaWindow().gtag).toBeUndefined();
    expect(trackGoogleAnalytics("sign_up")).toBe(false);
  });

  it("starts on a dataLayer that holds other commands, such as js, set or consent", () => {
    const existing: unknown[] = [argumentsOf("js", new Date()), argumentsOf("set", { a: 1 }), ["consent", "default", {}], { event: "gtm.js" }];
    gaWindow().dataLayer = existing;
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    expect(scripts()).toHaveLength(1);
    expect(existing).toHaveLength(8);
  });

  it("does not add the script again when the page already has it", () => {
    const script = document.createElement("script");
    script.src = `${GOOGLE_ANALYTICS_SCRIPT_SRC}?id=${ID}`;
    document.head.appendChild(script);
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    expect(scripts()).toHaveLength(1);
    expect(configs()).toHaveLength(1);
  });

  it("does nothing, with a warning in development, for a dataLayer that is not an array", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const other = { push: vi.fn() };
    gaWindow().dataLayer = other;
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    expect(warn).toHaveBeenCalled();
    expect(scripts()).toHaveLength(0);
    expect(gaWindow().dataLayer).toBe(other);
    expect(gaWindow().gtag).toBeUndefined();
    expect(other.push).not.toHaveBeenCalled();
    expect(trackGoogleAnalytics("sign_up")).toBe(false);
    expect(other.push).not.toHaveBeenCalled();
  });

  it("warns nothing in production for a dataLayer that is not an array", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    gaWindow().dataLayer = {};
    setConsent({ marketing: true });
    expect(startGoogleAnalytics(ID)).toBeUndefined();
    expect(warn).not.toHaveBeenCalled();
  });

  it("sends no event into a dataLayer this module never started, even with consent", () => {
    const existing: unknown[] = [];
    gaWindow().dataLayer = existing;
    setConsent({ marketing: true });
    expect(trackGoogleAnalytics("sign_up")).toBe(false);
    expect(existing).toHaveLength(0);
  });
});

describe("isValidGoogleAnalyticsId", () => {
  it("takes G- and 4 to 20 capital letters and digits", () => {
    expect(isValidGoogleAnalyticsId(ID)).toBe(true);
    expect(isValidGoogleAnalyticsId("G-ABCD")).toBe(true);
    expect(isValidGoogleAnalyticsId(`G-${"A".repeat(20)}`)).toBe(true);
    expect(isValidGoogleAnalyticsId("G-ABC")).toBe(false);
    expect(isValidGoogleAnalyticsId(`G-${"A".repeat(21)}`)).toBe(false);
    expect(isValidGoogleAnalyticsId("G-abc123")).toBe(false);
    expect(isValidGoogleAnalyticsId("g-ABC123")).toBe(false);
    expect(isValidGoogleAnalyticsId("ABC123DEF4")).toBe(false);
    expect(isValidGoogleAnalyticsId(`${ID}\n`)).toBe(false);
    expect(isValidGoogleAnalyticsId(1234)).toBe(false);
  });
});

describe("trackGoogleAnalytics", () => {
  it("sends nothing before Google Analytics has started", () => {
    setConsent({ marketing: true });
    expect(trackGoogleAnalytics("purchase", { value: 1 })).toBe(false);
    expect(layer()).toBeUndefined();
  });

  it("sends nothing without consent", () => {
    render(<GoogleAnalytics measurementId={ID} />);
    expect(trackGoogleAnalytics("purchase")).toBe(false);
    setConsent({ marketing: false });
    expect(trackGoogleAnalytics("purchase")).toBe(false);
    expect(events()).toHaveLength(0);
  });

  it("sends nothing with no GoogleAnalytics holding it, while consent holds", () => {
    setConsent({ marketing: true });
    const { unmount } = render(<GoogleAnalytics measurementId={ID} />);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
    unmount();
    const before = calls().length;
    expect(trackGoogleAnalytics("sign_up")).toBe(false);
    expect(calls()).toHaveLength(before);
  });

  it("hands the event and its params to gtag", () => {
    setConsent({ marketing: true });
    render(<GoogleAnalytics measurementId={ID} />);
    const purchase = {
      transaction_id: "ORDER-1",
      value: 500,
      currency: "NOK",
      items: [{ item_id: "x", item_name: "X", quantity: 2, price: 250 }],
    };
    expect(trackGoogleAnalytics("purchase", purchase)).toBe(true);
    expect(trackGoogleAnalytics("sign_up")).toBe(true);
    expect(events()).toEqual([
      ["event", "purchase", purchase],
      ["event", "sign_up"],
    ]);
  });
});
